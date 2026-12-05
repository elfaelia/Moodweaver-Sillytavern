// Small helpers used everywhere.


export const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, Number.isFinite(Number(v)) ? Number(v) : min));
// Text from the player or a card, made safe to sit inside the note's tags.
export const pt = v => String(v ?? '').replace(/</g, '\u2039').replace(/>/g, '\u203a');
export const escapeHtml = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const text = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
// Full name in headings, a short name everywhere else so the notes don't read like a form.
const TITLES = new Set(['the', 'a', 'an', 'mr', 'mr.', 'mrs', 'mrs.', 'ms', 'ms.', 'miss', 'dr', 'dr.', 'doctor', 'prof', 'prof.', 'professor', 'sir', 'lady', 'lord', 'madam', 'master', 'mistress',
    'father', 'mother', 'sister', 'brother', 'uncle', 'aunt', 'captain', 'officer', 'detective', 'agent', 'nurse', 'sergeant', 'judge', 'reverend', 'king', 'queen', 'prince', 'princess', 'count', 'countess', 'duke', 'baron']);
export const shortName = full => {
    const words = String(full).trim().split(/\s+/), first = words[0] ?? '';
    if (!TITLES.has(first.toLowerCase())) return first;
    return words.length > 2 ? `${first} ${words.at(-1)}` : words.join(' ');
};
// Whether a row's words (a list) turn up in the scene text, as whole words.
export const sceneHas = (m, scene) => Boolean(scene) && (m.words ?? []).some(w => new RegExp(`(^|[^a-z\u2019'])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`, 'i').test(scene));
// 3.13.14: in-story pieces (texts, notes, signs, pages) that the preset's HTML toggle draws are the characters'
// own writing, not the narrator's prose, so the pattern breaker and swipe memory leave them out. A piece is any
// element written with its own inline style; it is cut whole, nested parts included. The info board has no
// inline style, so it is untouched here.
const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'wbr', 'meta', 'source', 'col', 'area']);
export function dropPieces(text) {
    let s = String(text ?? '');
    const open = /<([a-z][a-z0-9]*)\b[^>]*\sstyle\s*=/i;
    for (let guard = 0; guard < 40; guard++) {
        const m = open.exec(s); if (!m) break;
        const tag = m[1].toLowerCase(), start = m.index;
        const tagEnd = s.indexOf('>', start);
        if (tagEnd < 0) { s = s.slice(0, start); break; }
        if (VOID_TAGS.has(tag) || s[tagEnd - 1] === '/') { s = `${s.slice(0, start)} ${s.slice(tagEnd + 1)}`; continue; }
        const walk = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
        walk.lastIndex = tagEnd + 1;
        let depth = 1, end = s.length, t;
        while ((t = walk.exec(s))) { depth += t[1] ? -1 : 1; if (depth === 0) { end = walk.lastIndex; break; } }
        s = `${s.slice(0, start)}\n${s.slice(end)}`;
    }
    return s;
}
