// Records saved by 3.13 (key without the prose hash) must still match after the upgrade: no undo/redo.
import { C, R, CH, reset, user, bot, rec, st, meta, w } from './sim.mjs';
reset(); st();
for (let i = 0; i < 6; i++) { user(`Msg ${i}`); bot(`Reply ${i}. He drinks a beer.` + w(`moods angry +${5 + i}`)); rec(); }
const before = JSON.stringify(st().moods);
for (const list of Object.values(meta().applied)) for (const r of list) r.k = r.k.split('|').slice(0, 3).join('|');
const out = rec();
console.log('notes after upgrade:', JSON.stringify(out.notes), '| moods same:', JSON.stringify(st().moods) === before);
// then a swipe of the newest still undoes it
const m = C.chat.at(-1); m.swipes.push('He leaves.' + w('moods calm +10')); m.swipe_info.push({ send_date: '2026-01-02T00:00:00.000Z' }); m.swipe_id = 1; m.mes = m.swipes[1]; m.send_date = '2026-01-02T00:00:00.000Z';
console.log('swipe after upgrade:', JSON.stringify(rec().notes), JSON.stringify(Object.fromEntries(Object.entries(st().moods).filter(([,v])=>v>0))));
