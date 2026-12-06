// Hiding the last reply (SillyTavern's eye icon or /hide sets is_system) is treated as a delete by the rewind.
import { C, R, CH, reset, user, bot, rec, st, w } from './sim.mjs';
import { computeSides } from '../../engine/sides.js';
import { paceOf } from '../../engine/bond.js';
reset(); st();
const sides = () => { const ch = CH.target(), b = R.bondData(ch); return JSON.stringify(computeSides(b, R.bondList(ch), paceOf(b).cap).c); };
user('Hi.'); bot('He smiles.' + w('moods happy +10')); rec();
user('Marry me?'); bot('He says yes.' + w('moods elated +30 | sides Damien attach +8')); rec();
console.log('before hiding: moods', JSON.stringify(Object.fromEntries(Object.entries(st().moods).filter(([,v])=>v>0))), '| his side', sides());
C.chat.at(-1).is_system = true; console.log(rec().notes);
console.log('after hiding : moods', JSON.stringify(Object.fromEntries(Object.entries(st().moods).filter(([,v])=>v>0))), '| his side', sides());
C.chat.at(-1).is_system = false; console.log(rec().notes);
console.log('after unhiding: moods', JSON.stringify(Object.fromEntries(Object.entries(st().moods).filter(([,v])=>v>0))), '| his side', sides());
