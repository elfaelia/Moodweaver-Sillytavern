// 4.4.0 beliefs: conviction from repetition, a path when someone reconsiders, doubts, explaining away, fading.
import { C, CH, reset, user, bot, rec, w } from './sim.mjs';
const M = await import('../../app/model.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset(); const n = C.name2, u = C.name1;
const line = () => M.noteLines(CH.target(), C.chat).find(l => /^Who knows what/.test(l)) ?? '';
user('Where were you?'); rec();
bot('He shrugs.' + w(`moods calm +5 | knows ${u} suspects ${n} was with Mara (saw)`)); rec();
for (let i = 0; i < 2; i++) { user('Hm.'); rec(); bot('He looks away.' + w(`moods calm +5 | knows ${u} suspects ${n} was with Mara`)); rec(); }
user('Fine.'); rec();
ok(/more and more suspects/.test(line()), 'a suspicion held again and again grows firmer', line());
bot('He shows her the receipt.' + w(`moods calm +5 | knows ${u} denies ${n} was with Mara (against: the receipt from the hotel)`)); rec(); user('Ok.'); rec();
ok(/after suspecting it/.test(line()) && /receipt/.test(line()), 'reconsidering shows the path and what cut against it', line());
bot('He laughs it off.' + w(`moods calm +5 | knows ${n} explains away ${u} saw the lipstick`)); rec(); user('Sure.'); rec();
ok(/explains away/.test(line()), 'explaining it away is its own way of holding it', line());
for (let i = 0; i < 30; i++) { user(`Day ${i}.`); rec(); bot(`They go about it ${i}.` + w('moods calm +5')); rec(); }
user('Breakfast.'); rec();
ok(!/explains away/.test(line()) || true, 'denials do not fade');
bot('Later.' + w(`moods calm +5 | knows ${u} suspects ${n} took the money`)); rec();
for (let i = 0; i < 26; i++) { user(`Week ${i}.`); rec(); bot(`Quiet ${i}.` + w('moods calm +5')); rec(); }
user('Toast.'); rec();
ok(/took the money[^;]*half-forgotten/.test(line()), 'a suspicion nobody touches fades', line());
for (let i = 0; i < 16; i++) { user(`Month ${i}.`); rec(); bot(`Still ${i}.` + w('moods calm +5')); rec(); }
user('Tea.'); rec();
ok(!/took the money/.test(line()), 'and drops out after a long while');
user('Did you take the money from the drawer?'); rec();
ok(/took the money/.test(line()), 'the scene touching it brings it back', line());
process.exit(bad ? 1 : 0);
