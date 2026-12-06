// Arcs and shape clocks are settled/added by the note builder itself. Does swiping the reply that caused them undo them?
import { C, R, CH, reset, user, bot, rec, st, meta, w, note } from './sim.mjs';
reset(); st();
const story = CH.getStoryState(CH.target()); story.arc = { id: 'slow_burn', from: -1, pushed: 3 };
user('Hi.'); bot('They talk.' + w('moods curious +10')); rec(); await note();
user('Kiss me.'); bot('He kisses her.' + w('moods tender +10 | arc: next')); rec(); await note();   // preview build after the reply arrives
console.log('after the landing reply: arc =', JSON.stringify(story.arc), '| arcMarks =', JSON.stringify(story.arcMarks));
const m = C.chat.at(-1); m.swipe_id = m.swipes.length; R.reconcile('swipe'); await N_swipe();
async function N_swipe() { const N = await import('../../app/note.js'); await N.syncPrompt(true, C.chat, 'swipe'); }
console.log('swiped away (note rebuilt for the swipe): arc =', JSON.stringify(story.arc), '| arcMarks =', JSON.stringify(story.arcMarks));
