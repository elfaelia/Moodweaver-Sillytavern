// A cast member's feeling after a time skip plus a cast step on the same reply: does a swipe restore it?
import { C, R, CH, reset, user, bot, rec, st, meta, w } from './sim.mjs';
reset();
const cast = CH.getCast(CH.target()); cast.push({ id: 'mae1', name: 'Mae', inScene: true }); CH.getCast(CH.target());
const mae = () => CH.getCast(CH.target())[0].state.moods.angry;
CH.getCast(CH.target())[0].state.moods.angry = 60;
user('Hi.'); bot('Mae glares.' + w('moods calm +5')); rec();
user('Three days later, I come back.'); rec();
const before = mae();
bot('Three days later, Mae is still sore about it.' + w('cast: Mae: angry +10')); rec();
const after = mae();
console.log('record cs:', JSON.stringify(meta().applied['char:damien.png'].at(-1).cs));
const m = C.chat.at(-1); m.swipe_id = m.swipes.length; R.reconcile('swipe');
console.log('Mae angry before reply', before, '| after reply', after, '| after swiping the reply away', mae());
