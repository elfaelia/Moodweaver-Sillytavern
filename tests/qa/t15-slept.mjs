// "Have they slept together?" is memoised by chat length. Swipe a sex scene away (same length): still yes?
import { C, R, CH, reset, user, bot, swipe, rec, st, w } from './sim.mjs';
import { sexHappened } from '../../engine/scene-words.js';
reset(); st();
const sex = 'He thrusts into her on the couch. She reaches orgasm with a cry. He spills inside her soon after.';
console.log('sexHappened(text) =', sexHappened(sex));
user('Stay.'); bot(sex + w('moods tender +10')); rec();
console.log('slept after the sex reply:', R.bondAxes(CH.target()).slept);
swipe('He leaves without a word.' + w('moods cold +10')); rec();
console.log('slept after swiping to a reply where nothing happened:', R.bondAxes(CH.target()).slept, '(chat length unchanged:', C.chat.length + ')');
