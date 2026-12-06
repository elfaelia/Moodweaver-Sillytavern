// Run with: node tests/starts.mjs
// 3.13.15: where two people start, dial anchors, shared secrets and the lorebook chip wording.
import { STARTS, applyStart, setDial, startFromRoles, startFromText, historyLine } from '../engine/starts.js';
import { computeSides, stepLevel } from '../engine/sides.js';
import { cleanBond, computeBond, setMeter } from '../engine/bond.js';
import { setMore } from '../engine/meters.js';
import { lowerStart, secretLines, sharedSecret } from '../engine/secrets.js';
import { stringLedger } from '../engine/strings.js';

let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; console.log(`✕ ${what}`); } else console.log(`✓ ${what}`); };

// Starts
check(STARTS.length >= 12 && STARTS.every(s => s.id && s.label), 'starts: presets listed');
check(startFromRoles(['affair', 'boss'])?.id === 'affair' && startFromRoles(['captor', 'married'])?.id === 'captive' && startFromRoles([]) === null, 'starts: roles pick the strongest');
check(startFromText('Easterman is a surgeon. He has been having an affair with Lamb for two years.', 'Dr Easterman', 'Lamb')?.id === 'affair', 'starts: card sentence naming both');
check(startFromText('Lamb is his mistress, kept in a flat across town.', 'Easterman', 'Lamb')?.id === 'affair', 'starts: card sentence naming one');
check(startFromText('Easterman likes jazz. Lamb likes cats.', 'Easterman', 'Lamb') === null, 'starts: nothing said, nothing found');
check(startFromText('{{user}} and Easterman have known each other for years.', 'Easterman', 'Lamb')?.id === 'know', 'starts: {{user}} reads as the player');

// Applying a start on a fresh chat, then the story moving it
let b = cleanBond({});
applyStart(b, 'affair', [], { setMeter, setMore });
b = cleanBond(b);
let v = computeSides(b, [], 10);
check(v.c.d === 75 && v.u.d === 75 && v.u.x === 0, 'starts: both sides set before the first reply');
const list = [{ pos: 1, key: 'a', s: { sd: { u: { x: 8 }, c: { d: 4 } } } }];
v = computeSides(b, list, 10);
check(v.u.x === 8 && v.c.d === 79, 'starts: the story moves on from the start');
const d = computeBond(b, Infinity, 'E', 'L', null, list.map(x => ({ ...x, s: { ...x.s, thinks: [], sparks: [] } })));
check(d.r >= 60 && d.f >= 25, `starts: old meters follow (f ${d.f}, r ${d.r})`);
check(b.start.id === 'affair' && b.start.by === 'you', 'starts: kept on the bond');

// Mid-chat: the start holds from now, earlier replies don't add on top
let m = cleanBond({});
const early = [{ pos: 1, key: 'a', s: { sd: { u: { x: 10 } } } }, { pos: 3, key: 'b', s: { sd: { u: { x: 10 } } } }];
applyStart(m, 'lovers', early, { setMeter, setMore }); m = cleanBond(m);
check(computeSides(m, early, 10).u.x === 0, 'starts: mid-chat start is where they stand now');
check(computeSides(m, [...early, { pos: 5, key: 'c', s: { sd: { u: { x: 5 } } } }], 10).u.x === 5, 'starts: and later replies still move it');

// Steppers
check(stepLevel('d', 0, 1) > 0 && stepLevel('d', 0, -1) < 0 && stepLevel('x', 0, -1) === 0, 'steppers: a level each way, fear never below none');
setDial(m, 'u', 'x', 63, early); m = cleanBond(m);
check(computeSides(m, early, 10).u.x === 63, 'steppers: a tap sets one side now');
m.sides.pins.c.t = 40; setDial(m, 'c', 't', 75, early); m = cleanBond(m);
check(computeSides(m, early, 10).c.t === 75, 'steppers: a held dial moves with the tap');

// History line
check(/already been having an affair/.test(historyLine({ id: 'affair', pos: -1 }, 'Easterman', 'Lamb', 4)), 'history: sent early');
check(historyLine({ id: 'affair', pos: -1 }, 'Easterman', 'Lamb', 80) === '' && historyLine({ id: 'strangers', pos: -1 }, 'a', 'b', 2) === '', 'history: fades, and none for strangers');

// Shared secrets
check(sharedSecret('Having an affair with Lamb', 'Lamb Ellie') && !sharedSecret('Having an affair with Ruth', 'Lamb'), 'secrets: naming the other one makes it shared');
check(lowerStart('Having an affair with Lamb', ['Easterman', 'Lamb']) === 'having an affair with Lamb' && lowerStart('Lamb drinks', ['Easterman', 'Lamb']) === 'Lamb drinks', 'secrets: lower start, names kept');
const sec = { key: 'k', text: 'Having an affair with Lamb', title: 'Having an affair with Lamb', words: ['having', 'affair', 'lamb'], state: 'known', at: 2, knows: [] };
const lines = secretLines({ mine: [sec], yours: [], n: 'Easterman', u: 'Lamb', scene: 'the affair with Lamb', now: 3, present: [] });
check(lines.length === 1 && /share, both in on it/.test(lines[0]) && !/hook/.test(lines[0]), `secrets: shared one reads as shared (${lines[0]})`);
const own = secretLines({ mine: [{ ...sec, text: 'Stole from the hospital', title: 'Stole from the hospital', words: ['stole', 'hospital'] }], yours: [], n: 'Easterman', u: 'Lamb', scene: 'the hospital stole', now: 3 });
check(/hook Lamb holds/.test(own[0] ?? ''), 'secrets: an ordinary known secret is still a hook');

// String keys stay stable when the wording changes
const [a1] = stringLedger({ derived: [{ holder: 'u', text: 'knows X', from: 'secret' }] }), [a2] = stringLedger({ derived: [{ holder: 'u', text: "E's secret: x", keyText: 'knows X', from: 'secret' }] });
check(a1.key === a2.key, 'strings: new wording keeps the old key');

console.log(fails ? `\n${fails} failed` : '\nAll passed');
process.exit(fails ? 1 : 0);
