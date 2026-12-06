// 4.3.0: six kinds of tension, read per reply and over the last three (never one number); they gate the optional
// seeds: nothing new from outside after a run of danger or while Hold normal life is on, and a quiet stretch counts
// only when every kind stayed low.
import { CH, reset, user, bot, rec, st, w, note } from './sim.mjs';
const M = await import('../../app/model.js');
const ch = () => CH.target();
let bad = 0; const check = (ok, what, got) => { if (!ok) { bad++; console.log('WRONG', what, got === undefined ? '' : JSON.stringify(got)); } };
reset(); st();
for (let i = 0; i < 4; i++) { user('Quiet ' + i); bot('They read.' + w('moods calm +2')); rec(); }
let g = M.seedGate(ch());
check(g.open && g.flat >= 4 && !g.dangerRun, 'a flat stretch is quiet and open', g);
user('He hears glass break downstairs.'); bot('Someone is in the house.' + w('moods terrified +30 | crimes: break-in, someone breaks in / someone / loose / Lily: knows | stress +15')); rec();
user('Hide!'); bot('Footsteps on the stairs.' + w('moods terrified +20 | evidence: left a crowbar / the stairs | stress +12')); rec();
g = M.seedGate(ch());
check(g.dangerRun && !g.open && g.flat === 0, 'after a run of danger nothing new comes in', g);
const k = M.tensionKinds(ch());
check(k.length === 6 && k[0].kind === 'danger' && k[0].level >= 3 && k[0].rising, 'danger leads and is rising', k.slice(0, 2));
check(M.tension(ch()).at(-1).kinds && Object.keys(M.tension(ch()).at(-1).kinds).length === 6, 'each reply has all six');
// Hold normal life
reset(); st(); user('x'); bot('y' + w('moods calm +2')); rec();
await M.setHoldNormal(ch(), true);
let n = await note();
check(M.seedGate(ch()).hold && !M.seedGate(ch()).open, 'hold closes the gate');
check(/ordinary life for now/.test(n.note) && !/ordinary life for now/.test(n.guide), 'hold line in the note, not the guide');
await M.setHoldNormal(ch(), false); n = await note();
check(!/ordinary life for now/.test(n.note) && M.seedGate(ch()).open, 'lifted');
console.log(bad ? `${bad} wrong` : 'tension ok'); process.exit(bad ? 1 : 0);
