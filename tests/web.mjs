// Run with: node tests/web.mjs
// 3.2: the web finds its shapes, keeps strangers apart, sends only with a third person, and offscreen lives move
// feelings and clocks without bringing anyone in.
import { awayLine, buildWeb, edgeWords, focusOn, isDormant, offscreenAt, readWeb, webLines, webShapes } from '../engine/web.js';

let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; console.log(`✕ ${what}`); } else console.log(`✓ ${what}`); };
const P = ['Damien', 'Ellie', 'Jake', 'Mara', 'Hale'].map((n, i) => ({ key: n.toLowerCase(), name: n, kind: i === 0 ? 'n' : i === 1 ? 'u' : 'cast', inScene: i < 3 }));
const L = (a, b, marks, size = 1) => ({ a, b, marks, size });

check(readWeb('Jake wants Ellie +3; Mara suspects Damien; Jake is married to Ellie; nonsense here').length === 3, 'hidden line: three steps read, nonsense skipped');
const strangers = buildWeb(P, []);
check(webShapes(strangers).length === 0 && focusOn(strangers, 'damien').length === 1, 'no lines between strangers');

const web = buildWeb(P, [L('Jake', 'Ellie', { bound: 1 }), L('Jake', 'Ellie', { w: 60 }), L('Damien', 'Ellie', { w: 70 }), L('Ellie', 'Damien', { w: 40 }), L('Ellie', 'Damien', { involved: 1 }),
    L('Mara', 'Damien', { suspects: 1 }), L('Jake', 'Damien', { g: -40 }), L('Hale', 'Damien', { w: 50 })]);
const kinds = new Set(webShapes(web).map(s => s.kind));
for (const k of ['affair', 'rivals', 'watcher']) check(kinds.has(k), `finds ${k}`);
check(webShapes(buildWeb(P, [L('Jake', 'Ellie', { w: 50 }), L('Damien', 'Ellie', { w: 50 })])).some(s => s.kind === 'triangle'), 'finds triangle');
check(webShapes(buildWeb(P, [L('Mara', 'Jake', { w: 50 }), L('Jake', 'Ellie', { w: 50 })])).some(s => s.kind === 'chain'), 'finds chain');
const affair = webShapes(web).find(s => s.kind === 'affair');
check(/Mara suspects/.test(affair.text) && affair.clock[0] === 'Found out', 'affair: who suspects, and its clock');
check(!webShapes(web, { affair: true }).some(s => s.kind === 'affair'), 'a shape can be switched off');
check(edgeWords(web.edges.get('jake>ellie')).includes('together'), 'panel words for a tie');

const two = new Set(['damien', 'ellie']), three = new Set(['damien', 'ellie', 'jake']);
check(webLines(webShapes(web), two, new Set()).length === 0, 'nothing sent with only the two of them');
const lines = webLines(webShapes(web), three, new Set());
check(lines.length === 2 && lines.every(l => l.length < 260), `two short lines with a third person (${lines.map(l => l.length).join(', ')})`);

const prot = buildWeb(P, [L('Jake', 'Ellie', { protects: 1 }), L('Damien', 'Ellie', { harms: 1 })]);
check(webShapes(prot).some(s => s.kind === 'protector'), 'protector and threat');
const drama = buildWeb(P, [L('Jake', 'Ellie', { protects: 1 }), L('Damien', 'Ellie', { harms: 1 }), L('Ellie', 'Jake', { g: -30 })]);
check(webShapes(drama).some(s => s.kind === 'drama'), 'drama triangle when the rescued one resents it');
const sq = buildWeb(P, [L('Jake', 'Mara', { bound: 1 }), L('Damien', 'Ellie', { bound: 1 }), L('Jake', 'Ellie', { w: 40 })]);
check(webShapes(sq).some(s => s.kind === 'square'), 'two couples crossing');

check(isDormant({ kind: 'cast', inScene: false, seen: 2 }, 50, 30) && !isDormant({ kind: 'n', seen: 0 }, 99, 30), 'quiet after a while, never the main two');
const awayItems = offscreenAt(web, webShapes(web), two, { mode: 'lively', hours: 30, seed: 7 }), again = offscreenAt(web, webShapes(web), two, { mode: 'lively', hours: 30, seed: 7 });
check(awayItems.length === 2 && JSON.stringify(awayItems) === JSON.stringify(again), 'offscreen: lively gives two, the same each time');
check(awayItems.every(i => i.links.every(l => !two.has(l.a))), 'offscreen: only people out of the scene move');
check(offscreenAt(web, webShapes(web), two, { mode: 'subtle', hours: 4, seed: 7 }).length === 0, 'offscreen: subtle waits for a real skip');
check(/they stay where they are/.test(awayLine(awayItems)), 'offscreen: the line keeps them where they are');

console.log(fails ? `\n${fails} failed` : '\nall passed'); process.exit(fails ? 1 : 0);
