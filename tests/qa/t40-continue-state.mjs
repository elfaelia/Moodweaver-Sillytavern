// 4.3.7 audit: Continue, repeated Continue, swipe away and back, and regenerate. A continued reply must end in the
// same state as one reply holding both parts; swiping to another version must keep nothing from the continued one;
// swiping back must bring it back exactly.
import { C, R, reset, user, bot, swipe, swipeTo, rec, st, w } from './sim.mjs';
let bad = 0; const ok = (c, m, extra = '') => { if (!c) { bad++; console.log('FAIL', m, extra); } else console.log('ok  ', m); };
const snap = () => { const s = st(); return JSON.stringify({ moods: Object.fromEntries(Object.entries(s.moods ?? {}).filter(([, v]) => v > 0).sort()), about: s.about, fromStory: s.fromStory }); };
// The SillyTavern continue: the new text is added to the message (and to its current swipe), then the change event.
const cont = add => { const m = C.chat.at(-1); m.mes += add; m.swipes[m.swipe_id] = m.mes; R.reconcile('continue'); rec(); };
const A = 'He looks up.', B = ' Then he laughs.', D = ' He leaves.';
// One reply holding everything.
reset(); user('Hi.'); rec(); bot(A + B + D + w('moods wary +10, amused +10, restless +10')); rec(); const whole = snap();
// The same reply arriving in three parts, each line holding only its own part.
reset(); user('Hi.'); rec(); bot(A + w('moods wary +10')); rec();
cont(B + w('moods amused +10')); const two = snap();
cont(D + w('moods restless +10')); const three = snap();
ok(three === whole, 'continued twice = one whole reply', `\n  whole ${whole}\n  three ${three}`);
// Swipe to another version: nothing from the continued one stays.
const m = C.chat.at(-1); m.swipe_id = m.swipes.length; R.reconcile('swipe');
swipe('He sighs.' + w('moods tired +10')); rec(); const other = snap();
reset(); user('Hi.'); rec(); bot('He sighs.' + w('moods tired +10')); rec(); const otherFresh = snap();
ok(other === otherFresh, 'swiping away leaves nothing from the continued version', `\n  fresh ${otherFresh}\n  after ${other}`);
// Back in the first chat: swipe back to the continued version.
reset(); user('Hi.'); rec(); bot(A + w('moods wary +10')); rec(); cont(B + w('moods amused +10'));
const m2 = C.chat.at(-1); m2.swipe_id = m2.swipes.length; R.reconcile('swipe'); swipe('He sighs.' + w('moods tired +10')); rec();
swipeTo(0); rec(); const back = snap();
ok(back === two, 'swiping back restores the continued version exactly', `\n  two  ${two}\n  back ${back}`);
// Regenerate: SillyTavern deletes the reply, then the interceptor reconciles with type regenerate.
C.chat.pop(); R.reconcile('regenerate'); bot('New take.' + w('moods calm +10')); rec(); const regen = snap();
reset(); user('Hi.'); rec(); bot('New take.' + w('moods calm +10')); rec(); const regenFresh = snap();
ok(regen === regenFresh, 'regenerate after a continue keeps nothing of the old reply', `\n  fresh ${regenFresh}\n  regen ${regen}`);
process.exit(bad ? 1 : 0);
