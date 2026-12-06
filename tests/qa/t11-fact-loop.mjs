// Feedback loop: the board is told to carry its last Physical State forward. Does a fact that should wear off
// ("drunk", lasts 6 hours) ever wear off while the board keeps repeating it?
import { C, R, CH, reset, user, bot, rec, st, w } from './sim.mjs';
for (const echo of [false, true]) {
  reset();
  const board = (h, phys) => `\n<div class="ihyll-style"><b>Date:</b> Friday<br><b>Time:</b> ${h}:00 PM<br><b>Location:</b> his apartment<br><b>Physical State:</b> ${phys}</div>`;
  user('Drink with me.'); bot('He downs the whiskey.' + board(6, 'drunk, flushed') + w('moods amused +10 | facts drunk')); rec();
  const trail = [st().moods.drunk];
  for (let i = 1; i <= 8; i++) { user(`Msg ${i}`); bot(`Reply ${i}.` + board(6 + i, echo ? 'drunk, flushed' : 'flushed') + w('moods amused +5')); rec(); trail.push(st().moods.drunk ?? 0); }
  console.log(`board ${echo ? 'repeats "drunk"' : 'drops "drunk"  '}: drunk over 8 in-story hours ->`, trail.join(' '), '| hungover:', st().moods.hungover ?? 0);
}
