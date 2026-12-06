// 4.0.8: a fresh chat's starting point reads the intro (greeting + her setup message) before the card, and her
// character's own side follows what the persona or intro says she feels (obsessed with him), not the start's guess.
import { C, R, CH, reset, user, bot, rec, st, meta, w, note } from './sim.mjs';
let bad = 0; const check = (ok, what, got) => { if (!ok) { bad++; console.log('WRONG', what, got === undefined ? '' : JSON.stringify(got)); } };
const card = C.characters[0], oldDesc = card.description, oldPersona = C.powerUserSettings.persona_description;
card.description = 'Damien runs the facility. Lily is held captive in his ward.';
C.powerUserSettings.persona_description = 'Lily is a patient. Lily is obsessed with Damien and would do anything for him.';
reset(); 
C.chat.push({ name: 'Damien', is_user: false, is_system: false, mes: 'Damien locks his office door. Damien and Lily have been having an affair for months, and tonight his wife is out of town.', send_date: 'x', swipes: ['x'], swipe_id: 0, swipe_info: [{}] });
st(); user('She climbs onto his desk.'); rec();
let n = await note();
const bond = Object.values(meta().bond)[0];
check(bond.start?.id === 'affair', 'the intro (affair) wins over the card (captive)', bond.start);
check(/intro/.test(bond.start?.why ?? ''), 'why names the intro', bond.start?.why);
check(bond.sides?.set?.u?.a?.v === 85 && bond.sides.set.u.x?.v === 0, 'her side from the persona: obsessed, not afraid', bond.sides?.set?.u);
check(/obsessed/.test(bond.start?.lean ?? ''), 'lean kept', bond.start);
check(/having an affair/.test(n.note), 'history line in the note');
// a fresh chat with only the card: captive, and her persona still decides her side
reset(); st(); user('Hello.'); rec(); await note();
const b2 = Object.values(meta().bond)[0];
check(b2.start?.id === 'captive' && b2.sides.set.u.x?.v === 0 && b2.sides.set.u.d?.v === 60, 'card captive, her side obsessed', [b2.start, b2.sides?.set?.u]);
// after the first reply it no longer changes
bot('He looks up.' + w('moods fond +5')); rec(); user('x'); rec();
C.powerUserSettings.persona_description = 'Lily is terrified of Damien.'; await note();
check(Object.values(meta().bond)[0].sides.set.u.x?.v === 0, 'no change after the first reply');
// leans: a feeling of his is not hers
const { leanFromText } = await import('../../engine/starts.js');
check(leanFromText('Damien is obsessed with Lily.', 'Damien', 'Lily') === null, "his obsession isn't her lean");
check(leanFromText('Lily is afraid of him.', 'Damien', 'Lily')?.word === 'afraid', 'her fear');
const { startFromText } = await import('../../engine/starts.js');
check(startFromText('Easterman and Lamb have been having an affair since spring.', 'Doctor Easterman', 'Lamb')?.id === 'affair', 'a title in the name is skipped');
check(leanFromText('Lamb is obsessed with Easterman.', 'Doctor Easterman', 'Lamb')?.word === 'obsessed', 'lean with a titled name');
card.description = oldDesc; C.powerUserSettings.persona_description = oldPersona;
console.log(bad ? `${bad} wrong` : 'start ok'); process.exit(bad ? 1 : 0);
