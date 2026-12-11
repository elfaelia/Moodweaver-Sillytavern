// 5.1.22 Request log (her ask, after Continue on Opus 5.5 came back with nothing and no error on her phone): what each
// reply request asked for and what came back, the way some other front ends show it. Moodweaver watches SillyTavern's
// own call to /api/backends/chat-completions/generate (a copy of the response; nothing is changed, nothing is sent
// anywhere else) and keeps the last 15 in this browser. When a reply comes back empty, cut off or with an error, a
// small notice says so in plain words.
import { run } from './state.js';

const KEY = 'moodweaver_requests_v1', MAX = 15, URL_PART = '/api/backends/chat-completions/generate';
let pending = null, wrapped = false;
const load = () => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
const save = list => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))); } catch { /* storage full or blocked */ } };
export const requestLog = () => load();
export const clearRequestLog = () => save([]);
const listeners = new Set();
export const onRequestLogged = fn => { listeners.add(fn); return () => listeners.delete(fn); };

// From SillyTavern's CHAT_COMPLETION_SETTINGS_READY: what is about to be asked.
export function noteRequest(data) {
    if (!data || typeof data !== 'object') return;
    const msgs = Array.isArray(data.messages) ? data.messages : [];
    pending = { kind: run.lastGenType || data.type || 'normal', model: String(data.model ?? '').slice(0, 80), source: String(data.chat_completion_source ?? ''),
        messages: msgs.length, lastRole: msgs.at(-1)?.role ?? '', stream: data.stream !== false, maxOut: Number(data.max_tokens) || 0, reasoning: String(data.reasoning_effort ?? ''), t0: Date.now() };
}
const errText = e => typeof e === 'string' ? e : String(e?.message ?? e?.error?.message ?? (e ? JSON.stringify(e) : '')).slice(0, 300);
// Read an SSE body: text and thinking lengths, finish reason, any error.
async function readStream(res, out) {
    const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        let i; while ((i = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
            if (!line.startsWith('data:')) continue;
            const raw = line.slice(5).trim(); if (!raw || raw === '[DONE]') continue;
            let d; try { d = JSON.parse(raw); } catch { continue; }
            if (d.error) out.error = errText(d.error);
            const ch = d.choices?.[0]; if (ch) {
                out.text += String(ch.delta?.content ?? ch.message?.content ?? '').length;
                out.thinking += String(ch.delta?.reasoning ?? ch.delta?.reasoning_content ?? '').length;
                if (ch.finish_reason) out.finish = String(ch.finish_reason);
                if (ch.native_finish_reason) out.finish = String(ch.native_finish_reason);
            }
            // Anthropic's own stream shape, if the request went straight to Claude.
            if (d.type === 'content_block_delta') { if (d.delta?.type === 'text_delta') out.text += String(d.delta.text ?? '').length; if (d.delta?.type === 'thinking_delta') out.thinking += String(d.delta.thinking ?? '').length; }
            if (d.type === 'message_delta' && d.delta?.stop_reason) out.finish = String(d.delta.stop_reason);
            // 5.1.23: why a refusal happened, where the route passes it on (Anthropic's stop_details, OpenAI-style refusal).
            const det = d.delta?.stop_details ?? d.stop_details ?? ch?.stop_details ?? ch?.delta?.stop_details;
            if (det) out.why = String([det.category, det.explanation].filter(Boolean).join(': ') || JSON.stringify(det)).slice(0, 300);
            if (ch?.delta?.refusal) out.why = String(ch.delta.refusal).slice(0, 300);
            if (d.usage?.completion_tokens != null) out.outTokens = d.usage.completion_tokens;
        }
    }
}
async function inspect(res, req) {
    const out = { ...req, at: Date.now(), ms: 0, status: res.status, text: 0, thinking: 0, finish: '', error: '', outTokens: null };
    try {
        if (!res.ok) { const t = await res.text(); let j = null; try { j = JSON.parse(t); } catch { /* plain text */ } out.error = errText(j?.error ?? j ?? t) || `status ${res.status}`; }
        else if (/event-stream/.test(res.headers.get('content-type') ?? '') || req.stream) await readStream(res, out);
        else { const j = await res.json(); if (j?.error) out.error = errText(j.error); const ch = j?.choices?.[0]; out.text = String(ch?.message?.content ?? (Array.isArray(j?.content) ? j.content.filter(b => b?.type === 'text').map(b => b.text).join('') : '')).length; out.thinking = String(ch?.message?.reasoning ?? '').length; out.finish = String(ch?.finish_reason ?? j?.stop_reason ?? ''); out.outTokens = j?.usage?.completion_tokens ?? j?.usage?.output_tokens ?? null; }
    } catch (err) { if (err?.name !== 'AbortError') out.error = out.error || errText(err); else out.finish = out.finish || 'stopped'; }
    out.ms = Date.now() - (req.t0 || out.at); delete out.t0;
    const list = load(); list.push(out); save(list);
    for (const fn of listeners) { try { fn(out); } catch { /* a listener failing never stops anything */ } }
    const problem = describeProblem(out);
    if (problem && out.kind !== 'quiet') globalThis.toastr?.warning(problem, 'Moodweaver: reply request', { timeOut: 9000 });
}
// Plain words for what went wrong, or '' when nothing did.
export function describeProblem(r) {
    if (r.error) return `Error from the provider${r.status && r.status !== 200 ? ` (${r.status})` : ''}: ${r.error}`;
    if (r.finish === 'stopped') return '';
    if (/content_filter|refusal|safety/i.test(r.finish)) return `${r.text ? 'The reply was cut off partway' : `${r.kind === 'continue' ? 'Continue' : 'The reply'} was stopped before it started`} by the provider's safety filter (${r.finish}${r.why ? `: ${r.why}` : ''}). A reply it stopped can't be continued: the same request gets stopped again. Swipe for a new reply, or edit out the last part first.`;
    if (!r.text && r.thinking) return `${r.kind === 'continue' ? 'Continue' : 'The reply'} came back with thinking only (${r.thinking} characters of thinking, no reply text). Finish: ${r.finish || 'not given'}.`;
    if (!r.text) return `${r.kind === 'continue' ? 'Continue' : 'The reply'} came back empty after ${(r.ms / 1000).toFixed(1)} s. Finish: ${r.finish || 'not given'}.`;
    if (/length|max_tokens/i.test(r.finish)) return `The reply was cut off at the output limit (${r.outTokens ?? '?'} tokens).`;
    return '';
}
export function wireRequestLog() {
    if (wrapped || typeof globalThis.fetch !== 'function') return; wrapped = true;
    const orig = globalThis.fetch.bind(globalThis);
    globalThis.fetch = async function moodweaverFetch(input, init) {
        const url = typeof input === 'string' ? input : input?.url ?? '';
        const res = await orig(input, init);
        if (!String(url).includes(URL_PART) || !pending) return res;
        const req = pending; pending = null;
        try { void inspect(res.clone(), req); } catch { /* never get in the way of the real request */ }
        return res;
    };
}
