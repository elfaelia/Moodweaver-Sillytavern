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
// 3.14: a message SillyTavern itself posted (help, welcome, a tool call). A message you hid with the eye icon is also
// is_system, but it still happened in the story, so everything Moodweaver counted from it stays counted.
export const stMsg = m => !m || Boolean(m.is_system && (m.extra?.type || Array.isArray(m.extra?.tool_invocations) || (!m.is_user && !m.name)));
// 4.0: a reply you left out of the story (Story log) doesn't count either, though Claude still reads it.
export const sysMsg = m => stMsg(m) || m.extra?.moodweaver_out === true;
// 4.10.2: which reply this is, counted in replies (the ones already written, plus the one being written). Timing used the
// chat's length, which grows by two each turn (her message, then the reply), so "every other reply" or "one in four"
// fired every time or never. A swipe leaves the reply it replaces out of the chat it's given, so it gets the same number.
export const turnOf = chat => (chat ?? []).filter(m => m && !m.is_user && !sysMsg(m)).length + 1;
// 3.14: a cheap fingerprint of the whole chat for memos. Each message's text is hashed once per version (an unchanged
// message is one identity check), so any edit, swipe, hide or delete anywhere in the chat gives a new stamp.
const stampOf = new WeakMap();
const strHash = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
export function chatStamp(chat) {
    let h = Math.imul(2166136261 ^ (chat?.length ?? 0), 16777619);
    for (const m of chat ?? []) {
        if (!m || typeof m !== 'object') { h = Math.imul(h ^ 7, 16777619); continue; }
        let e = stampOf.get(m);
        if (!e || e[0] !== m.mes || e[1] !== m.swipe_id || e[2] !== m.is_system || e[3] !== m.send_date) { e = [m.mes, m.swipe_id, m.is_system, m.send_date, strHash(`${m.mes ?? ''}\u0001${m.swipe_id ?? 0}\u0001${m.is_system ? 1 : 0}\u0001${m.send_date ?? ''}\u0001${m.is_user ? 1 : 0}`)]; stampOf.set(m, e); }
        h = Math.imul(h ^ e[4], 16777619);
    }
    return `${chat?.length ?? 0}:${h >>> 0}`;
}
// 3.14: which of two people a first name in the hidden line means. An exact first name wins; a shortened or longer
// form (Chris for Christopher, Danny for Dan) counts only when it fits one of them and not both.
export function whichName(word, a, b) {
    // 5.1.46: a title is never the first name ("Doctor Kane" was taken for Doctor Easterman).
    const first = s => { const t = String(s ?? '').trim().split(/\s+/).map(x => x.toLowerCase().replace(/[^a-z\u00c0-\u024f'-]/g, '')); return t.find(x => x && !NAME_TITLES.has(x.replace(/\.$/, ''))) ?? t[0] ?? ''; };
    const w = first(word), x = first(a), y = first(b);
    if (!w) return '';
    // A bare title ("Doctor") means whichever of the two carries it, if only one does.
    if (NAME_TITLES.has(w.replace(/\.$/, ''))) { const has = s => String(s ?? '').toLowerCase().split(/\s+/).some(t => t.replace(/\.$/, '') === w.replace(/\.$/, '')); const ha = has(a), hb = has(b); if (ha !== hb) return ha ? 'a' : 'b'; }
    if (w === x) return 'a'; if (w === y) return 'b';
    const near = z => z && w.length >= 2 && z.length >= 2 && (z.startsWith(w) || w.startsWith(z));
    const nx = near(x), ny = near(y);
    if (nx !== ny) return nx ? 'a' : 'b';
    // 5.1.5: any other part of the name, without titles or a possessive: the notes on 5 call Doctor Easterman
    // "Easterman", so the report does too, and a first-word match alone missed him (his bond side never moved).
    const parts = s => String(s ?? '').toLowerCase().replace(/[^a-z\u00c0-\u024f' -]/g, ' ').split(/\s+/).map(t => t.replace(/'s$/, '')).filter(t => t.length >= 2 && !NAME_TITLES.has(t));
    const pw = parts(word), px = new Set(parts(a)), py = new Set(parts(b));
    const hx = pw.some(t => px.has(t)), hy = pw.some(t => py.has(t));
    return hx && !hy ? 'a' : hy && !hx ? 'b' : '';
}
// 5.1.5: the same person by any part of the name but a title or possessive ("Easterman" = "Doctor Easterman").
const nameParts = s => String(s ?? '').toLowerCase().replace(/[^a-z\u00c0-\u024f' -]/g, ' ').split(/\s+/).map(t => t.replace(/'s$/, '')).filter(t => t.length >= 2 && !NAME_TITLES.has(t));
export const samePerson = (a, b) => { const x = nameParts(a), y = new Set(nameParts(b)); return x.length > 0 && x.some(t => y.has(t)); };
// The word a name is keyed and searched by: its first part that isn't a title ("Doctor Easterman" -> "easterman").
// 5.1.46: the first part of a name that isn't a title, as written ("Doctor Kane" -> "Kane", "Mrs Irene Easterman" -> "Irene").
export const firstName = s => String(s ?? '').trim().split(/\s+/).find(t => !NAME_TITLES.has(t.toLowerCase().replace(/[^a-z]/g, ''))) ?? String(s ?? '').trim().split(/\s+/)[0] ?? '';
export const keyName = s => nameParts(s)[0] ?? String(s ?? '').trim().split(/\s+/)[0].toLowerCase();
const NAME_TITLES = new Set(['mr', 'mrs', 'ms', 'miss', 'dr', 'doctor', 'sir', 'lady', 'lord', 'father', 'mother', 'sister', 'brother', 'professor', 'prof', 'the', 'officer', 'detective', 'nurse', 'captain', 'agent', 'reverend', 'dame']);

// 5 (prompt health finding 11): the name the notes use for someone after the first mention: what the player set
// (Profile \u203a What people call them \u203a in the narration), else the name without a title (Doctor Easterman -> Easterman).
const TITLE = /^(?:doctor|dr\.?|mr\.?|mrs\.?|ms\.?|miss|professor|prof\.?|detective|officer|father|sister|brother|captain|sergeant|lieutenant|major|colonel|lord|lady|sir|dame|reverend|nurse|agent)\s+/i;
export function callName(name = '', st = null) {
    const set = String(st?.callName ?? '').trim();
    if (set) return set.slice(0, 40);
    const short = shortName(name), bare = short.replace(TITLE, '').trim();
    return bare || short;
}
