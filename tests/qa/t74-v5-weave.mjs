// 5 S4: the weave. Links are read from the report, grow only with repeats (not back-to-back), go out only when the
// scene or something still open touches one end, never for her character, and never from a single sighting.
import { C, reset, user, bot, rec, ch, w, note, CH } from './sim.mjs';
import { linksOf } from '../../engine/report.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const L = linksOf('Doctor Easterman: guilt over Mary feeds protecting Lamb (when she is hurt) (takes it for duty); Lamb: needing him strains her plan to leave (pushed down); Easterman: nonsense here');
ok(L.length === 2 && L[0].kind === 'feeds' && L[0].when === 'when she is hurt' && L[0].misread === 'duty', 'parse: kind, when, misread', L[0]);
ok(L[1].kind === 'strains' && L[1].suppressed, 'parse: strains, pushed down', L[1]);
ok(linksOf('Easterman: ambition feeds and strains his marriage')[0]?.kind === 'both', 'parse: both');
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CH.getState(ch()); st.enabled = true; st.gender = 'he';
const link = 'links: Doctor Easterman: guilt over Mary feeds protecting Lamb (when she is hurt); Lamb: needing him strains her plan to leave';
user('Hi.'); rec(); bot('He checks her stitches.' + w('moment: stitches | ' + link)); rec();
user('I cut my hand.'); rec();
let { note: n1 } = await note();
ok(!/Underneath, what drives what/.test(n1), 'seen once: not sent');
bot('He checks again.' + w('moment: again | ' + link)); rec();
user('It hurts, Mary used to say that.'); rec();
let { note: n2 } = await note();
ok(!/Underneath, what drives what/.test(n2), 'a back-to-back repeat does not count', n2.match(/Underneath[^\n]*/));
for (let i = 0; i < 3; i++) { bot('Quiet evening.' + w('moment: quiet')); rec(); user('Okay.'); rec(); }
bot('He binds it.' + w('moment: binds her hand | ' + link)); rec();
user('Mary would have hated this. My hand is hurt.'); rec();
let { note: n3 } = await note(); const line = n3.match(/Underneath, what drives what[^\n]*/)?.[0] ?? '';
ok(/Easterman: guilt over Mary feeds protecting Lamb \(when she is hurt\)/.test(line), 'seen twice and touched: sent', line);
ok(!/plan to leave/.test(line), 'her link is a reading, never sent');
ok(/^Underneath, what drives what:/.test(line) && !/must|should|show it/.test(line), 'said as context', line);
user('Lovely weather.'); rec();
bot('They talk about the weather.' + w('moment: weather')); rec(); user('Sun is nice.'); rec();
let { note: n4 } = await note();
ok(!/Underneath, what drives what/.test(n4), 'scene does not touch it: not sent', n4.match(/Underneath[^\n]*/));
bot('He is quiet.' + w('moment: quiet | stirred: Doctor Easterman: guilt over Mary')); rec(); user('Sun.'); rec();
let { note: n5 } = await note();
ok(/guilt over Mary feeds protecting Lamb/.test(n5), 'a stirred thread brings its link up');
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
