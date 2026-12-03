// Run with: node tests/threads.mjs
// 3.1: strings, clocks, trauma bonds, turning points and Chekhov's shelf, from scripted hidden lines.
import { readStrings, stringLedger, whoOf } from '../engine/strings.js';
import { cleanClocks, computeClocks, readClockTicks, clockForecast, oddsWord } from '../engine/clocks.js';
import { computeCycle, cycleLine, responseOf } from '../engine/cycle.js';
import { echoOf, isFlat, pointsLine, shelfOf, turningPoints } from '../engine/milestones.js';
import { parseWeave } from '../engine/weave.js';

let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; console.log(`✕ ${what}`); } else console.log(`✓ ${what}`); };

// Strings
const s = readStrings('Ellie holds saw him cry; Damien spends her debt');
check(s.length === 2 && s[0].act === 'hold' && s[1].act === 'spend', 'strings: holds and spends read');
check(whoOf('Ellie', 'Damien Vale', 'Ellie Lamb') === 'u' && whoOf('Damien', 'Damien Vale', 'Ellie Lamb') === 'n' && whoOf('', 'Damien', '') === '', 'strings: names map to sides, empty names match nothing');
const led = stringLedger({ steps: [{ pos: 2, who: 'n', act: 'hold', text: 'her debt to him' }, { pos: 5, who: 'n', act: 'spend', text: 'the debt' }], derived: [], own: [], gone: new Set() });
check(led.length === 1 && led[0].spent === 5, 'strings: a loose spend finds the held one');

// Clocks
check(readClockTicks('found out +1; caught +2').length === 2, 'clocks: ticks read');
const base = cleanClocks([{ label: 'Found out', size: 4, mode: 'ask', made: 0 }]);
const list = [1, 2, 3, 4, 5].map(pos => ({ pos, ticks: [{ name: 'found out', step: 1 }], shape: '', words: [], present: [] }));
let [c] = computeClocks(base, list, { pace: 'steady' });
check(c.full && c.landed === null && !c.lands, 'clocks: ask mode fills and waits');
check(clockForecast(c) === 'Full: waiting for you', 'clocks: forecast says it waits for you');
[c] = computeClocks([{ ...base[0], approved: 5 }], [...list, { pos: 6, ticks: [], shape: '', words: [], present: [] }], { pace: 'steady' });
check(c.landed === 6, 'clocks: after the tap it lands on the next reply');
[c] = computeClocks([{ ...base[0], mode: 'auto' }], list, { pace: 'steady' });
check(c.landed !== null, 'clocks: auto lands by itself');
const [slow] = computeClocks(base, list.slice(0, 2), { pace: 'slow' }), [quick] = computeClocks(base, list.slice(0, 2), { pace: 'quick' });
check(slow.filled < quick.filled, 'clocks: follow pace');
const [away] = computeClocks(cleanClocks([{ label: 'Jake finds out', size: 4, made: 0, who: ['Jake'] }]), list.map(x => ({ ...x, ticks: [{ name: 'jake finds out', step: 1 }] })), {});
check(away.filled === 0, 'clocks: wait while their people are away');
check(oddsWord(0.3) === 'about 1 in 3', 'clocks: odds in words');

// Trauma bonds
const harm = { me: { x: 6, t: -4 }, them: { a: -2 } }, warm = { me: { a: 3 }, them: { a: 4, d: 2 } };
const steps = [harm, warm, harm, warm, harm, warm].map((x, pos) => ({ pos, ...x }));
const cyc = computeCycle(steps, { a: 60, g: 10, t: 5 }, { power: 50 });
check(cyc.on && cyc.cycles === 3 && cyc.stage === 'reconcile', `trauma bond: forms after harm and warmth (${cyc.strength})`);
check(cyc.dissonance >= 25, 'trauma bond: dissonance read');
check(!computeCycle([warm, warm, warm].map((x, pos) => ({ pos, ...x })), {}).on, 'trauma bond: steady warmth alone never forms one');
check(responseOf({ defiant: 50 }) === 'fight' && responseOf({}) === 'freeze', 'trauma bond: response from nature');
check(cycleLine(cyc, 'Ellie', 'Damien', { player: true, consequences: 'off' }) === '', 'trauma bond: player side silent when Consequences are off');
check(/words and choices stay the player's/.test(cycleLine(cyc, 'Ellie', 'Damien', { player: true, consequences: 'body' })), 'trauma bond: player side keeps their words theirs');

// Turning points, echoes, shelf
const pts = turningPoints([{ pos: 2, text: 'the first kiss in the stairwell', weight: 3 }, { pos: 9, text: 'he lied about the letter', weight: 1 }, { pos: 9, text: 'the first kiss in the stairwell', weight: 0 }]);
check(pts.length === 2 && pts[0].big > pts[1].big - 8, 'turning points: deduped and weighed');
check(/turning points between them/.test(pointsLine(pts, 12)), 'turning points: one line');
check(echoOf(pts, 'They stand in the stairwell again, and the kiss is close', 20)?.pos === 2, 'echoes: a scene that rhymes finds the old moment');
const shelf = shelfOf([{ pos: 1, act: 'plant', text: 'the gun in the drawer' }, { pos: 2, act: 'plant', text: 'a letter from his brother' }, { pos: 6, act: 'pay', text: 'she opens the drawer and takes the gun' }]);
check(shelf.filter(x => x.paid === null).length === 1, 'shelf: a payoff takes its plant off the shelf');
check(isFlat([1, 0, 2, 1]) && !isFlat([1, 9, 2, 1]), 'shelf: gone flat read');

// The hidden line
const w = parseWeave('Text.\n<!-- weave: strings: Ellie holds saw him cry | clock: found out +1 | planted: the gun in the drawer | paid: the letter -->');
check(w?.strings?.length === 1 && w?.clock?.length === 1 && w?.planted?.length === 1 && w?.paid?.length === 1, 'hidden line: new fields read');

console.log(fails ? `\n${fails} failed` : '\nall passed'); process.exit(fails ? 1 : 0);
