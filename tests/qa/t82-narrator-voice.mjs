// 5.1.15: a narration-only author stays out of speech, and his own sample lines decide how he talks.
import { C, reset, user, bot, rec, note, ch, w } from './sim.mjs';
const CHAT = await import('../../app/chat.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41, a psychiatrist in 1960.' };
const st = CHAT.getState(ch()), me = CHAT.getUserState(), story = CHAT.getStoryState(ch());
st.enabled = true; me.enabled = true; story.enabled = true; st.gender = 'he';
st.voice = [{ t: '"You\'ll eat all of it tonight. I won\'t ask twice."' }, { t: '"Now, now. There\'s no call for that."' }];
Object.assign(story.moods, { author_vladimir_nabokov: 70, author_robert_bloch: 60, pov_close_third: 70 });
story.authorRole = { author_vladimir_nabokov: 'narration', author_robert_bloch: 'dialogue' };
user('Lamb sits on the bed.'); rec(); bot('He looks at her.' + w('moment: he looks')); rec(); user('She waits.'); rec();
const n = (await note()).note;
ok(/Vladimir Nabokov writes only the narration: what people say aloud never takes on its style/.test(n), 'narration-only author kept out of speech', n.match(/Voice:[^\n]*/)?.[0]);
ok(/These decide how Easterman talks, over any author's style/.test(n), 'his samples decide how he talks', n.match(/How Easterman sounds[^\n]*/)?.[0]);
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
