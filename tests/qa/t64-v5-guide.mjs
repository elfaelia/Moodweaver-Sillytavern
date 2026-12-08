// 5 (all-in-one): the cached guide must not change from reply to reply, or prompt caching breaks and every reply pays
// for the whole guide again. Feelings, wants, stress and scene changes all go in the note; the guide stays byte-identical.
import { C, R, reset, user, bot, rec, note, ch, meta, w } from './sim.mjs';
const CHAT = await import('../../app/chat.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41, a psychiatrist in 1960.', personality: 'Courteous, exacting, possessive.', scenario: '', first_mes: '', mes_example: '' };
C.powerUserSettings.persona_description = 'Lamb is a woman, 22.';
const st = CHAT.getState(ch()), me = CHAT.getUserState(), story = CHAT.getStoryState(ch());
st.enabled = true; me.enabled = true; story.enabled = true;
Object.assign(st.moods, { possessive: 70, control_freak: 65, repressed: 60, perfectionist: 60 }); st.gender = 'he'; st.age = 41;
st.voice = [{ t: '"Now, now. There\'s no call for that."' }]; st.petNames = 'my dear';
me.gender = 'she';
Object.assign(story.moods, { pov_close_third: 70, prose_subtext: 60, author_richard_yates: 60, author_patricia_highsmith: 60, author_john_cheever: 50 });
user('Lamb reads by the window.'); rec();
R.bondData(ch()); meta().bond['char:easterman.png'].on = true;
const first = (await note()).guide;
ok(first.length > 1000, 'the guide is built', first.length);
const beats = [
    ['Lamb asks where he was.', 'He hangs up his coat.' + w('moment: Easterman comes home late | landed: Doctor Easterman: irritated clearly at Lamb / the question')],
    ['Lamb says: "Your wife called."', 'His jaw sets.' + w('moment: Easterman hears Ruth called | landed: Doctor Easterman: afraid strongly / found out | stirred: Doctor Easterman: what Ruth knows')],
    ['((Time skip: the next morning.))', 'Morning light.' + w('moment: breakfast the next morning | hours: 10')],
    ['Lamb kisses him.', 'He pulls her close, breathing hard.' + w('moment: Easterman and Lamb kiss | landed: Doctor Easterman: desire strongly at Lamb / the kiss')],
];
let same = true;
for (const [u, b] of beats) { user(u); rec(); bot(b); rec(); const g = (await note()).guide; if (g !== first) { same = false; console.log('guide changed after:', u, g.length, first.length); } }
ok(same, 'the guide stays byte-identical across replies, feelings, a time skip and a heated beat');
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
