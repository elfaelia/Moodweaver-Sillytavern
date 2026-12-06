// 4.2.0: things in the story: where an object was left and its state, from the hidden line's `things` field; who
// believes what about it (and whose idea is from before it moved); a note line for the ones in play.
import { C, reset, user, bot, rec, st, w, note } from './sim.mjs';
let bad = 0; const check = (ok, what, got) => { if (!ok) { bad++; console.log('WRONG', what, got === undefined ? '' : JSON.stringify(got)); } };
const M = await import('../../app/model.js');
const ch = () => C.characters[0];
reset(); st();
user('She slips into his office.'); rec();
bot('He leaves the ward pass in his desk drawer.' + w('moods fond +5 | things: the ward pass: in his desk drawer | knows: Vic knows the ward pass is in his desk drawer (saw)')); rec();
user('She waits until he leaves, then takes the pass from the drawer.'); rec();
bot('Later.' + w('moods fond +5 | things: the ward pass: in Lily\'s coat pocket (hidden); his letter: destroyed')); rec();
let t = M.things(ch());
const pass = t.find(x => /pass/.test(x.name));
check(pass?.where === "in Lily's coat pocket" && pass.state === 'hidden', 'pass moved and hidden', pass);
check(pass?.moves.length === 2, 'two moves', pass?.moves);
check(t.find(x => /letter/.test(x.name))?.state === 'destroyed' && !t.find(x => /letter/.test(x.name)).where, 'destroyed as a state', t.find(x => /letter/.test(x.name)));
const vic = pass?.believed.find(b => b.name === 'Vic');
check(vic?.stale === true, "Vic's idea is from before it moved", pass?.believed);
// an echo doesn't count as a move
user('She pats her pocket.'); rec();
bot('He notices nothing.' + w('moods fond +5 | things: ward pass: in Lily\'s coat pocket (hidden)')); rec();
check(M.things(ch()).find(x => /pass/.test(x.name)).moves.length === 2, 'an echo is not a move');
// the note: things in play, and Vic's old idea when Vic is present
C.chat.at(-1).mes += ''; user('Vic walks in. She keeps the pass hidden.'); rec();
let n = await note();
check(/Things in play[^\n]*ward pass: in Lily's coat pocket, hidden/.test(n.note), 'note names where the pass is', n.note.match(/Things in play[^\n]*/)?.[0]);
check(/things: only when something that matters/.test(n.guide + n.note), 'asked when an object is named');
// removed by hand
await M.forget(ch(), pass.forget, pass.name);
check(!M.things(ch()).some(x => /pass/.test(x.name)), 'removed with the x');
n = await note(); check(!/ward pass: in Lily/.test(n.note), 'not sent after removing');
// parsing
const { parseWeave } = await import('../../engine/weave.js');
const p = parseWeave(w('things: a gun: with Vic; the key — lost; letters = under the floorboards (hidden)'));
check(p?.things?.length === 3 && p.things[1].state === 'lost' && p.things[2].where === 'under the floorboards', 'parse forms', p?.things);
console.log(bad ? `${bad} wrong` : 'things ok'); process.exit(bad ? 1 : 0);
