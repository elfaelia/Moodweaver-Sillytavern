// 5.1.55: skills for working on another person light only when the scene calls for them (or after true defiance);
// skills lit only by context are "to hand", not "called on".
import { litSkills, skillLines, skillsOf } from '../../engine/skills.js';
import { checkLines, checkLevels } from '../../engine/checks.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const st = { skills: { conditioning: 6, psychology: 6, manipulation: 4 } };
const ctx = new Set(['dyn:clinic', 'power', 'dyn:mind', 'dyn:captor']);
const ids = (t, used = '', c = ctx) => litSkills(st, t, used, 5, c).map(x => x.id);
ok(!ids('She lies on her bed in the yellow dress.').includes('conditioning'), 'conditioning stays out of a soft scene, whatever the dynamic');
ok(!ids('She lies on her bed.', 'conditioning, manipulation').some(x => x === 'conditioning' || x === 'manipulation'), 'last reply using it does not light it again');
ok(ids('He means to condition her until she obeys.').includes('conditioning'), 'the scene calling for it lights it');
ok(ids('She lies on her bed.', '', new Set([...ctx, 'defied'])).includes('conditioning'), 'true defiance lets it come back');
ok(ids('She lies on her bed.').includes('psychology'), 'an ordinary skill still lights from context');
ok(!ids('Lamb giggles and asks him again if he liked the tie, Daddy. "Good girl," he says. She waits for his response.').includes('conditioning'), 'everyday words no longer wake conditioning');
const lit = litSkills(st, 'She lies on her bed.', '', 5, ctx);
const lines = skillLines([{ name: 'Easterman', all: [], lit, moods: {}, core: [] }], 'Lamb', 1, 'Easterman', false).Easterman ?? [];
ok(lines.some(l => /^Skills to hand, if the moment ever calls for them: psychology/.test(l)) && !lines.some(l => /^Skills the scene calls on/.test(l)), 'context-only skills are to hand, not called on', lines);
// 5.1.55: a standing secretive/guarded mood alone no longer rolls "If he deceives her (manipulation...)" every reply on 5.
const he = { name: 'Easterman', all: skillsOf({ skills: { conditioning: 9, manipulation: 6, lying: 3 } }), lit: [], moods: { secretive: 60, guarded: 50 } };
const she = { name: 'Lamb', all: skillsOf({ skills: { reading_people: 3 } }), lit: [], moods: {} };
const roll = w => checkLines(checkLevels([he, she]), 7919, { player: 'Lamb', char: 'Easterman', v5: true, moodWake: w }).by.Easterman ?? [];
ok(!roll(false).length, 'no deceive roll from a standing mood when the moment is not about lying', roll(false));
ok(roll(true).some(l => /\(lying against/.test(l)) && !roll(true).some(l => /manipulation/.test(l)), 'when it is, the roll uses a plain skill, not manipulation', roll(true));
if (bad) { console.log(`${bad} failed`); process.exit(1); } else console.log('all ok');
