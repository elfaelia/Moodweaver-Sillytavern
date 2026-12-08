// 5: Mind as a lens. The "How X fits together" motive line is back on v5, said as a tendency ("often, not every
// time"), with no act clause (Faces says the face) and plain grammar for a single trait.
import { C, reset, user, bot, rec, ch, w, note, CH } from './sim.mjs';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CH.getState(ch()); st.enabled = true; st.gender = 'he';
st.moods.high_functioning_narcissist = 70; st.moods.charismatic = 60; st.mask = { ids: ['charismatic'], hold: 55 };
user('Hi.'); rec(); bot('Hello.' + w('moment: greeting')); rec();
const { guide, note: n } = await note(), line = (guide + n).match(/How Easterman fits together[^\n]*/)?.[0] ?? '';
ok(/underneath, Easterman is after admiration/.test(line), 'the motive line is sent on v5', line);
ok(/Often, not every time, when admiration is on offer/.test(line), 'its habit is a tendency, not a rule');
ok(/charismatic shapes how/.test(line), 'one trait reads as one');
ok(!/The act \(|never a cover to drop|tint/.test(line), 'no act clause, no tint');
// The two stories: his own understanding goes out when it shifts; hers (Claude's reading) never does.
bot('He thinks about what they are.' + w('moment: he takes stock | story: Doctor Easterman: she is a patient he is saving; Lamb: he loves her and cannot say it')); rec();
const { note: s2 } = await note();
ok(/How Easterman sees the two of them now, in Easterman's own understanding: she is a patient he is saving\./.test(s2), 'his story goes out', s2.match(/How Easterman sees[^\n]*/));
ok(!/he loves her and cannot say it/.test(s2), 'her story, a reading, does not');
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
