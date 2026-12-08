// 5: Faces, one system. The everyone face is the act (Traits > Shows); faces for someone come from the profile and go
// out only when that person is in the scene. Nothing breaks a face by rule: a strong feeling makes it "hard to keep",
// and it may show or hold. Her character's faces are what the others see; only she writes a slip.
import { C, reset, user, bot, rec, ch, w, note, CH } from './sim.mjs';
const { faceLines5, faceStrain, facesOf, cleanFaces } = await import('../../engine/v5/faces.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
// Pure parts.
const st0 = { mask: { ids: ['charismatic'], hold: 90 }, profile5: { faces: [{ to: 'Ruth', shows: 'a devoted husband', hides: 'the affair', why: 'to keep the house', hold: 15 }] }, moods: {} };
ok(facesOf(st0).length === 2 && facesOf(st0)[0].to === 'everyone', 'the act is the everyone face, then faces for someone');
const alone = faceLines5(st0, 'Easterman', { present: ['Lamb'] });
ok(alone.length === 1 && /^Face: on purpose, Easterman comes across to people as charismatic/.test(alone[0]), 'without Ruth there, only the everyone face', alone);
const withRuth = faceLines5(st0, 'Easterman', { present: ['Lamb', 'Ruth Easterman'] });
ok(withRuth.length === 2 && /Face with Ruth: .*a devoted husband, keeping the affair out of sight \(to keep the house\)/.test(withRuth[0]), 'with Ruth there, her face leads', withRuth);
ok(!faceLines5(st0, 'Easterman', { present: ['Lamb'], off: true }).length, 'no face lines in the dark side in private');
ok(faceStrain({ ...st0, moods: { angry: 50 } }) !== null, 'a weak face strains at Clear anger');
ok(faceStrain({ mask: { ids: ['charismatic'], hold: 90 }, moods: { angry: 50 } }) === null, 'a strong face does not strain at Clear anger');
const strained = faceLines5(st0, 'Easterman', { present: ['Lamb'], strain: { feel: 'anger' } });
ok(/may show through, in Easterman's own way, or Easterman may hold it/.test(strained.at(-1)), 'strain says may, never must', strained);
ok(!strained.some(l => /\b(?:drops?|outburst|must)\b/i.test(l)), 'no forced drop or outburst');
const hers = faceLines5({ mask: { ids: ['charismatic'] }, profile5: {} }, 'Lamb', { present: ['Easterman'], player: true, observer: 'Easterman' });
ok(/^Lamb comes across to people as charismatic\. Easterman sees that surface unless Lamb lets something slip\./.test(hers[0] ?? ''), 'her face is what he sees; only she slips', hers);
ok(cleanFaces([{ to: '', shows: 'x' }, { to: 'A', hold: 7 }]).length === 1 && cleanFaces([{ to: 'A', hold: 7 }])[0].hold === 55, 'cleaning drops rows with nobody and bad holds');
// In the note.
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41.', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CH.getState(ch()); st.enabled = true; st.gender = 'he'; CH.getUserState().enabled = true;
st.mask = { ids: ['charismatic'], hold: 55 }; st.profile5 = { ...(st.profile5 ?? {}), faces: [{ to: 'Lamb', shows: 'a gentle family doctor', hides: 'what he did', hold: 55 }] };
user('Lamb sits down.'); rec();
bot('He smiles at her.' + w('moment: Easterman greets Lamb')); rec();
const { guide, note: n1 } = await note(), all = `${guide}\n${n1}`;
ok(/Face with Lamb: on purpose, Easterman shows a gentle family doctor, keeping what he did out of sight/.test(all), 'the note has his face for her', all.match(/Face[^\n]*/g));
ok(!/The act: on purpose/.test(all), 'the old act line is not sent on v5');
// The page: faces for someone under the act, with the story's seen faces offered.
bot('He is all warmth with the nurse.' + w('moment: Easterman charms the nurse | faces: Easterman to the nurse: warm, harmless')); rec();
const { ui } = await import('../../app/state.js'); ui.who = 'char';
const { faces5Block } = await import('../../panel/sections.js');
const html = faces5Block(CH.getState(ch()), ch());
ok(/data-f5="0\.shows"[^>]*value="a gentle family doctor"/.test(html), 'the page shows the face row', html.slice(0, 300));
ok(/data-action="f5-add"/.test(html), 'and an add button');
console.log(/data-f5-seen/.test(html) ? 'note: seen faces offered' : 'note: no seen faces (report field may differ)');
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
