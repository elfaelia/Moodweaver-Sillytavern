// Run with: node tests/shapes.mjs
// 3.0: every card sits under a real shape, every shape has two wants and moves, moves rotate reply to reply,
// a scene gets a second card from another group, and the shape line reads as plain prose for both holders.
import { cleanBond, computeBond, dynamicLean, dynamicRows } from '../engine/bond.js';
import { SHAPES, SHAPE_BY_ID, shapeOfRow, shapeLine } from '../data/catalogue/shapes.js';
import { computeSides, readSides, sideStep } from '../engine/sides.js';

let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; console.log(`✕ ${what}`); } else console.log(`✓ ${what}`); };
const rows = dynamicRows(), names = rows.map(r => r[0]);
check(new Set(names).size === names.length, `no two cards share a name (${names.length})`);
const lost = rows.filter(r => !SHAPE_BY_ID[shapeOfRow(r)]).map(r => r[0]);
check(!lost.length, `every card sits under a shape${lost.length ? `: ${lost.join(', ')}` : ''}`);
const used = new Set(rows.map(shapeOfRow)), empty = SHAPES.filter(s => !used.has(s.id)).map(s => s.id);
check(!empty.length, `every shape has cards${empty.length ? `: missing ${empty.join(', ')}` : ''}`);
check(SHAPES.every(s => s.wants.length === 2 && s.moves.length >= 5), 'every shape has two wants and at least five moves');
const lines = Array.from({ length: 6 }, (_, i) => shapeLine('cat_mouse', 'Damien', 'Ellie', 'n', i).split(': ').pop());
check(lines.every((x, i) => !i || x !== lines[i - 1]), 'the move changes from one reply to the next');
for (const s of SHAPES) for (const who of ['n', 'u']) {
    const l = shapeLine(s.id, 'Damien', 'Ellie', who, 1);
    if (/undefined|\$\{|self\b|  /.test(l)) check(false, `${s.id} reads cleanly: ${l}`);
}
console.log(shapeLine('captor', 'Damien', 'Ellie', 'u', 2));
// A second card from another group shows up once the meters have somewhere to go.
const ON = ['ob', 'po', 'je', 'pr', 'rs', 'vo', 'ca', 'de', 'gu', 'lu', 'pl', 'ex', 'hi'];
const bond = cleanBond({ on: true, extra: true, pace: 'steady', more: { on: ON } });
const list = Array.from({ length: 40 }, (_, i) => ({ pos: i, key: `k${i}`, s: { f: 2, r: 4, t: 1, p: 2, l: 1, m: { ob: 3, po: 2, ca: 2, lu: 2, pl: 1 }, thinks: [], sparks: [] } }));
const lean = dynamicLean([{ heated: 65, possessive: 60 }], {}, '', '');
const b = computeBond(bond, 41, 'Damien', 'Ellie', { f: 0, r: 0, t: 0, p: 0, l: 0, lean }, list);
check(Boolean(b.dynamic.shape), `the dynamic carries its shape (${b.dynamic.name} under ${b.dynamic.shape}, ${b.dynamic.dark ? 'dark' : 'light'})`);
check(!b.second || b.second.group !== b.dynamic.group, `the second card is from another group (${b.second?.name ?? 'none'})`);
// Sides: a hidden line moves both, and the player's side holds still on I steer.
const sd = sideStep(readSides('Damien desire +3, fear -1; Ellie regard -2, fear +2'), 'Damien Vale', 'Ellie');
check(sd.c?.d === 3 && sd.u?.x === 2, 'the sides field reads both people');
const two = computeSides({ sides: { user: 'steer' } }, [{ s: { sd } }]);
check(two.c.d === 3 && two.u.x === 0, 'I steer keeps the player side where it is');
if (fails) { console.log(`${fails} failed`); process.exit(1); } else console.log('All passed.');
