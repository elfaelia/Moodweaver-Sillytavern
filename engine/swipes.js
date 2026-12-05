import { dropPieces } from './util.js';
// 3.0: swipe memory. On a swipe, the take the player just rejected is still in the chat as another swipe of the
// last reply. About 40 tokens on how it opened and which beats it used go with the new attempt, so Claude takes a
// different route; nothing is sent on ordinary replies. Swipe learning (reading why) stays off.
const strip = t => dropPieces(t).replace(/<!--[\s\S]*?-->/g, ' ').replace(/<div[^>]*ihyll-style[\s\S]*?<\/div>/gi, ' ')
    .replace(/<(think|thinking|reasoning)>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/[*_~`]+/g, '')
    .replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/[ \t]+/g, ' ').trim();
const clip = (s, n) => { const w = s.replace(/"/g, '').replace(/^['\s]+|['\s,;:]+$/g, '').split(/\s+/).filter(Boolean); return w.length > n ? `${w.slice(0, n).join(' ')}\u2026` : w.join(' '); };
const firstClause = p => p.split(/(?<=[.!?\u2026])\s+|\s[\u2014-]\s/)[0] ?? '';
// The rejected takes of the last reply: every swipe but the one being written, newest first, up to two.
export function rejectedTakes(last) {
    if (!last || last.is_user || !Array.isArray(last.swipes) || last.swipes.length < 2) return [];
    const at = Number.isInteger(last.swipe_id) ? last.swipe_id : last.swipes.length - 1;
    return last.swipes.map((t, i) => [i, strip(t)]).filter(([i, t]) => i !== at && t.length > 40).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, t]) => t);
}
export function swipeLine(takes) {
    if (!takes?.length) return '';
    const one = t => {
        const paras = t.split(/\n\s*\n|\n/).map(x => x.trim()).filter(x => x.length > 12);
        const open = clip(firstClause(paras[0] ?? t), 10), kind = /^"/.test(paras[0] ?? '') ? 'a line of speech' : 'narration';
        const beats = paras.slice(1, 4).map(p => clip(firstClause(p), 6)).filter(Boolean);
        return `opened on ${kind} (${open})${beats.length ? `, then went ${beats.map(b => `(${b})`).join(', ')}` : ''}`;
    };
    return `The player swiped away ${takes.length > 1 ? 'two takes' : 'a take'} on this reply: ${takes.map(one).join('; and one that ')}. This take finds its own route from the first line, with a different opening and different beats, keeping what's established.`;
}
