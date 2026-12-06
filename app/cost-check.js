// 3.14: the Cost check. Right before each prompt goes out, SillyTavern hands extensions the finished prompt
// (CHAT_COMPLETION_PROMPT_READY). This compares it with the one sent before: how much of it is the same from the top
// (the part a prompt cache can reuse), where the first difference is, and how long it has been. Nothing is sent
// anywhere and no extra calls are made; a short log stays on this device only (localStorage, about 20 lines).
// Moodweaver can't see the bill itself: OpenRouter's Activity page shows the real cache hit rate.
import { ctx } from './state.js';

const STORE = 'moodweaver-costcheck';
// Claude Opus 5.5 on OpenRouter, dollars per million tokens: input, cache write (5 minutes / 1 hour), cache read.
export const PRICE = { input: 4, write5: 5, write60: 8, read: 0.2 };
const text = c => typeof c === 'string' ? c : Array.isArray(c) ? c.map(p => typeof p === 'string' ? p : p?.text ?? '').join('') : String(c ?? '');
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
// A rough count (about 3.6 characters a token for English prose); close enough to see where the money goes.
const tokens = chars => Math.round(chars / 3.6);
const isNote = t => /<moodweaver[ >]|<moodweaver_reminder/.test(t);
function kindOf(role, t, i) {
    if (t.includes('<moodweaver_guide')) return 'guide';
    if (isNote(t)) return 'note';
    if (role === 'system') return i === 0 ? 'system' : 'part';
    return role === 'assistant' ? 'reply' : 'message';
}
export const KIND_WORDS = {
    guide: 'the Moodweaver guide (it should never change)',
    note: 'the Moodweaver note (as expected: it changes every reply)',
    system: 'the system prompt at the very top (preset, card or something with a time or random macro)',
    part: 'a part near the top (card, persona, lorebook entry, author\u2019s note or preset prompt)',
    reply: 'a reply in the chat history (the history start moved: older messages were dropped to fit the context, or a reply was edited)',
    message: 'a message in the chat history (the history start moved: older messages were dropped to fit the context, or a message was edited)',
    new: 'nothing before your newest messages (as expected)',
};
function load() { try { return JSON.parse(globalThis.localStorage?.getItem(STORE) ?? '') ?? {}; } catch { return {}; } }
function save(data) { try { globalThis.localStorage?.setItem(STORE, JSON.stringify(data)); } catch { /* storage full or blocked: the check just won't remember */ } }
let listeners = [];
export const onCostCheck = fn => { listeners.push(fn); };

// data: { chat: [{ role, content }], dryRun }. Only real sends count.
export function onPromptReady(data) {
    try {
        if (!data || data.dryRun || !Array.isArray(data.chat) || !data.chat.length) return;
        const parts = data.chat.map((m, i) => { const t = text(m?.content); return { k: kindOf(m?.role, t, i), n: t.length, h: hash(`${m?.role}\u0001${t}`) }; });
        const store = load(), prev = store.last, now = Date.now(), chatId = String(ctx().chatId ?? '');
        const total = parts.reduce((s, p) => s + p.n, 0);
        let same = 0, at = -1;
        if (prev?.chatId === chatId && Array.isArray(prev.parts)) {
            for (let i = 0; i < parts.length; i++) { if (prev.parts[i]?.h === parts[i].h) same += parts[i].n; else { at = i; break; } }
        }
        // Where it broke, named by what was there before. The break is expected where the last prompt's note sat (or at
        // its very end): everything after that is the new turn.
        const was = at >= 0 ? prev?.parts?.[at] : null;
        const expected = Boolean(prev && prev.chatId === chatId && (at < 0 || was?.k === 'note' || at >= prev.parts.length - 1));
        const broke = !prev || prev.chatId !== chatId ? '' : at < 0 ? 'new' : was?.k === 'note' ? 'note' : (was?.k ?? parts[at].k);
        const gapMin = prev?.chatId === chatId ? Math.round((now - prev.t) / 6000) / 10 : null;
        const expired = gapMin !== null && gapMin > 5;
        const tTotal = tokens(total), tSame = tokens(same);
        const reused = expired ? 0 : tSame;
        const cents = ((reused * PRICE.read + (tTotal - reused) * PRICE.write5) / 1e6) * 100;
        const row = { t: now, total: tTotal, same: tSame, pct: total ? Math.round(same / total * 100) : 0, broke, expected, gap: gapMin, expired, cents: Math.round(cents * 100) / 100 };
        const log = [...(Array.isArray(store.log) ? store.log : []).filter(r => r && r.chat === chatId), { ...row, chat: chatId }].slice(-12);
        save({ last: { chatId, t: now, parts }, log });
        for (const fn of listeners) { try { fn(row); } catch { /* a panel redraw failing doesn't stop the send */ } }
    } catch (err) { console.warn('[Moodweaver] cost check', err); }
}
export function costLog() { const s = load(), chatId = String(ctx().chatId ?? ''); return (Array.isArray(s.log) ? s.log : []).filter(r => r && r.chat === chatId); }
export const forgetCostLog = () => save({});

const money = c => c < 1 ? `${c.toFixed(2)}\u00a2` : `${c.toFixed(1)}\u00a2`;
const k = n => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
// The block in Settings \u203a Tokens and the note.
export function costCheckHtml(esc = s => s) {
    const log = costLog();
    if (!log.length) return `<p class="mw-fine"><b>Cost check:</b> after your next reply this shows how much of each prompt was the same as the one before (the part the cache can reuse) and where it first changed. Nothing is sent anywhere.</p>`;
    const last = log.at(-1), first = log.length < 2 && !last.broke;
    const lines = [];
    if (first) lines.push(`Last send: about ${k(last.total)} tokens. The next reply will show how much of it was reused.`);
    else {
        lines.push(`Last send: about ${k(last.total)} tokens, ${last.pct}% the same as the one before (${k(last.same)}).`);
        lines.push(`First change: ${esc(KIND_WORDS[last.broke] ?? last.broke)}.`);
        const gapWords = last.gap < 1 ? 'Under a minute' : last.gap < 2 ? 'A minute' : `${Math.round(last.gap)} minutes`;
        if (last.gap !== null) lines.push(last.expired ? `${gapWords} after the one before, so the standard 5-minute cache had run out and everything cost full price. The 1-hour cache (see below) keeps it through longer pauses.` : `${gapWords} after the one before, inside the 5-minute cache.`);
        lines.push(`Input for that send, if caching is on: about ${money(last.cents)} (Opus 5.5 prices; replies cost extra).`);
    }
    const rows = log.slice(-8).reverse().map(r => `<li class="${r.broke && !r.expected && r.broke !== 'new' ? 'is-off' : ''}"><span>${new Date(r.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span><span>${k(r.total)}</span><span>${r.broke ? `${r.pct}% same` : 'first'}</span><span>${r.broke ? esc(r.expected || r.broke === 'new' ? 'as expected' : `changed at ${r.broke === 'part' ? 'top parts' : r.broke}`) : ''}${r.expired ? ', cache expired' : ''}</span><span>${money(r.cents)}</span></li>`).join('');
    return `<div class="mw-cost-check"><p class="mw-fine"><b>Cost check</b> (this chat, this device): ${lines.join(' ')}</p><ul class="mw-cost-rows">${rows}</ul><p class="mw-fine">For what OpenRouter really charged: openrouter.ai/activity shows the cache hit rate, and Logs shows each call with its cached tokens.</p></div>`;
}
