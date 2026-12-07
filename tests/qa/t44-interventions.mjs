// 4.4.0: one Moodweaver intervention a reply, waiting items re-checked, and quiet versus stuck.
import { pickIntervention, WAIT } from '../../engine/interventions.js';
import { pacing, paceLine } from '../../engine/pacing.js';
import { reset, user, bot, rec, note } from './sim.mjs';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const O = { kind: 'outside', text: 'a call from his brother' }, W = { kind: 'wild', text: 'the power goes out' }, K = { kind: 'clock', text: 'Found out' };
let r = pickIntervention([W, O], null, 10);
ok(r.send.kind === 'outside' && r.waiting?.kind === 'wild' && r.left.length === 1, 'two at once: one goes, the other waits', r);
let r2 = pickIntervention([], { waiting: r.waiting }, 11, () => true);
ok(r2.send?.kind === 'wild' && r2.send.from === 'waited' && !r2.waiting, 'the waiting one goes next reply when it still fits', r2);
let r3 = pickIntervention([], { waiting: r.waiting }, 11, () => false);
ok(!r3.send && r3.left[0]?.why.includes('no longer fits'), 'a waiting one that no longer fits is dropped, with why', r3);
let r4 = pickIntervention([], { waiting: r.waiting }, 10 + WAIT + 1, () => true);
ok(!r4.send, 'a waiting one expires after a few replies');
let r5 = pickIntervention([O], { waiting: r.waiting }, 11, () => true);
ok(r5.send.kind === 'wild' && r5.waiting?.kind === 'outside', 'what waited goes before a fresh one', r5);
let r6 = pickIntervention([K, O], { waiting: { ...r.waiting } }, 11, () => true);
ok(r6.send.kind === 'clock' && r6.waiting?.kind === 'wild' && r6.waiting.at === 10, 'a landing clock takes the turn; the old waiting one keeps its place in line', r6);
ok(pickIntervention([K, O, W], null, 3).left.length === 2, 'never more than one');
// Pacing: short messages, silence and punctuation never count.
const flat = Array.from({ length: 6 }, (_, i) => ({ kind: 'romantic', value: 30 + (i % 2) }));
const loop = 'Easterman leaned against the counter, fingers drumming the glass, watching Lamb over the rim of his coffee cup while the kettle ticked and cooled behind him.';
ok(!pacing({ own: ['a', 'b', 'c', 'd'], said: 'ok.', tension: flat }).stuck, 'a short message is not boredom');
ok(!pacing({ own: [loop, loop, loop, loop], said: '...', tension: [...flat.slice(0, 4), { kind: 'danger', value: 70 }] }).stuck, 'repeated actions alone, when the scene changed, is not stuck');
const p = pacing({ own: [loop, loop + ' He said nothing.', loop, loop + ' Still.'], said: 'Hm.', tension: flat, names: ['Easterman', 'Lamb'] });
ok(p.stuck && p.repeat && p.same, 'same beat and same actions together read as stuck', p);
ok(pacing({ said: "(OOC: let's time skip to the next morning)" }).asked, 'an explicit ask counts');
ok(/quiet scene can stay quiet/.test(paceLine({})) && /still want things and act/.test(paceLine({})), 'quiet line keeps people active');
ok(/circled/.test(paceLine(p)), 'stuck line says why');
// In the note.
reset(); user('Hi.'); rec(); bot('He nods.'); rec(); user('Ok.'); rec();
const a = (await note()).note, b = (await note()).note;
ok(/quiet scene can stay quiet/.test(a) && !/Keep the scene moving/.test(a), 'note carries the softer pace line');
ok(a === b, 'building the same reply twice gives the same note');
process.exit(bad ? 1 : 0);
