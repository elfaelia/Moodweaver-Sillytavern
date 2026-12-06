// 4.1 data layer: every field reads without changing state, actions change it.
import { C, R, CH, reset, user, bot, swipe, rec, st, meta, w, note } from './sim.mjs';
const M = await import('../../app/model.js');
reset(); st();
const lines = ['moods tender +12 | sides Damien attach +6 | remember: he brought her coffee', 'moods angry +25 | sides Damien trust -8; Lily fear +6 | remember: he hit the wall', 'moods guilty +15', 'moods possessive +20 | sides Damien desire +8', 'moods tender +8, angry +6 at his boss'];
for (let i = 0; i < 14; i++) { user('m' + i); bot('Reply ' + i + '.' + w(lines[i % lines.length])); rec(); await note(); }
const ch = CH.target(), before = JSON.stringify(meta());
const show = (k, v) => console.log(k.padEnd(14), JSON.stringify(v).slice(0, 400));
for (const k of ['feelings', 'faces', 'selfImage', 'readings', 'motives', 'whoRows']) show(k, M[k](ch, 'char'));
show('feelings/user', M.feelings(ch, 'user'));
for (const k of ['dynamicNames', 'wants', 'dials', 'patterns', 'bigChanges', 'tension', 'turningPoints', 'threads', 'secrets', 'beat', 'possible', 'leverage']) show(k, M[k](ch));
console.log('reading changed state:', JSON.stringify(meta()) !== before);
const f = M.feelings(ch, 'char')[0];
await M.setFeeling(ch, 'char', f.id, 0); console.log('after setFeeling 0:', st().moods[f.id] ?? 0);
const rd = M.readings(ch, 'char')[0]; if (rd) { await M.answerReading(ch, rd.id, 'no'); console.log('answer stored:', M.readings(ch, 'char').find(x => x.id === rd.id)?.answer); }
console.log('meta.model:', JSON.stringify(meta().model), 'readings now:', JSON.stringify(M.readings(ch, 'char').map(x => [x.id, x.answer])));
