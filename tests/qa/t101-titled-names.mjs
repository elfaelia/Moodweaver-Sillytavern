// 5.1.46: two people with the same title in one scene. "Doctor Kane" is never taken for Doctor Easterman (name checks
// used to compare only the first word), and Easterman is still Easterman with or without his title.
import { C, reset, user, bot, rec, ch, w, note, CH } from './sim.mjs';
import { whichName, firstName, samePerson, keyName } from '../../engine/util.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
ok(whichName('Doctor Kane', 'Doctor Easterman', 'Lamb') === '', 'whichName: another doctor is neither');
ok(whichName('Easterman', 'Doctor Easterman', 'Lamb') === 'a' && whichName('Doctor', 'Doctor Easterman', 'Lamb') === 'a', 'whichName: his surname, or the bare title only he has');
ok(firstName('Mrs Irene Easterman') === 'Irene' && keyName('Doctor Kane') === 'kane', 'first name skips titles');
ok(!samePerson('Doctor Kane', 'Doctor Easterman'), 'samePerson ignores the shared title');
const I = await import('../../engine/intake.js'), him = { name: 'Doctor Easterman', pronoun: 'he' };
ok(I.drinksIn('Doctor Easterman pours a whiskey and drinks it.', him) && !I.drinksIn('Doctor Kane drinks a whiskey.', him), 'drinks: his, not the other doctor\'s');
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CH.getState(ch()); st.enabled = true; st.gender = 'he'; const me = CH.getUserState(); me.enabled = true; me.gender = 'she';
CH.getCast(ch()).push({ id: 'kane1', name: 'Doctor Kane', inScene: true, state: undefined });
user('Doctor Kane barges into the office.'); rec();
bot('Kane sneers at them both.' + w('moment: Doctor Kane barges in | landed: Doctor Kane: contemptuous strongly at Lamb / she is a patient; Doctor Easterman: protective clearly at Lamb / Kane sneered | other: Doctor Kane: he took the ward keys')); rec();
const V = await import('../../app/v5/view.js'), W = await import('../../app/v5/world.js');
const p = V.person5(W.worldFor(ch()), 'char');
ok(!Object.values(p.feel).some(f => f.id === 'contemptuous'), 'Kane\'s contempt is not Easterman\'s', Object.keys(p.feel));
ok(Object.values(p.feel).some(f => f.id === 'protective'), 'Easterman\'s own feeling lands on him');
for (let i = 0; i < 3; i++) { user('Lamb waits.'); rec(); bot('Quiet.' + w('moment: quiet')); rec(); }
user('Lamb waits.'); rec();
const nt = (await note()).note;
ok(/Changed for good[^\n]*Kane took the ward keys/.test(nt), 'what Kane changed is Kane\'s', nt.match(/Changed[^\n]*/)?.[0]);
if (bad) { console.log(`${bad} failed`); process.exit(1); } else console.log('all ok');
