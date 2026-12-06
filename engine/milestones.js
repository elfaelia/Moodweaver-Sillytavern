// 3.1: turning points, echoes and Chekhov's shelf.
//   Turning points: a short ledger of the moments that changed things, from the hidden line's "remember" field.
//   The last one or two plus the biggest are sent, so Claude remembers what everything is built on.
//   Echoes: when a scene rhymes with a past turning point (the same place, the same words), the old moment is
//   recalled in one line, so Claude can call back to it. A bonded side feels it in the body first.
//   Chekhov's shelf: things the story planted and never paid off (the hidden line's "planted" and "paid" fields, or
//   your own). When things go flat, the panel offers one as a payoff chip; tapped, it's asked for this reply.
import { pt } from './util.js';

const STOP = new Set('the and for with from that this their them they his her him she has have had was were what about into over just been when then than your you are not but out off all any own after before first finally again'.split(' '));
export const contentWords = t => String(t ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w));
const BIG = /\b(kiss|kissed|confess|love|betray|found out|left|leaves|came back|hit|struck|kill|killed|died|dead|escape|caught|married|first time|slept|bled|blood|broke|gave in|surrender|choose|chose|lied|truth)\b/i;
// list: [{ pos, text, weight }] from the replies (weight: how much the sides moved that reply). Returns the ledger.
export function turningPoints(list = []) {
    const seen = new Set();
    return list.filter(x => { const k = contentWords(x.text).slice(0, 5).join(' '); if (!x.text || seen.has(k)) return false; seen.add(k); return true; })
        .map(x => ({ ...x, big: (x.weight ?? 0) + (BIG.test(x.text) ? 8 : 0) }));
}
// The last two plus the biggest, oldest first, as one line (about 30 tokens).
export function pointsLine(points = [], now = 0) {
    if (!points.length) return '';
    const last = points.slice(-2), big = [...points].sort((a, b) => b.big - a.big)[0], pick = [...new Set([big, ...last])].sort((a, b) => a.pos - b.pos);
    const ago = p => { if (p.pos < 0) return 'from before this chat'; const d = Math.max(0, now - p.pos); return d <= 2 ? 'just now' : `${d} messages ago`; };
    return `Turning points between them so far, already in the past: ${pick.map(p => `${pt(p.text).replace(/\.$/, '')} (${ago(p)})`).join('; ')}. They shape how these two are with each other now; they aren't repeated or staged again.`;
}
// An echo: the scene shares two or more content words with an older turning point (not the newest two).
export function echoOf(points = [], scene = '', now = 0) {
    const ws = new Set(contentWords(scene));
    const old = points.filter(p => now - p.pos > 6);
    let best = null, score = 1;
    for (const p of old) { const hit = new Set(contentWords(p.text).filter(w => ws.has(w))).size; if (hit > score) { best = p; score = hit; } }
    return best;
}
export const echoLine = (p, bonded = '') => p ? `This scene rhymes with an earlier turning point (${pt(p.text).replace(/\.$/, '')}); it can be called back to${bonded ? `, and ${pt(bonded)}'s body remembers it before ${pt(bonded)} does` : ''}.` : '';

// The shelf: [{ key, text, at, paid }] from planted/paid steps and your own. A paid one stays off the list.
export const shelfKey = t => contentWords(t).slice(0, 4).join(' ') || String(t).toLowerCase().slice(0, 30);
export function shelfOf(steps = [], own = [], gone = new Set()) {
    const out = new Map();
    for (const o of own) out.set(o.key, { key: o.key, text: o.text, at: o.at ?? -1, paid: null, own: true });
    for (const s of [...steps].sort((a, b) => a.pos - b.pos)) {
        if (s.act === 'plant') { const key = shelfKey(s.text); if (!out.has(key)) out.set(key, { key, text: s.text, at: s.pos, paid: null }); continue; }
        const ws = new Set(contentWords(s.text));
        const hit = [...out.values()].filter(x => x.paid === null).sort((a, b) => contentWords(b.text).filter(w => ws.has(w)).length - contentWords(a.text).filter(w => ws.has(w)).length)[0];
        if (hit && contentWords(hit.text).some(w => ws.has(w))) hit.paid = s.pos;
    }
    return [...out.values()].filter(x => !gone.has(x.key));
}
// Flat: the last few replies moved little (sides steps small and no clock ticked). The panel offers a payoff then.
export const isFlat = (moves = []) => moves.length >= 4 && moves.slice(-4).every(m => m <= 3);
export const payoffLine = item => item ? `Pay off something the story planted earlier, this reply: ${pt(item.text).replace(/\.$/, '')}. Bring it back so it matters now.` : '';
