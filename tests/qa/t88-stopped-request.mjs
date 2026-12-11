// 5.1.25: a request the safety filter stopped is kept whole so it can be copied; the guide and note never talk about
// the model's thinking or ask for a report on "this reply's own prose" (Anthropic's filter for copying model output
// stopped her replies on Opus 5.5 with Moodweaver on).
import { C, reset, user, bot, rec, note, w } from './sim.mjs';
const L = await import('../../app/request-log.js'), ST = await import('../../app/state.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got ?? ''); } else console.log('ok  ', m); };
globalThis.localStorage ??= { _s: {}, getItem(k) { return this._s[k] ?? null; }, setItem(k, v) { this._s[k] = String(v); }, removeItem(k) { delete this._s[k]; } };
globalThis.toastr = { warning: () => {}, info: () => {}, success: () => {} };
const sse = chunks => new Response(new ReadableStream({ start(c) { for (const x of chunks) c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(x)}\n\n`)); c.enqueue(new TextEncoder().encode('data: [DONE]\n\n')); c.close(); } }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
let next = null; globalThis.fetch = async () => next();
L.wireRequestLog();
const ask = async (kind, res) => { ST.run.lastGenType = kind; L.noteRequest({ model: 'anthropic/claude-opus-5.5', messages: [{ role: 'system', content: 'Card text' }, { role: 'assistant', content: 'He lights a cigarette.' }, { role: 'user', content: [{ type: 'text', text: 'note' }] }], stream: true }); next = () => res; const r = await fetch('/api/backends/chat-completions/generate', {}); await r.text(); await new Promise(s => setTimeout(s, 30)); return L.requestLog().at(-1); };
await ask('normal', sse([{ choices: [{ delta: { content: 'Fine.' } }] }, { choices: [{ delta: {}, finish_reason: 'stop' }] }]));
ok(!L.stoppedRequest(), 'a normal reply keeps nothing');
const r = await ask('continue', sse([{ choices: [{ delta: {}, finish_reason: 'stop', native_finish_reason: 'refusal' }] }]));
const s = L.stoppedRequest(), text = L.stoppedRequestText();
ok(s && s.messages.length === 3 && s.kind === 'continue', 'a stopped request is kept whole', s);
ok(!('msgs' in r), 'the log row itself stays small');
ok(/===== 2\. assistant =====\nHe lights a cigarette\./.test(text) && /"type":"text"/.test(text), 'copy text has every message with its role', text);
ok(/Copy the stopped request/.test(L.describeProblem(r)), 'the notice says where to copy it');
L.clearStoppedRequest(); ok(!L.stoppedRequest(), 'clear removes it');
// The prompt side.
reset({ v5: true }); C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
user('Lamb sits down.'); rec(); bot('He reads.' + w('moment: he read | landed: Doctor Easterman: calm a little / the quiet')); rec(); user('Lamb reads too.'); rec();
const n = await note(), all = `${n.guide}\n${n.note}`;
ok(!/your thinking|own prose|usually slips|short report|earlier replies were written/i.test(all), 'no talk of thinking, own prose or Claude’s habits', all.match(/.{0,40}(your thinking|own prose|usually slips|short report|earlier replies were written).{0,40}/i)?.[0]);
ok(/a short record of what happened in this part of the story/.test(all) && /at the very end of the reply text/.test(all), 'the hidden line is still asked for, at the end');
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
