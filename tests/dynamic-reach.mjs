// Every dynamic the auto pick could reach with its optional meters switched off (read from feelings and ties instead).
// Run: node tests/dynamic-reach.mjs [file of rows to check only those]
import { dynamicRows } from '../engine/bond.js';
import { meterShadow } from '../engine/mood-meters.js';
import { MOODS } from '../data/catalogue.js';
import { TO_METER } from '../engine/relationships.js';
import { MORE_METERS } from '../engine/meters.js';
import fs from 'node:fs';
const names = new Set(); for (const f of process.argv.slice(2)) for (const m of fs.readFileSync(f, 'utf8').matchAll(/^\s*\[\s*(["'`])(.+?)\1\s*,/gm)) names.add(m[2]);
const up = new Set(), down = new Set();
for (const m of MOODS) for (const [k, v] of Object.entries(meterShadow({ [m.id]: 100 }))) (v > 0 ? up : down).add(k);
for (const [, [k, s]] of Object.entries(TO_METER)) (s > 0 ? up : down).add(k);
const def = Object.fromEntries(MORE_METERS.map(m => [m[0], m]));
const rnd = (a, b) => a + Math.random() * (b - a);
const bad = [];
for (const row of dynamicRows()) { const [name, test] = row; if (!test || (names.size && !names.has(name))) continue;
  let ok = false;
  for (let i = 0; i < 60000 && !ok; i++) {
    const d = { f: rnd(-100, 100), r: rnd(-100, 100), t: rnd(-100, 100), p: rnd(-100, 100), l: rnd(-100, 100), sx: Math.random() < 0.5, fall: rnd(0, 20), ds: undefined };
    for (const k of Object.keys(def)) { if (!up.has(k) && !down.has(k)) continue; const lo = def[k][2] ? -100 : 0, st = def[k][3]; d[k] = rnd(down.has(k) ? lo : st, up.has(k) ? 100 : st); }
    try { ok = Boolean(test(d)); } catch {}
  }
  if (!ok) bad.push(name);
}
console.log('checked', names.size || 'all', 'unreachable with meters off:', bad.length); console.log(bad.join(' | '));
