// 4.1.1: the first reply reads where they already stand from the intro itself ("already:"), since keyword matching
// missed an affair the intro showed but never named (the card said captive: Glass box; with nothing, Strangers).
import { C, reset, user, bot, rec, st, meta, w, note } from './sim.mjs';
let bad = 0; const check = (ok, what, got) => { if (!ok) { bad++; console.log('WRONG', what, got === undefined ? '' : JSON.stringify(got)); } };
const card = C.characters[0], oldDesc = card.description, oldPersona = C.powerUserSettings.persona_description;
card.description = 'Damien runs the facility. Lily is held captive in his ward.';
C.powerUserSettings.persona_description = 'Lily is a patient.';
reset();
C.chat.push({ name: 'Damien', is_user: false, is_system: false, mes: 'Damien locks the office door behind her and kisses her the way he did last night, slow, his wedding ring cold against her jaw.', send_date: 'x', swipes: ['x'], swipe_id: 0, swipe_info: [{}] });
st(); user('She pulls him closer.'); rec();
let n = await note(), all = n.guide + n.note;
const b0 = () => Object.values(meta().bond)[0];
check(b0().start?.id === 'captive', 'before the first reply: the card guess (captive)', b0().start);
check(/already: where Damien and Lily stand/.test(all), 'first reply is asked where they already stand');
check(!/holding Lily for some time/.test(n.note), 'the card guess is not sent as their history');
check(!/right now, /i.test(n.note), 'no dynamic from the card guess on the first reply');
// the first reply says it
bot('He smiles against her mouth.' + w('moods fond +5 | already: affair; Lily obsessed with him')); rec(); user('Again.'); rec();
n = await note(); all = n.guide + n.note;
check(b0().start?.id === 'affair', "the first reply's read sets the start", b0().start);
check(/first reply/.test(b0().start?.why ?? ''), 'why names the first reply', b0().start?.why);
check(b0().sides?.set?.u?.a?.v === 85 && b0().sides.set.u.x?.v === 0, 'her side: obsessed', b0().sides?.set?.u);
check(/having an affair/.test(n.note), 'their history is sent from the second reply');
check(!/already: where/.test(all), 'not asked again');
check(/right now, /i.test(n.note), 'the dynamic is sent again');
// a later note doesn't reapply or change it
await note(); check(b0().start?.id === 'affair', 'stays');
// a fresh chat with nothing to go on: never told they're strangers
card.description = 'Damien is a doctor.'; reset(); st(); user('Hello.'); rec();
n = await note();
check(!/right now, strangers/i.test(n.note), 'Strangers fallback is not sent', n.note.match(/right now[^\n]*/)?.[0]);
bot('Hi.' + w('moods fond +5')); rec(); user('x'); rec(); bot('Mm.' + w('moods fond +5')); rec(); user('y'); rec();
n = await note();
check(!/right now, strangers/i.test(n.note), 'Strangers fallback still not sent later');
check(!/already: where/.test(n.guide + n.note), 'asked for the first two replies only');
// her own pick: never asked, never overridden
reset(); st(); user('Hello.'); rec(); await note();
const { applyStart } = await import('../../engine/starts.js');
const bb = b0(); applyStart(bb, 'friends', [], {}); meta().bond[Object.keys(meta().bond)[0]] = bb;
n = await note();
check(!/already: where/.test(n.guide + n.note), 'not asked when she picked the start');
bot('Hi.' + w('already: lovers')); rec(); user('x'); rec(); await note();
check(b0().start?.id === 'friends' && b0().start?.by === 'you', 'her pick wins', b0().start);
// parsing
const { startFromAlready } = await import('../../engine/starts.js');
check(startFromAlready('secretly lovers; Lily in love')?.id === 'lovers', 'lovers');
check(startFromAlready('just met')?.id === 'strangers', 'just met');
check(startFromAlready('none') === null, 'none');
card.description = oldDesc; C.powerUserSettings.persona_description = oldPersona;
console.log(bad ? `${bad} wrong` : 'already ok'); process.exit(bad ? 1 : 0);
