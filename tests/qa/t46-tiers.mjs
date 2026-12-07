// 4.4.0: hidden-line tiers. Every now-and-then field is defined once in the cached guide; the fresh note names the
// likely ones; a field the note didn't ask for is still recorded; "other:" feeds the structured records.
import { C, CH, reset, user, bot, rec, note, w } from './sim.mjs';
const M = await import('../../app/model.js'), SL = await import('../../app/storylog.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset(); user('Hello.'); rec(); bot('He nods.' + w('moods calm +5')); rec(); user('We sit.'); rec();
const a = await note();
ok(/Fields for when a reply does these things/.test(a.guide) && /things: only when something/.test(a.guide), 'now-and-then fields live in the cached guide');
ok(!/things: only when something/.test(a.note), 'their definitions are not repeated in the fresh note');
ok(/other: anything else this reply changed for good/.test(a.guide), 'the catch-all is in the guide');
// Unrequested: things reported on a reply where it wasn't likely.
bot('She slides the ring into her pocket.' + w(`moods calm +5 | things ring: in ${C.name1}’s pocket`)); rec(); user('Later.'); rec();
ok(M.things(CH.target()).some(t => t.name === 'ring'), 'a field the note did not ask for is still recorded');
// The catch-all routes.
bot('He lies about the call.' + w(`moods calm +5 | other: ${C.name1}: suspects he lied about the call; the gun: under the floorboards; ${C.name2}: promised to leave by Friday`)); rec(); user('Ok.'); rec();
ok(M.beliefs(CH.target()).some(b => /lied about the call/.test(b.claim)), 'other: someone suspects -> who knows what');
ok(M.things(CH.target()).some(t => t.name === 'gun' && /floorboards/.test(t.where)), 'other: an object and a place -> things');
const log = SL.storyLog(CH.target()); const ev = log.flatMap(r => r.events).filter(e => e.k === 'other');
ok(ev.some(e => /promised to leave by Friday/.test(e.text)), 'other: anything else -> a story event of its own', ev);
// Guide stays byte-identical across replies.
const g1 = (await note()).guide; bot('He waits.' + w('moods calm +5')); rec(); user('Hm.'); rec(); const g2 = (await note()).guide;
ok(g1 === g2, 'guide unchanged reply to reply');
process.exit(bad ? 1 : 0);
