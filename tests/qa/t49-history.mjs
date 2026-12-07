// 4.4.0: subjective history. Several aspects move at once, each with was / turned when / now; formative turns marked.
import { C, CH, reset, user, bot, rec, note, w } from './sim.mjs';
const M = await import('../../app/model.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset(); const n = C.name2.split(' ')[0], u = C.name1.split(' ')[0];
for (let i = 0; i < 4; i++) { user(`Talk ${i}.`); rec(); bot(`They talk ${i}.` + w(`moods calm +5 | sides ${n} attach +6, trust +5`)); rec(); }
user('I lied about the letters.'); rec();
bot('He goes still.' + w(`moods hurt +20 | sides ${n} trust -25, attach +4 | remember: she admitted she lied about the letters`)); rec();
for (let i = 0; i < 11; i++) { user(`After ${i}.`); rec(); bot(`He keeps close ${i}.` + w(`moods calm +5 | sides ${n} attach +3, trust -1`)); rec(); }
user('So?'); rec();
const h = M.history(CH.target(), 'c'); console.log(JSON.stringify(h));
const t = h.find(a => a.key === 't'), a = h.find(a => a.key === 'a');
ok(t && t.turn?.d < 0 && /lied about the letters/.test(t.turn.why), 'trust fell, and when and why are kept', t);
ok(a && a.now > a.was, 'attachment rose at the same time: aspects move on their own', a);
ok(t?.formative, 'a big turn that held is formative');
const line = M.historyLine(CH.target()); console.log(line);
ok(/own history/.test(line) && /Formative/.test(line) && /without needing to come up/.test(line), 'note line names the history and what is formative');
ok(!/progress|score|overall/i.test(line), 'no overall progress scale');
const { note: nt } = await note(); ok(nt.includes('own history with'), 'it goes in the note');
process.exit(bad ? 1 : 0);
