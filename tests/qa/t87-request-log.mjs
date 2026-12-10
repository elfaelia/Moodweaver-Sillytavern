// 5.1.22: the request log reads SillyTavern's own reply request (a copy) and names what went wrong.
import './sim.mjs';
const L = await import('../../app/request-log.js'), ST = await import('../../app/state.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got ?? ''); } else console.log('ok  ', m); };
globalThis.localStorage ??= { _s: {}, getItem(k) { return this._s[k] ?? null; }, setItem(k, v) { this._s[k] = String(v); } };
const toasts = []; globalThis.toastr = { warning: (m) => toasts.push(m) };
const sse = chunks => new Response(new ReadableStream({ start(c) { for (const x of chunks) c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(x)}\n\n`)); c.enqueue(new TextEncoder().encode('data: [DONE]\n\n')); c.close(); } }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
let next = null; globalThis.fetch = async () => next();
L.wireRequestLog();
const ask = async (kind, res) => { ST.run.lastGenType = kind; L.noteRequest({ model: 'anthropic/claude-opus-5.5', messages: [{ role: 'user' }, { role: 'assistant' }, { role: 'user' }], stream: true }); next = () => res; const r = await fetch('/api/backends/chat-completions/generate', {}); await r.text(); await new Promise(s => setTimeout(s, 30)); return L.requestLog().at(-1); };
let r = await ask('continue', sse([{ choices: [{ delta: { reasoning: 'He thinks it is finished.' } }] }, { choices: [{ delta: {}, finish_reason: 'stop' }] }]));
ok(r.kind === 'continue' && r.text === 0 && r.thinking > 0 && r.finish === 'stop', 'empty continue with thinking is logged', r);
ok(/thinking only/.test(toasts.at(-1) ?? ''), 'and a notice says so', toasts);
r = await ask('normal', sse([{ choices: [{ delta: { content: 'He looks at her.' } }] }, { choices: [{ delta: {}, finish_reason: 'stop' }] }]));
ok(r.text === 16 && !L.describeProblem(r), 'a normal reply is fine, no notice');
r = await ask('normal', new Response(JSON.stringify({ error: { message: 'This model does not support assistant message prefill.' } }), { status: 400 }));
ok(/prefill/.test(r.error) && /Error from the provider \(400\)/.test(L.describeProblem(r)), 'provider errors are kept', r);
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
