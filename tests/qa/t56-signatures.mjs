// 4.9.0 signatures, 4.9.1 rebuilt: read from each dynamic's description (with direction), evidence per event and
// per person, gates only when what a dynamic rests on is known ABSENT for the person it is about.
import { C, reset, user, bot, rec, note, ch, w } from './sim.mjs';
const B = await import('../../engine/bond.js'), Sg = await import('../../engine/signatures.js'), M = await import('../../app/model.js');
const { DYNAMICS } = await import('../../data/catalogue/dynamics.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const row = n => DYNAMICS.find(r => r[0] === n);
const base = () => ({ o: { c: {}, u: {} }, oa: { c: {}, u: {} }, ox: { c: {}, u: {} }, held: { c: null, u: null }, hidden: null, married: false, work: false, clinic: false, pats: [], need: { c: 0, u: 0 }, n: 20 });
const sig = (f = x => x) => { const s = base(); f(s); return s; };
const score = (n, s, d) => Sg.sigScore(row(n), s, d);

// Reading descriptions, not name words.
for (const n of ['Kept promise', 'Kept out of it', "Kept at arm's length", 'Second home', 'The locked file', 'Keeping them guessing', 'Belonging to each other'])
    ok(!Sg.signatureNeeds(row(n)).held, `"${n}" is not about captivity`, Sg.signatureNeeds(row(n)));
ok(Sg.signatureNeeds(row('Stockholm drift')).held === 'u' && Sg.signatureNeeds(row('Stockholm drift')).bondFromHeld === 'u', 'Stockholm drift: the player is held and the attachment is theirs');
ok(Sg.signatureNeeds(row("Captive’s hold")).held === 'c', "Captive's hold: direction kept (the character is the one held)");
ok(Sg.signatureNeeds(row('Earn my approval')).seeker === 'u', 'Earn my approval: the player seeks it, the character withholds it');

// Gates: absent vs not known yet, per person.
ok(!score('Comfortable cage', sig(s => { s.held.u = false; })).ok, 'captivity ruled out when the story says the held one is free');
ok(score('Comfortable cage', sig(s => { s.held.c = false; })).ok, 'the OTHER person being free says nothing about the one this is about');
const unk = score('Comfortable cage', sig());
ok(unk.ok && unk.lean < 0, 'not known yet: still possible, leans a little against', unk);
ok(score('Stockholm drift', sig(s => { s.held.u = true; s.oa.u.care = 2; })).lean > 0.5, 'held, and attachment from care: leans in');
ok(score('Kept out of it', sig(s => { s.held.u = false; s.held.c = false; })).ok, '"Kept out of it" is never gated by freedom');

// Stockholm drift needs attachment grown from the captivity, not just someone held.
const sdHeld = score('Stockholm drift', sig(s => { s.held.u = true; }));
const sdFrom = score('Stockholm drift', sig(s => { s.held.u = true; s.oa.u.captivity = 1; s.oa.u.dependence = 0.5; s.o.u.approval = 1; }));
const sdDesire = score('Stockholm drift', sig(s => { s.held.u = true; s.oa.u.desire = 3; }));
ok(sdFrom.lean > sdHeld.lean && sdFrom.signs.includes('attachment grown out of it'), 'attachment from captivity/dependence lifts Stockholm drift', [sdHeld, sdFrom]);
ok(sdDesire.lean < sdFrom.lean && !sdDesire.signs.includes('attachment grown out of it'), 'held plus plain desire is not the Stockholm turn', sdDesire);

// Approval direction, with the same power the page shows (p = control, l = pull).
const charPower = { p: 70, l: 20 };
const right = score('Earn my approval', sig(s => { s.o.u.approval = 2; }), charPower);
const wrong = score('Earn my approval', sig(s => { s.o.c.approval = 2; }), charPower);
ok(right.lean > 0.4 && right.signs.some(x => /approval/.test(x)), 'player wanting the character’s approval fits', right);
ok(wrong.lean < 0, 'the character craving the player’s approval runs the other way', wrong);

// Hurt then mending needs harm behind it.
const mend = [{ id: 'mend:p', who: '', state: 'active' }];
ok(score('Trauma bond', sig(s => { s.pats = mend; s.o.u.harm = 2; })).lean > 0.8, 'trauma bond fits hurt-then-mending with harm behind it');
ok(score('Trauma bond', sig(s => { s.o.u.care = 6; s.o.c.care = 3; })).lean < 0, 'no harm, lots of care: leans away (not ruled out)');
ok(score('Comfortable silence', sig()).ok && score('Comfortable silence', sig()).lean === 0, 'a dynamic with no special signs is untouched');

// Same meters, different pairs: rankDynamics.
const d = { f: 30, r: 60, t: 20, p: 60, l: 50, sx: true };
const top = s => B.rankDynamics(d, [], { sig: s, groups: {}, words: new Set() }).slice(0, 40).map(x => x.row);
const capt = rows => rows.filter(r => r[3] === 'captor').length;
const free = top(sig(s => { s.held = { c: false, u: false }; s.hidden = true; s.married = true; }));
const held = top(sig(s => { s.held.u = true; s.oa.u.captivity = 2; }));
ok(capt(free) === 0, 'an affair with nobody held: no captivity dynamics in the running', free.slice(0, 5).map(r => r[0]));
ok(capt(held) >= 1, 'held: captivity dynamics rise', held.slice(0, 8).map(r => r[0]));
ok(B.rankDynamics(d, ['Stockholm drift'], { sig: sig(s => { s.held.u = false; }), groups: {}, words: new Set() }).some(x => x.row[0] === 'Stockholm drift'), 'your own pick stays, whatever the signature');

// pairSignals: per event, per person, release.
const ev = (i, who, why, dd, wt = 1) => ({ i, who, why, d: dd, w: wt });
const once = Sg.pairSignals({ events: [ev(3, 'u', { a: 'locked in the cellar', x: 'locked in the cellar', t: 'locked in the cellar' }, { a: 2, x: 3, t: -2 })] });
ok((once.o.u.captivity ?? 0) === 1 && once.held.u === null, 'one event on three dials counts once, not as established captivity', once);
const twice = Sg.pairSignals({ events: [ev(3, 'u', { x: 'locked in the cellar' }, { x: 3 }), ev(9, 'u', { x: 'still locked in, no way out' }, { x: 2 })] });
ok(twice.held.u === true && twice.held.c === null, 'two separate captivity events: held, and only that person', twice.held);
const ps = Sg.pairSignals({ stays: { u: [{ who: 'L', why: 'the research and his approval', choice: 'chose', can: 'thinks_cant' }] } });
ok(ps.held.u !== true, 'chose it and only believes she can’t leave: not shown as held', ps.held);
const rel = Sg.pairSignals({ events: [ev(3, 'u', { x: 'locked in the cellar' }, { x: 3 }), ev(9, 'u', { x: 'locked in again' }, { x: 2 })], stays: { u: [{ who: 'L', why: 'the lock', can: 'cant' }, { who: 'L', free: true }] } });
ok(rel.held.u === false, 'a release after captivity changes the current state', rel.held);
const facts = Sg.pairSignals({ facts: { u: { captive: 80 } } });
ok(facts.held.u === true && Sg.pairSignals({}).held.u === null, 'captive fact: held; nothing said: unknown');
const dir = Sg.pairSignals({ events: [ev(4, 'u', { a: 'he finally praised her work' }, { a: 3 }), ev(5, 'c', { x: 'she threatened to leave' }, { x: 2 })] });
ok((dir.oa.u.approval ?? 0) > 0 && !(dir.oa.c.approval) && (dir.ox.c.threat ?? 0) > 0 && !(dir.ox.u.threat), 'origins kept per person and per feeling', dir);

// In the chat: patterns carry signs and readings.
reset(); const L = C.name1;
user('Hi.'); rec(); bot('He nods.' + w(`moods calm +1 | stays: ${L}: the research and his approval / chose it / could leave`)); rec();
const pl = M.patterns(ch());
ok(Array.isArray(pl) && pl.every(p => 'reading' in p && Array.isArray(p.signs)), 'patterns list has signs and reading', pl.slice(0, 2));
console.log(bad ? `${bad} wrong` : 'signatures ok'); process.exit(bad ? 1 : 0);
