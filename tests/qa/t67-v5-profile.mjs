// 5 (all-in-one): the fuller profile. A birthday the story's date passes raises the age by itself (Keep / Undo),
// the narration's name becomes what the note calls them, background and health go every reply, looks and
// principles when touched or now and then, and none of it changes the cached guide.
import { C, reset, user, bot, rec, note, ch, w } from './sim.mjs';
const CHAT = await import('../../app/chat.js');
const V = await import('../../app/v5/view.js');
const P = await import('../../engine/v5/profile.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const board = d => `<b>Date:</b> ${d} | 9:00 PM\n<b>Location:</b> His office`;
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41.', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CHAT.getState(ch()), me = CHAT.getUserState(), story = CHAT.getStoryState(ch());
st.enabled = true; me.enabled = true; story.enabled = true; st.gender = 'he'; me.gender = 'she';
st.age = 41;
st.profile5 = P.cleanProfile5({ birthday: '03-10', ageDay: P.dayOfDate('Friday, March 3, 1961'), calls: [{ who: 'The narration', name: 'Easterman' }, { who: 'Lamb', name: 'Doctor' }, { who: 'x' }],
    background: { cls: 'Climbed up', school: 'Professional or doctorate', grewUp: 'a mill town in Ohio', accent: '' }, health: 'bad knee from the war', principles: 'never lies to a patient', looks: { hair: 'slicked-back black' } });
ok(st.profile5.calls.length === 2, 'a name row without a name is dropped', st.profile5.calls);
user('Lamb waits.'); rec(); bot('He reads.' + '\n' + board('Saturday, March 4, 1961') + w('moment: he reads')); rec();
let v = V.view5(st, 'char', ch(), C.chat);
ok(v.age === 41 && !v.ageUp, 'before the birthday the age stays', v.age);
ok(v.callName === 'Easterman', 'the narration name is what the note calls him', v.callName);
const n1 = await note();
ok(/Background: climbed up; professional or doctorate; grew up in a mill town in Ohio\./.test(n1.note), 'background goes in the note', n1.note.slice(0, 400));
ok(/Health: bad knee from the war\./.test(n1.note), 'health goes in the note');
ok(/What people call .*Lamb: "Doctor"/.test(n1.note), 'what people call him goes in the note');
ok(!/Profile: 41, an adult/.test(n1.note), 'no bare age line in v5');
user('Days pass.'); rec(); bot('A week on.' + '\n' + board('Monday, March 13, 1961') + w('moment: a week on')); rec();
v = V.view5(st, 'char', ch(), C.chat);
ok(v.age === 42 && v.ageUp === 1, 'the story passing his birthday makes him 42', [v.age, v.ageUp]);
ok(P.ageNow(st, P.dayOfDate('March 13, 1962')).age === 43, 'two birthdays passed, two years');
const n2 = await note();
ok(n1.guide === n2.guide, 'the guide is unchanged by the profile');
// Undo: count on from today without raising the age.
st.profile5 = { ...st.profile5, ageDay: P.dayOfDate('March 13, 1961') }; st.revision = (st.revision ?? 0) + 1;
ok(V.view5(st, 'char', ch(), C.chat).age === 41, 'Undo leaves him 41');
// Her character: things that happen to her are automatic too.
me.age = 19; me.profile5 = P.cleanProfile5({ birthday: '03-12', ageDay: P.dayOfDate('March 1, 1961'), health: 'a cough that will not clear', principles: 'never begs' }); me.revision = (me.revision ?? 0) + 1;
ok(P.ageNow(me, P.dayOfDate('March 13, 1961')).age === 20, 'her birthday raises her age too');
const n3 = await note();
ok(/a cough that will not clear/.test(n3.note), 'her health goes in the note');
ok(!/never begs\. Held, not rigid/.test(n3.note), 'her principles are never told to bend');
ok(P.cleanProfile5({ birthday: '13-40', background: { cls: 'Royalty' } }).birthday === '' && P.cleanProfile5({ background: { cls: 'Royalty' } }).background.cls === '', 'bad birthday and unknown class are dropped');
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
