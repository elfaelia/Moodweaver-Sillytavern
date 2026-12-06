// 4.0 dynamics in the story: points carry fits/under; discovery reads them; reading changes nothing.
import { C, R, CH, reset, user, bot, swipe, rec, st, meta, w, note } from './sim.mjs';
const SL = await import('../../app/storylog.js');
reset(); st();
const lines = ['moods tender +12 | sides Damien attach +6', 'moods angry +25 | sides Damien trust -8; Lily fear +6', 'moods guilty +15', 'moods possessive +20 | sides Damien desire +8', 'moods tender +8'];
for (let i = 0; i < 14; i++) { user('m' + i); bot('Reply ' + i + '.' + w(lines[i % lines.length])); rec(); await note(); }
const pt = C.chat.at(-1).extra?.moodweaver_pt;
console.log('point:', JSON.stringify({ dy: pt?.dy, df: pt?.df, du: pt?.du }));
const before = JSON.stringify(meta());
const seen = SL.dynamicsSeen(CH.target());
console.log('seen:', JSON.stringify(seen.map(d => [d.name, d.state, d.words, d.moments.length])));
console.log('reading changed state:', JSON.stringify(meta()) !== before);
// old chat: strip points, backfill must still produce something
for (const m of C.chat) if (m.extra) delete m.extra.moodweaver_pt;
user('again'); bot('Reply x.' + w('moods tender +5')); rec();
for (const m of C.chat) if (m.extra && m !== C.chat.at(-1)) delete m.extra.moodweaver_pt;
const t0 = performance.now(); const s2 = SL.dynamicsSeen(CH.target()); const ms = performance.now() - t0;
console.log('backfilled seen:', JSON.stringify(s2.map(d => [d.name, d.state])), 'ms', ms.toFixed(1));
