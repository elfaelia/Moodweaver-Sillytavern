// 5.1.20: a Continue keeps the reply's own hidden line (SillyTavern rebuilds the reply from the stripped prompt copy).
import { C, reset, user, bot, rec, w } from './sim.mjs';
const K = await import('../../app/continue-keep.js'), W = await import('../../engine/weave.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got ?? ''); } else console.log('ok  ', m); };
reset({ v5: true });
user('Lamb sits on the bed.'); rec();
const orig = 'He looks at her for a long time.\n\n' + w('moment: he looks | feel: tender +5');
bot(orig); rec();
const stripped = W.stripWeave(orig);
K.noteContinued(orig, stripped);
// What SillyTavern saves after the Continue: the stripped text, the postfix, and the new part with its own line.
const m = C.chat.at(-1); m.mes = `${stripped}\n\n"Come here," he says.\n\n${w('moment: he asks her over')}`; if (m.swipes) m.swipes[m.swipe_id ?? 0] = m.mes;
ok(await K.restoreContinued(), 'restored');
ok(W.weaveLines(m.mes).length === 2 && m.mes.indexOf('feel: tender') < m.mes.indexOf('Come here'), 'both hidden lines, the old one where it was', m.mes);
ok(W.stripWeave(m.mes).includes('He looks at her for a long time.') && W.stripWeave(m.mes).includes('"Come here," he says.'), 'visible text unchanged');
ok(!(await K.restoreContinued()), 'only once');
// The nudge after his reply goes as a user message, so the request never ends on his reply (a prefill).
const ST = await import('../../app/state.js');
ST.run.continuing = true;
const req = { chat: [{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'He looks.' }, { role: 'system', content: '[Continue your last message]' }] };
ok(K.fixContinueNudge(req) && req.chat.at(-1).role === 'user' && req.chat.at(-1).content.includes('want more of this reply'), 'continue nudge sent as user, asking for new story');
ok(K.fixContinueNudge(req) && req.chat.at(-1).content.split('want more').length === 2, 'the ask is added once');
const bare = { chat: [{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'He looks.' }] };
ok(K.fixContinueNudge(bare) && bare.chat.at(-1).role === 'user', 'no nudge: a user turn with the ask is added');
ST.run.continuing = false;
const norm = { chat: [{ role: 'assistant', content: 'x' }, { role: 'system', content: 'note' }] };
ok(!K.fixContinueNudge(norm) && norm.chat.at(-1).role === 'system', 'normal replies untouched');
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
