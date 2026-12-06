// 4.2.1 side characters, lighter: profile(ch, castId) gives the same blocks as the leads at less detail, and a side
// character out of the scene but named in the player's newest message gets one background line (ties to the people
// here, what they know about them, what's open, what they hold). Not named: nothing.
import { C, CH, reset, user, bot, rec, st, w, note } from './sim.mjs';
const M = await import('../../app/model.js');
const ch = () => CH.target();
let bad = 0; const check = (ok, what, got) => { if (!ok) { bad++; console.log('WRONG', what, got === undefined ? '' : JSON.stringify(got)); } };
reset(); st();
const cast = CH.getCast(ch()); cast.push({ id: 'ruth1', name: 'Ruth Hale', inScene: true, state: undefined });
user('Ruth watches them from the doorway.'); rec();
bot('Ruth says nothing.' + w('moods calm +5 | web: Ruth wants Damien +3; Ruth scorns Lily +3 | unresolved: Ruth: jealous at Lily / the way he looks at her | knows Ruth suspects Damien is sleeping with Lily (saw) | things: his cufflink: in Ruth\'s handbag')); rec();
CH.getCast(ch())[0].inScene = false;
user('Later. They are alone.'); rec();
bot('He locks the door.' + w('moods calm +5')); rec();
user('Lily kisses him.'); rec();
let n = await note();
check(!/Named but not in this scene/.test(n.note), 'not named: no line');
user('Does Ruth know about us?'); rec();
n = await note();
const line = n.note.match(/Named but not in this scene[^\n]*/)?.[0] ?? '';
check(/Ruth: wants Damien; scorns Lily/.test(line), 'Ruth named: her ties to the people here', line);
check(/suspects Damien is sleeping with Lily/.test(line), 'what she suspects about them', line);
check(/still jealous at Lily/.test(line), 'what is open for her', line);
check(/has his cufflink/.test(line), 'what she holds', line);
const p = M.profile(ch(), 'ruth1');
check(p?.name === 'Ruth Hale' && !p.present && p.ties.length >= 2 && p.unresolved.length === 1 && p.knows.length === 1 && p.holds[0] === 'his cufflink' && p.mentioned > 0, 'side profile', p);
check(M.profile(ch(), 'nobody') === null, 'unknown id');
console.log(bad ? `${bad} wrong` : 'side ok'); process.exit(bad ? 1 : 0);
