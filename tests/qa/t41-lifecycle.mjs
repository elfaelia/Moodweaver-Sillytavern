// 4.3.7 audit: the 4.x records (who knows what, things, expectations, turning points) across an edit of an older
// reply and a delete, which the earlier tests only covered for swipes. SillyTavern edits a message in place
// (mes and its current swipe) and fires MESSAGE_EDITED; a delete removes it and fires MESSAGE_DELETED.
import { C, R, CH, reset, user, bot, rec, st, w } from './sim.mjs';
const M = await import('../../app/model.js');
const ch = () => CH.target();
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset(); st();
user('Where are the letters?'); rec();
bot('He pockets the letters.' + w('things letters: in Damien’s coat | knows Lily suspects Damien hid the letters (saw)')); rec();
user('Fine.'); rec();
bot('He smiles.' + w('moods calm +5 | expects Damien: Lily will forgive him')); rec();
user('Later.'); rec();
ok(M.beliefs(ch()).some(b => /letters/.test(b.claim)), 'belief recorded');
ok(M.things(ch()).some(t => /letters/.test(t.name ?? t.text ?? '')), 'thing recorded', M.things(ch()).map(t => t.name ?? t.text));
// Edit the older reply: the player removes the hidden line's knows and things.
const old = C.chat[1]; old.mes = 'He leaves the letters on the desk.' + w('moods calm +5'); old.swipes[old.swipe_id] = old.mes; rec();
ok(!M.beliefs(ch()).some(b => /letters/.test(b.claim)), 'edit takes the belief out', M.beliefs(ch()).map(b => b.claim));
ok(!M.things(ch()).some(t => /letters/.test(t.name ?? t.text ?? '')), 'edit takes the thing out', M.things(ch()).map(t => t.name ?? t.text));
ok(M.expectations(ch(), 'char').some(x => /forgive/.test(x.text)), 'a later reply’s expectation stays', M.expectations(ch(), 'char'));
// Delete the reply that set the expectation.
C.chat.splice(3, 1); rec();
ok(!M.expectations(ch(), 'char').some(x => /forgive/.test(x.text)), 'delete takes the expectation out', M.expectations(ch(), 'char'));
process.exit(bad ? 1 : 0);
