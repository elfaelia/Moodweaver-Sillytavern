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
let miss = null; for (let s = 0; s < 400 && !miss; s++) { const r = K.checkLines([{ name: 'Lamb', all: [], lit: [{ id: 'dexterity', prompt: 'dexterity', level: -3 }] }], s).rolls[0]; if (['botch', 'bad', 'fail'].includes(r.tier)) miss = r; }
ok(miss && /what they lack and their body as it is/.test(miss.text) && /sized to what they were doing/.test(miss.text), 'a miss says it comes from what they lack, sized to the task', miss?.text);
ok(D.resultOf(1, 4) === 'poor' && D.resultOf(3, 6) === 'mixed' && D.resultOf(1, -2) === 'disaster', 'spare dice: plus skill floor is mixed, poor on a 1');
let poorFall = 0; for (let i = 0; i < 300; i++) if (D.rollFallout(`k${i}`, { result: 'poor', who: 'Lamb', what: 'x' })) poorFall++;
ok(poorFall === 0, 'a poor result leaves no fallout');
const sizes = new Set(); for (let i = 0; i < 300; i++) sizes.add(D.rollFallout(`k${i}`, { result: 'disaster', who: 'Lamb', what: 'x' })?.size);
ok(sizes.has('small') && sizes.has('real') && sizes.has('serious'), 'a disaster can still come to small, real or serious', [...sizes]);
ok(/no bigger than what was tried/.test(D.falloutLine([{ who: 'Lamb', what: 'x', result: 'disaster', size: 'real' }])), 'fallout line keeps it in proportion');
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
