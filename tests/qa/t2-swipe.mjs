// Swipe from a fight to an apology: does every system return to the pre-fight state?
import { C, R, CH, reset, user, bot, swipe, rec, st, meta, w, note } from './sim.mjs';
reset();
const s0 = st(); s0.inventory = [{ id: 'knife', text: 'hunting knife', carried: true }]; console.log('cleaned inv', JSON.stringify(st().inventory));
user('I found the letters.');
bot('Damien is quiet.' + w('moods calm +10')); rec();
user('You lied to me!');
const snap = () => { const s = st(); return JSON.stringify({ moods: Object.fromEntries(Object.entries(s.moods).filter(([,v])=>v>0)), inv: s.inventory, about: s.about, fromStory: s.fromStory, user: Object.fromEntries(Object.entries(CH.getUserState().moods).filter(([,v])=>v>0)) }); };
const before = snap();
bot('He tosses the knife in the car. "Get out." He is drunk.' + w('moods furious +30 at you, calm -10 | facts drunk | you: bruised wrist | seems: scared, hurt')); rec();
const fight = snap();
// SillyTavern swipe: pending, then the interceptor reconciles with type swipe, then the new text lands.
const m = C.chat.at(-1); m.swipe_id = m.swipes.length; R.reconcile('swipe');
swipe('He sits down. "I am sorry."' + w('moods remorseful +20 | seems: hurt')); rec();
const after = snap();
console.log('before :', before); console.log('fight  :', fight); console.log('apology:', after);
