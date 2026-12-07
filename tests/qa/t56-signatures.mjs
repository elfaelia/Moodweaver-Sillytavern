// 4.9.0: signatures. The same meters read differently by what is known about the pair: held or free, kept hidden,
// what keeps happening, where the feelings came from. Ruled out only when known absent, never when unknown.
import { C, reset, user, bot, rec, note, ch, w } from './sim.mjs';
const B = await import('../../engine/bond.js'), Sg = await import('../../engine/signatures.js'), M = await import('../../app/model.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const base = { held: null, heldWho: '', hidden: null, married: false, work: false, clinic: false, harm: 0, care: 0, need: 0, secrets: 0, desire: 0, pats: new Set(), power: '', sway: '', crossed: false, n: 20 };
const sig = o => ({ ...base, ...o });
// Gates: absent vs not known yet.
ok(!Sg.sigScore('Glass box', 'captor', sig({ held: false })).ok, 'captivity ruled out when the story says nobody is held');
ok(Sg.sigScore('Glass box', 'captor', sig({ held: null })).ok && Sg.sigScore('Glass box', 'captor', sig({ held: null })).lean < 0, 'not known yet: still possible, leans a little against');
ok(Sg.sigScore('Glass box', 'captor', sig({ held: true })).lean > 0.5, 'held: leans in');
// Leans from patterns and power.
ok(Sg.sigScore('Trauma bond', 'toxic', sig({ pats: new Set(['mend']), harm: 4 })).lean > 0.8, 'trauma bond fits hurt-then-mending with harm behind it');
ok(Sg.sigScore('Trauma bond', 'toxic', sig({ care: 8 })).lean < 0, 'no harm, lots of care: leans away (not ruled out)');
const crossed = Sg.sigScore('Earn my approval', 'power', sig({ crossed: true, power: 'c', sway: 'u' }));
ok(crossed.lean > 0.5 && crossed.signs.includes('the one in charge needs the other'), 'the one in charge who needs: fits approval dynamics', crossed);
ok(Sg.sigScore('Comfortable silence', 'romance', sig({})).ok, 'a dynamic with no special signs is untouched');
// Same meters, different pairs: rankDynamics.
const d = { f: 30, r: 60, t: 20, p: 60, l: 50, sx: true };
const top = s => B.rankDynamics(d, [], { sig: s, groups: {}, words: new Set() }).slice(0, 40).map(x => x.row);
const capt = rows => rows.filter(r => r[3] === 'captor').length;
const free = top(sig({ held: false, hidden: true, married: true })), held = top(sig({ held: true }));
ok(capt(free) === 0, 'an affair with nobody held: no captivity dynamics in the running', free.slice(0, 5).map(r => r[0]));
ok(capt(held) > 0 && B.rankDynamics(d, [], { sig: sig({ held: true }), groups: {}, words: new Set() })[0].row[3] === 'captor' || capt(held) >= 3, 'held: captivity dynamics rise', held.slice(0, 5).map(r => r[0]));
ok(free.findIndex(r => /affair|hidden|can.t be seen|under their noses/i.test(r[0])) < held.findIndex(r => /affair|hidden|can.t be seen|under their noses/i.test(r[0])) || held.findIndex(r => /affair|hidden|can.t be seen|under their noses/i.test(r[0])) === -1, 'kept hidden lifts the secret-lover kind');
// Your own pick is never ruled out.
ok(B.rankDynamics(d, ['Stockholm drift'], { sig: sig({ held: false }), groups: {}, words: new Set() }).some(x => x.row[0] === 'Stockholm drift') && !B.rankDynamics(d, [], { sig: sig({ held: false }), groups: {}, words: new Set() }).some(x => x.row[0] === 'Stockholm drift'), 'your own pick stays, whatever the signature');
// pairSignals from what the story said.
const ps = Sg.pairSignals({ steps: [], stays: { u: [{ who: 'Lily', why: 'the research and his approval', choice: 'chose', can: 'thinks_cant', free: false }] } });
ok(ps.held === false, 'chose it and only believes she can\u2019t leave: not held', ps.held);
ok(Sg.pairSignals({ facts: { u: { captive: 80 } } }).held === true && Sg.pairSignals({}).held === null, 'captive fact: held; nothing said: unknown');
// In the chat: patterns carry signs and readings.
reset(); const L = C.name1, D = C.name2;
user('Hi.'); rec(); bot('He nods.' + w(`moods calm +1 | stays: ${L}: the research and his approval / chose it / could leave`)); rec();
const pl = M.patterns(ch());
ok(Array.isArray(pl) && pl.every(p => 'reading' in p && Array.isArray(p.signs)), 'patterns list has signs and reading', pl.slice(0, 2));
console.log(bad ? `${bad} wrong` : 'signatures ok'); process.exit(bad ? 1 : 0);
