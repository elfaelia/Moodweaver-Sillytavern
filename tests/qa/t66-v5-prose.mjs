// 5 (all-in-one): the player's writing samples (Story › Writing samples). Always: in the cached guide, the same every
// reply. Every N: in the note on those replies only, so the guide never changes. Claude is told to take the feel, never
// the people, names or lines. Long ones are cut at a sentence end.
import { C, reset, user, bot, rec, note, ch, meta, w } from './sim.mjs';
const CHAT = await import('../../app/chat.js');
const { proseExamples } = await import('../../engine/v5/craft.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41.', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CHAT.getState(ch()), me = CHAT.getUserState(), story = CHAT.getStoryState(ch());
st.enabled = true; me.enabled = true; story.enabled = true; st.gender = 'he'; me.gender = 'she';
const SAMPLE = 'She set the cup down without a sound. The kitchen was cold. "You’re late," he said, and did not look up.';
story.prose = { list: [SAMPLE], send: 'always', n: 4 };
user('Lamb waits.'); rec();
let n1 = await note();
ok(n1.guide.includes('<prose_examples>') && n1.guide.includes('did not look up'), 'Always: the sample is in the cached guide');
ok(/never used here/.test(n1.guide), 'Claude is told to take the feel, never the people, names or lines');
ok(!n1.note.includes('<prose_examples>'), 'and not repeated in the note');
story.prose = { list: [SAMPLE], send: 'every', n: 3 };
const guides = new Set(), hits = [];
for (let i = 0; i < 6; i++) { bot(`He reads, ${i}.` + w(`moment: Easterman reads ${i}`)); rec(); user(`Lamb waits ${i}.`); rec(); const n = await note(); guides.add(n.guide); hits.push(n.note.includes('<prose_examples>')); }
ok(guides.size === 1 && ![...guides][0].includes('<prose_examples>'), 'Every N: the guide stays the same and holds no sample');
ok(hits.some(Boolean) && hits.some(x => !x), 'Every N: the sample goes in the note on some replies only', hits);
const long = Array.from({ length: 40 }, (_, i) => `Sentence number ${i} goes on a little.`).join(' ');
const cut = proseExamples([long]).find(l => l.startsWith('<example>')) ?? '';
ok(/\.\n<\/example>$/.test(cut) || /\.$/.test(cut.split('\n')[1] ?? ''), 'a long sample is cut at a sentence end', cut.slice(-60));
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
