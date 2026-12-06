// Edit an old reply's hidden line ("he hates her" -> "he loves her"): what follows the edit and what doesn't?
import { C, R, CH, reset, user, bot, rec, st, meta, w } from './sim.mjs';
import { computeSides } from '../../engine/sides.js';
import { paceOf } from '../../engine/bond.js';
reset();
const sides = () => { const ch = CH.target(), b = R.bondData(ch); return computeSides(b, R.bondList(ch), paceOf(b).cap).c; };
const show = label => console.log(label.padEnd(22), 'moods', JSON.stringify(Object.fromEntries(Object.entries(st().moods).filter(([,v])=>v>0))), '| his side', JSON.stringify(sides()));
user('Hi.'); const old = bot('He sneers at her.' + w('moods hateful +30 | sides Damien regard -8, desire -5')); rec();
for (let i = 0; i < 3; i++) { user(`Msg ${i}`); bot(`Reply ${i}.` + w('moods curious +5')); rec(); }
show('before edit:');
// The player edits reply 1's text and hidden line (SillyTavern keeps send_date; MESSAGE_EDITED -> queueBoard -> reconcile)
old.mes = 'He smiles at her.' + w('moods loving +30 | sides Damien regard +8, desire +5'); old.swipes[0] = old.mes;
console.log(rec().notes);
show('after edit:');
