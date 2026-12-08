// Moodweaver 5: what the player's own words plainly say her character feels, for her stress only. Never a guess and
// never applied as her feelings: only a feeling word or phrase from the catalogue that she wrote herself, in the story
// (not out of character), and not negated ("not scared"). Only the families that strain or ease stress are read.
import { BY_ID, analysed } from '../../data/catalogue.js';

const FAMILIES = new Set(['scared', 'sad', 'angry', 'calm', 'happy', 'closeness']);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let index = null;
// One pattern for every word (longest first, so "scared stiff" wins over "scared"), and which feeling each word is.
function build() {
    const byWord = new Map();
    for (const x of Object.values(BY_ID)) {
        if (!analysed(x) || !FAMILIES.has(x.category)) continue;
        const words = [x.label.split('/')[0].trim(), ...(Array.isArray(x.words) ? x.words : String(x.words ?? '').split(','))]
            .map(w => String(w).trim().toLowerCase()).filter(w => w.length >= 4 && !/^the /.test(w));
        for (const w of words) if (!byWord.has(w)) byWord.set(w, x.id);
    }
    const list = [...byWord.keys()].sort((a, b) => b.length - a.length).map(esc);
    return { re: new RegExp(`(?<![a-z'])(?:${list.join('|')})(?![a-z])`, 'gi'), byWord };
}
const NEG = /\b(?:not|never|no|isn't|wasn't|aren't|weren't|don't|doesn't|didn't|won't|hardly|barely|without)\s+(?:\w+\s+){0,2}$/i;
// text: her message with out-of-character parts already taken out. Returns [[id, 5], ...], at most four, no repeats.
// 5.1.1: the same message is read again on every refold, so results are kept by text (a few thousand at most).
const seenText = new Map();
export function herFeelings(text = '') {
    const t = String(text ?? ''); if (!t.trim()) return [];
    const hit = seenText.get(t); if (hit) return hit.map(x => [...x]);
    const res = readFeelings(t);
    if (seenText.size > 3000) seenText.delete(seenText.keys().next().value);
    seenText.set(t, res); return res.map(x => [...x]);
}
function readFeelings(t) {
    index ??= build();
    const out = new Map();
    for (const m of t.matchAll(index.re)) {
        if (out.size >= 4) break;
        const id = index.byWord.get(m[0].toLowerCase()); if (!id || out.has(id)) continue;
        if (NEG.test(t.slice(Math.max(0, m.index - 40), m.index))) continue;
        out.set(id, 5);
    }
    return [...out];
}
