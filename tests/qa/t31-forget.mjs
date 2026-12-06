// 4.0.7 remove by hand: a turning point, an expectation, a belief or an unresolved feeling stops going to Claude
// without undoing any reply, comes back if a later reply brings it up again, and unforget brings it back now.
import { C, R, CH, reset, user, bot, rec, st, w, note } from './sim.mjs';
const M = await import('../../app/model.js');
const ch = () => CH.target();
let bad = 0; const check = (ok, what, got) => { if (!ok) { bad++; console.log('WRONG', what, got === undefined ? '' : JSON.stringify(got)); } };
reset(); st();
user('Can I go?');
bot('He hands her the pass.' + w('moods fond +5 | remember: Damien gave Lily her first unescorted pass | expects Lily: he always says yes in the end | knows Lily believes the camera is off (wrong) | unresolved Lily: hurt at Damien / the camera'));
rec(); let n = await note();
check(/unescorted pass/.test(n.note), 'turning point sent before');
const point = M.threads(ch()).find(t => t.forget?.startsWith('point|'));
check(Boolean(point), 'turning point carries a forget token', M.threads(ch()));
await M.forget(ch(), point.forget, point.title); n = await note();
check(!/unescorted pass/.test(n.note), 'turning point gone from the note', n.note.match(/Turning points[^\n]*/)?.[0]);
check(!M.threads(ch()).some(t => t.forget === point.forget), 'and from the threads list');
const e = M.expectations(ch(), 'user')[0]; check(Boolean(e?.forget), 'expectation token', e);
await M.forget(ch(), e.forget, e.text); check(!M.expectations(ch(), 'user').length, 'expectation gone');
const b = M.beliefs(ch())[0]; await M.forget(ch(), b.forget, b.claim); n = await note();
check(!M.beliefs(ch()).length && !/Who knows what/.test(n.note), 'belief gone, note line gone');
const u = M.unresolvedOf(ch(), 'user')[0]; await M.forget(ch(), u.forget, 'hurt'); check(!M.unresolvedOf(ch(), 'user').length, 'unresolved gone');
check(M.forgotten().length === 4 && M.forgotten()[0].text === 'hurt', 'forgotten list, newest first', M.forgotten());
await M.unforget(ch(), e.forget); check(M.expectations(ch(), 'user').length === 1, 'unforget brings it back');
user('Again?'); bot('He nods.' + w('knows Lily believes the camera is off (wrong)')); rec();
check(M.beliefs(ch()).length === 0, 'an echo of the same belief stays removed');
user('Look.'); bot('She sees the red light.' + w('knows Lily knows the camera is on (saw)')); rec();
check(M.beliefs(ch()).length === 1 && M.beliefs(ch())[0].holders[0].stance === 'knows', 'a new turn in the story brings the claim back', M.beliefs(ch()));
check(!/caught in[^\n]*move/i.test((await note()).note), 'no shape move in the note');
console.log(bad ? `${bad} wrong` : 'forget ok'); process.exit(bad ? 1 : 0);
