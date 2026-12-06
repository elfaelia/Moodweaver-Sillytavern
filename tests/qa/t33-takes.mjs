// 4.1.0 readings by trait: a possessive character takes attention elsewhere as theft; only when her newest message
// does that; never twice running for the same trigger; at most two; none when he wrote last.
import { C, R, CH, reset, user, bot, rec, st, w, note } from './sim.mjs';
const M = await import('../../app/model.js');
const ch = () => CH.target();
let bad = 0; const check = (ok, what, got) => { if (!ok) { bad++; console.log('WRONG', what, got === undefined ? '' : JSON.stringify(got)); } };
reset(); const s = st(); s.moods.possessive_nature = 75; s.moods.prideful = 60; s.moods.anxious_attachment = 55;
user('Hello.'); bot('He nods.' + w('moods calm +5')); rec();
user('She laughs with the orderly, then says she has to go home.'); rec();
let n = await note();
const line = n.note.match(/How Damien tends to take[^\n]*/)?.[0] ?? '';
check(/something taken from Damien/.test(line) && /start of losing Lily/.test(line), 'two readings, possessive + anxious', line);
check(!/How Damien tends/.test(n.guide), 'not in the guide');
check(M.takesNow(ch()).length === 2, 'takesNow two');
bot('He watches her.' + w('moods jealous +10')); rec();
check(M.takesNow(ch()).length === 0, 'none while his reply is last');
user('She smiles at the guard on her way out.'); rec();
check(!M.takesNow(ch()).some(t => t.trigger === 'elsewhere'), 'same trigger not twice running', M.takesNow(ch()));
bot('He says nothing.'); rec(); user('She sits down.'); rec();
check(M.takesNow(ch()).length === 0, 'nothing triggered, nothing sent');
check(M.readingRules(ch()).some(r => r.trait === 'possessive_nature' && r.rules.length >= 2), 'rules list for the panel', M.readingRules(ch()));
console.log(bad ? `${bad} wrong` : 'takes ok'); process.exit(bad ? 1 : 0);
