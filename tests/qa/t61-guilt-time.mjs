// 4.11.1: guilt only for crimes they see as wrong (being found out and heat are fear), fears read only the in-story
// part of her message, and story time that passes eases stress.
import { computeStress } from '../../engine/stress.js';
import { pressureFrom } from '../../engine/pressure.js';
import { inStory } from '../../engine/ooc.js';
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('WRONG', what); } };
const calm = pos => ({ pos, rose: [], needs: {} });
const ids = r => r.conditions.map(c => c.id);
// A big crime they see as wrong leaves them Guilty; the same crime seen as worth it never does.
const crimeRun = (guilt, crime) => computeStress([calm(0), { pos: 1, rose: [], needs: {}, crime, guilt }, calm(2)], {}, -1, { ease: 'slow' });
check(ids(crimeRun(true, 10)).includes('guilty'), `guilty view -> Guilty (${ids(crimeRun(true, 10))})`);
check(!ids(crimeRun(false, 3)).includes('guilty'), `worth it -> no Guilty (${ids(crimeRun(false, 3))})`);
// Someone finding out, for a man who sees nothing wrong (crime 0): fear, never guilt.
const found = computeStress([calm(0), { pos: 1, rose: [], needs: {}, crime: 0, guilt: false, exposed: 8 }, calm(2)], {}, -1, { ease: 'slow' });
check(!ids(found).includes('guilty'), `found out, sees nothing wrong -> no Guilty (${ids(found)})`);
check(ids(found).includes('afraid'), `found out -> Afraid (${ids(found)})`);
check(found.value > 0, 'being found out still strains');
// Older callers (no guilt flag) behave as before.
check(ids(computeStress([calm(0), { pos: 1, rose: [], needs: {}, crime: 10 }], {}, -1, {})).includes('guilty'), 'old callers unchanged');
// Time: the same strain, then a reply that skips a week, eases far more than a reply that covers minutes.
const strained = [calm(0), { pos: 1, stress: 15, rose: [], needs: {} }, { pos: 2, stress: 15, rose: [], needs: {} }];
const minutes = computeStress([...strained, { pos: 3, rose: [], needs: {} }], {}, -1, { ease: 'slow' });
const week = computeStress([...strained, { pos: 3, rose: [], needs: {}, hours: 168 }], {}, -1, { ease: 'slow' });
const night = computeStress([...strained, { pos: 3, rose: [], needs: {}, hours: 8 }], {}, -1, { ease: 'slow' });
check(week.value < night.value && night.value < minutes.value, `time eases: minutes ${minutes.value} > night ${night.value} > week ${week.value}`);
// Fears: OOC and imagining don't press; the same words in the story do.
const jealous = { moods: { jealous: 70 } };
check(pressureFrom(jealous, inStory('She kisses him. ((OOC: maybe her ex texts her later?))')).v === 0, 'OOC about an ex presses nothing');
check(pressureFrom(jealous, inStory('What if my ex texted me? Hypothetically.')).v === 0, 'a what-if presses nothing');
check(pressureFrom(jealous, inStory('My ex texted me today, he asked me out.')).v > 0, 'the story still presses');
console.log(bad ? `${bad} wrong` : `t61 ok (minutes ${minutes.value}, night ${night.value}, week ${week.value}; found out: ${ids(found)})`); process.exit(bad ? 1 : 0);
