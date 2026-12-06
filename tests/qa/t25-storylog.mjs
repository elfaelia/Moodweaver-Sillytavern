// 4.0 Story log: events per reply, a point on each swipe, swipe compare, leave out of the story.
import { C, R, CH, reset, user, bot, swipe, rec, st, meta, w } from './sim.mjs';
const SL = await import('../../app/storylog.js');
reset(); st();
const moods = () => JSON.stringify(Object.fromEntries(Object.entries(st().moods).filter(([,v])=>v>0)));
user('Hi.'); bot('He smiles.' + w('moods happy +10 | sides Damien attach +3')); rec();
user('Where were you?'); bot('He hits the wall.' + w('moods angry +30 | sides Damien trust -6; Lily fear +8 | remember: he hit the wall')); rec();
swipe('He shrugs and laughs it off.' + w('moods amused +10')); rec();
const log = SL.storyLog(CH.target());
console.log('log replies:', log.length, '| newest events:', JSON.stringify(log.at(-1).events));
const m = C.chat.at(-1);
console.log('swipe points:', m.swipe_info.map(i => i.extra?.moodweaver_pt ? 'yes' : 'no').join(','));
for (const r of SL.swipesOf(CH.target(), m)) console.log(`swipe ${r.i}${r.on ? ' (on)' : ''}:`, r.said.slice(0, 40), '|', r.events.map(e => `${e.sig}:${e.text}`).join('; '), '| diff', JSON.stringify(r.diff));
// leave a middle reply out, then back in
reset(); st();
user('a'); bot('One.' + w('moods curious +10')); rec();
user('b'); bot('He rages.' + w('moods angry +30')); rec();
user('c'); bot('He sulks.' + w('moods sad +20')); rec();
console.log('before leave-out:', moods());
SL.leaveOut(C.chat[3], true); console.log(JSON.stringify(rec().notes), 'after leave-out:', moods());
SL.leaveOut(C.chat[3], false); console.log(JSON.stringify(rec().notes), 'after put back:', moods());
// reading never writes
const before = JSON.stringify(meta()); SL.storyLog(CH.target()); SL.swipesOf(CH.target(), C.chat.at(-1)); console.log('reading changed state:', JSON.stringify(meta()) !== before);
