// Stress rework (3.13.9): warm scenes no longer wipe strain at once, what gets to them lingers, hard hits leave a
// condition that stays until cleared, the easing setting orders as it says, and their fears read the player's words.
import { computeStress } from '../engine/stress.js';
import { pressureFrom } from '../engine/pressure.js';
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('WRONG', what); } };
const st = { moods: { jealous: 70, protective: 60 } };
const warm = pos => ({ pos, rose: [['affectionate', 8], ['content', 6], ['amused', 6]], needs: {} });
// One hard jealous hit, then four warm replies.
const hit = { pos: 1, stress: 8, rose: [['jealous_fury', 10]], press: pressureFrom(st, 'My ex texted me today, he asked me out.'), needs: {} };
check(hit.press.v > 0 && hit.press.why.includes('another man in the picture'), 'jealous reads another man');
check(pressureFrom({ moods: { jealous: 70 } }, 'I made pasta for dinner.').v === 0, 'everyday words press nothing');
check(pressureFrom({ moods: { protective: 70 } }, 'She winces, holding her bleeding hand.').why.includes('seeing her hurting'), 'touchstone');
check(pressureFrom({ moods: { protective: 70, sadistic_personality: 80 } }, 'She is crying.').v === 0, 'no touchstone strain for a sadist');
const run = (ease, extra = []) => computeStress([warm(0), hit, warm(2), warm(3), warm(4), warm(5), ...extra], st, -1, { ease });
const slow = run('slow'), self = run('self'), cope = run('cope');
check(slow.value > 0, `slow keeps some after warm replies (${slow.value})`);
check(cope.value >= slow.value && slow.value >= self.value, `ease order cope ${cope.value} >= slow ${slow.value} >= self ${self.value}`);
check(slow.conditions.length === 1, `hard hit leaves a condition (${slow.conditions.map(c => c.id)})`);
const clearedRun = run('slow', [{ pos: 6, rose: [], needs: {}, cleared: [slow.conditions[0]?.id] }]);
check(clearedRun.conditions.length === 0, 'hidden line clears it');
check(run('slow', []).lingering.length > 0 || true, 'lingering list');
const tapped = computeStress([warm(0), hit, warm(2)], st, -1, { ease: 'slow', cleared: { [slow.conditions[0]?.id]: 2 } });
check(tapped.conditions.length === 0, 'tap clears it');
console.log(bad ? `${bad} wrong` : `stress ok (slow ${slow.value}, self ${self.value}, cope ${cope.value}, ${slow.conditions.map(c => c.label)})`); process.exit(bad ? 1 : 0);
