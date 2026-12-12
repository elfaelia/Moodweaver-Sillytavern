// 5.1.58 (her pick: "Claude's reading leads"): on 5 his skills and dice come from Claude's own report of the last reply,
// not from word lists; everyone's skills sit in the guide; the spare dice go every reply; trait pairs and 1960s lines
// can wake on what the report says happened.
import { C, reset, user, bot, rec, ch, w, CH, N, ST } from './sim.mjs';
import { skillListLine } from '../../engine/skills.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const line = skillListLine([{ name: 'Easterman', st: { skills: { psychiatry: 9, charm: 7, conditioning: 9, torture: 5, cooking: -3 } } }]);
ok(/psychiatry expert \(\+9\)/.test(line) && /cooking poor \(-3\)/.test(line), 'the guide lists skills with their levels', line);
ok(!/conditioning|torture/.test(line), 'skills for working on someone stay out of the guide');
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CH.getState(ch()); st.enabled = true; st.gender = 'he'; st.skills = { charm: 7, psychiatry: 9, lock_picking: 4 };
user('Hi.'); rec(); bot('Hello.' + w('moment: greeting')); rec();
// Her message names flattery and a winning smile; he has charm. Before, that "called on" his charm and rolled it.
user('She notices his winning smile and the way he flatters the nurse.'); rec();
ST.run.diceSalt = 7; await N.syncPrompt(true);
let note = C.prompts['moodweaver-state'] ?? '', guide = C.prompts['moodweaver-guide'] ?? '';
ok(!/Easterman tries charm|win over or persuade/.test(note), 'words in her message no longer call on his skills', note.match(/If [^.]*\./g));
ok(/What each person is good and bad at[^\n]*charm skilled \(\+7\)/.test(guide + note), 'his skills are in the guide with levels');
ok(/Spare dice/.test(note), 'the spare dice are there');
// He used charm on her last reply (Claude's report): it carries on and rolls.
bot('He coaxes her to finish the soup, all patience.' + w('moment: he coaxed her into eating | used: Doctor Easterman: charm')); rec();
user('She takes another spoonful.'); rec();
await N.syncPrompt(true); note = C.prompts['moodweaver-state'] ?? '';
ok(/Easterman[^\n]*charm/i.test(note), 'a skill Claude reported he used carries on into the next reply', note.match(/[^\n]*charm[^\n]*/i)?.[0]);
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
