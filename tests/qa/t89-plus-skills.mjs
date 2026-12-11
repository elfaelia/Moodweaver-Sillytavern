// 5.1.26 (her rule): a plus skill leans good. A +3 Dexterity that rolls a 1 slips clearly but is never a disaster, any
// other miss only comes out a little wrong, even on the hardest dice; minus and untrained skills keep the full range.
// A poor result leaves no fallout, and failure lines are sized to what was being tried.
import './sim.mjs';
const K = await import('../../engine/checks.js'), D = await import('../../engine/v5/dice.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got ?? ''); } else console.log('ok  ', m); };
const tiers = (level, opts) => { const seen = new Set(); for (let s = 0; s < 4000; s++) { const r = K.checkLines([{ name: 'Lamb', all: [], lit: [{ id: 'dexterity', prompt: 'dexterity', level }] }], s, opts).rolls[0]; if (r) seen.add(r.tier); } return seen; };
const plus = tiers(3, { worse: 2, swing: 2 }), plus1 = tiers(1, { worse: 2 }), minus = tiers(-3, {}), zero = tiers(0, { worse: 0 });
ok(!plus.has('botch') && plus.has('bad') && plus.has('fail'), '+3 on Brutal: slips (bad on a 1, fail otherwise), never a disaster', [...plus]);
ok(!plus1.has('botch'), '+1 never a disaster either', [...plus1]);
ok(minus.has('botch') && minus.has('bad'), '-3 keeps disasters and clear misses', [...minus]);
ok(zero.has('botch'), 'untrained keeps the 1 as a disaster', [...zero]);
const line = K.checkLines([{ name: 'Lamb', all: [], lit: [{ id: 'dexterity', prompt: 'dexterity', level: -3 }] }], 1).rolls[0];
ok(!/people will remember/.test(line.text), 'no "people will remember"');
const SK = await import('../../engine/skills.js');
ok(/what someone lacks and their body as it is/.test(SK.SKILL_RULE) && /sized to what they were doing/.test(SK.SKILL_RULE) && /leaves open: what it already shows happening stands/.test(SK.SKILL_RULE), 'the guide says a miss comes from what they lack, sized to the task, and her message stands');
// A plus skill pushed below 0 by feelings (tipsy, clumsy) keeps its floor.
const low = new Set(); for (let s = 0; s < 4000; s++) { const r = K.checkLines([{ name: 'Lamb', all: [], lit: [{ id: 'dancing', prompt: 'dancing', level: -1, base: 2 }] }], s).rolls[0]; if (r) low.add(r.tier); }
ok(!low.has('botch'), 'a +2 skill pushed to -1 by state still never a disaster', [...low]);
// Figures of speech and feelings don't set off ability checks.
const ab = scene => K.abilityLines([{ name: 'Lamb', scene, moods: { clumsy: 80, shy: 80, ditsy: 80 }, lit: [], all: [] }], 7).rolls.map(r => r.skill.split(' ')[0]);
ok(!ab('Her breath catches and she drops her gaze, then lifts her chin.').length, 'breath catches, drops her gaze, lifts her chin: no roll', ab('Her breath catches and she drops her gaze, then lifts her chin.'));
ok(!ab('She blushes, flustered and awkward, and thinks of the country she grew up in.').length, 'blushing, flustered, country: no roll');
ok(ab('She tries to catch the glass before it falls.').includes('physical'), 'catching a glass still rolls');
ok(ab('She counts the money twice.').includes('mental'), 'counting money still rolls');
ok(D.resultOf(1, 4) === 'poor' && D.resultOf(3, 6) === 'mixed' && D.resultOf(1, -2) === 'disaster', 'spare dice: plus skill floor is mixed, poor on a 1');
let poorFall = 0; for (let i = 0; i < 300; i++) if (D.rollFallout(`k${i}`, { result: 'poor', who: 'Lamb', what: 'x' })) poorFall++;
ok(poorFall === 0, 'a poor result leaves no fallout');
const sizes = new Set(); for (let i = 0; i < 300; i++) sizes.add(D.rollFallout(`k${i}`, { result: 'disaster', who: 'Lamb', what: 'x' })?.size);
ok(sizes.has('small') && sizes.has('real') && sizes.has('serious'), 'a disaster can still come to small, real or serious', [...sizes]);
ok(/no bigger than what was tried/.test(D.falloutLine([{ who: 'Lamb', what: 'x', result: 'disaster', size: 'real' }])), 'fallout line keeps it in proportion');
const SL = await import('../../engine/skill-links.js');
const him = { name: 'Easterman', all: [{ id: 'seduction', level: 7 }], lit: [{ id: 'seduction', level: 7 }], moods: {} }, her = { name: 'Lamb', all: [], lit: [], moods: { gullible: 70 } };
ok(!/works on Lamb/.test(JSON.stringify(SL.skillLinkLines([him, her], 1, 2, [], { v5: true, player: 'Lamb' }))), 'on 5 no standing line decides that his seduction works on her');
ok(/works on Lamb/.test(JSON.stringify(SL.skillLinkLines([him, her], 1, 2, []))), 'classic keeps it');
// Rust takes back only what practice gave: a skill set by hand never slips below that level.
const st = { skills: { fashion_sense: 6, drawing: 3 }, skillPace: 'quick', skillFloor: { drawing: 2 } };
for (let i = 0; i < 400; i++) SK.growSkills(st, 'They sit by the fire.');
ok(st.skills.fashion_sense === 6, 'a hand-set +6 stays 6 after 400 replies without use', st.skills);
ok(st.skills.drawing === 2, 'a skill grown above its hand-set level rusts back to it, no further', st.skills);
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
