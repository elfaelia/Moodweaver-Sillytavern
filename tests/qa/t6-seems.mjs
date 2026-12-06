// The player's feelings read from "seems": does swiping a reply put them back exactly?
import { C, R, CH, reset, user, bot, rec, st, meta, w } from './sim.mjs';
reset();
const you = () => JSON.stringify(Object.fromEntries(Object.entries(CH.getUserState().moods).filter(([,v])=>v>0)));
user('I back away.'); bot('He steps closer.' + w('moods angry +10 | seems: scared')); rec();
user('I laugh it off.'); rec();
const before = you();
bot('He laughs too.' + w('moods amused +10 | seems: happy')); rec();
const after = you();
console.log('record um:', JSON.stringify(meta().applied['char:damien.png'].at(-1).um));
const m = C.chat.at(-1); m.swipe_id = m.swipes.length; R.reconcile('swipe');
console.log('before reply :', before); console.log('after reply  :', after); console.log('after swiping it away:', you());
