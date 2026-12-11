// Moodweaver 5: combos, all kinds under one cap. A combo is where two things about someone meet (a turn-on lit and a
// feeling, two skills, his nature and hers, two moods). It's a pull, never a step, and most replies use none openly.
// - One shared setting, "Combos at once": 1, 2 or 3 (per character, 1 by default).
// - Only what the scene touches: every candidate comes in already touched (lit this reply, or its words in the scene).
// - Rest: a combo that went out doesn't go again for COMBO_REST replies, so none of them nags.
// - Never two about the same thing (the same trait, skill or turn-on), and never one that says the player's character
//   will or may do something: what she does is the player's to write.
// - Sent as one paragraph in Underneath with one framing sentence, so several never read as a checklist.
import { COMBO_FRAME5 } from './craft.js';

export const COMBO_REST = 5;
export const COMBO_CAPS = ['1', '2', '3'];
export const comboCap = v => COMBO_CAPS.includes(String(v)) ? Number(v) : 1;

// Two lines saying much the same thing (a skill pair and a turn-on combo both about seeing someone as a case): only the first.
const STOP = new Set(['that', 'with', 'from', 'what', 'when', 'they', 'them', 'their', 'have', 'been', 'into', 'more', 'than', 'each', 'other', 'same', 'both', 'once', 'where', 'which', 'there', 'this', 'meets', 'part']);
// Names (capitalised) and small words don't count as saying the same thing.
const WORDS = t => new Set((String(t).match(/(?<![A-Za-z'])[a-z]{4,}/g) ?? []).filter(w => !STOP.has(w)));
const alike = (a, b) => { const x = WORDS(a), y = WORDS(b), common = [...x].filter(w => y.has(w)).length; return Math.min(x.size, y.size) > 0 && common / Math.min(x.size, y.size) >= 0.4; };
// cands: [{ key, kind, text, weight, uses: [ids] }]. shown: { key: turn it last went out }. Returns the picks.
export function pickCombos(cands = [], { cap = 1, turn = 0, shown = {}, u = '', rest = COMBO_REST } = {}) {
    // rest follows the story's first dial (engine/dials.js comboRest): 12 replies when Calm, down to 4 in Chaos.
    const rested = c => { const at = shown?.[c.key]; return Number.isFinite(at) && at !== turn && turn - at < rest; };
    const herMove = u ? herMoves(u) : null;
    const seen = new Set(), out = [];
    const order = [...cands].filter(c => c?.text && c.key).sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1) || String(a.key).localeCompare(String(b.key)));
    for (const c of order) {
        if (out.length >= cap) break;
        if (rested(c) || (herMove && herMove.test(c.text))) continue;
        if ((c.uses ?? []).some(x => seen.has(x))) continue;
        if (out.some(o => o.text === c.text || alike(o.text, c.text))) continue;
        out.push(c); for (const x of c.uses ?? []) seen.add(x);
    }
    return out;
}
// Each line as a sentence: first letter up, one full stop.
const sentence = t => { const s = String(t ?? '').trim().replace(/[.;:,\s]+$/, ''); return s ? s[0].toUpperCase() + s.slice(1) + '.' : ''; };
export const comboPara5 = picks => picks.length ? [`${COMBO_FRAME5} ${picks.map(p => sentence(p.text)).join(' ')}`] : [];
// The player's character's possibilities are hers: where a line speculates what she may do, keep the meeting and
// drop the guess (the part after the colon), so the line says only what meets.
// What would write her: a guess at what she'll do (may, might, will...) or one of her reactions as a fact.
const HER_VERBS = 'feels|blushes|flinches|wants|needs|says|believes|gives|leans|lets|chafes|resents|softens|obeys|melts|likes|enjoys|hates|loves|fears|trusts|doubts|cries|begs|pushes|pulls|keeps|spends|notices|tests|refuses|yields|submits|surrenders|wonders|thinks|knows|sees|bristles|panics|freezes|clings|follows';
export const herMoves = u => {
    const U = String(u ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<!what )\\b${U} (?:may|might|could|can|will|would|tends? to|${HER_VERBS})\\b|\\bmakes? ${U} (?!feel safe)[a-z]+`);
};
export function herSafe(text, u) {
    if (!u) return text;
    if (!herMoves(u).test(text)) return text;
    const head = String(text).split(/:\s/)[0];
    // 5.1.42: a head that is only the two names and their labels ("Easterman (gentlemanly) and Lamb (innocent)") says
    // nothing on its own, so the line is left out rather than sent bare.
    const bare = head.replace(/\([^)]*\)/g, ' ').trim().split(/\s+/).filter(Boolean).length <= 4;
    return head && head !== text && !bare && !herMoves(u).test(head) ? head : '';
}
