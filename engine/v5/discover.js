// Moodweaver 5: discoveries, names for what the story has become. Pure.
//
// Two sources. The story: the hidden line's propose: field (W.proposals), each sighting a reply that named it. Near
// duplicates (same words, or most of them) are one discovery seen again. The library: the dynamics catalogue's
// current best fit (engine/bond.js), offered as a suggestion only.
// Her say (meta[key] = { state: 'kept' | 'dismissed', name, pinned, lean, at }): keep, rename, dismiss, pin (keep it
// first), lean ("more of this", her steering, said as hers). Dismissed ones stay dismissed even if named again,
// until she brings them back.
// Lineage: a newer discovery whose name builds on an older one's ("Kept" -> "Kept, and starting to like it") grew from it.
// What reaches Claude (her send option, per character): labels (default), substance, both, or off. Only kept ones, or
// story ones from the first time they are named (5.1.4); library suggestions only once she keeps them. Main first, one underneath.
import { overlap } from './fold.js';

const low = s => String(s ?? '').toLowerCase().trim();
const short = (s, n = 90) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}\u2026` : t; };
export const discKey = name => low(name).replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').slice(0, 50);
// The same discovery: the same words, or nearly (a word more or less). "Kept, and starting to like it" is not "Kept".
const size = s => discKey(s).split(' ').filter(w => w.length > 2).length;
const same = (a, b) => discKey(a) === discKey(b) || (overlap(a, b) >= 0.75 && Math.abs(size(a) - size(b)) <= 1);
export const SEND_MODES = ['labels', 'substance', 'both', 'off'];

// W: the world (proposals, moments); meta: her say; library: { name, about } or null.
export function discoveriesOf(W, meta = {}, library = null) {
    const out = [];
    for (const p of W?.proposals ?? []) {
        if (!p?.name) continue;
        let d = out.find(x => same(x.name, p.name));
        if (!d) { d = { key: discKey(p.name), name: p.name, about: p.about ?? '', src: 'story', seen: [], first: p.at }; out.push(d); }
        if (!d.seen.includes(p.at)) d.seen.push(p.at);
        if (p.about) d.about = p.about;
    }
    if (library?.name && !out.some(x => same(x.name, library.name))) out.push({ key: discKey(library.name), name: library.name, about: library.about ?? '', src: 'library', seen: [], first: Infinity });
    // Kept ones she named herself or kept from an older library fit stay, even if nothing names them now.
    for (const [key, m] of Object.entries(meta ?? {})) if (m?.state === 'kept' && !out.some(x => x.key === key)) out.push({ key, name: m.name || m.was || key, about: m.about ?? '', src: m.src ?? 'story', seen: [], first: m.at ?? 0 });
    for (const d of out) {
        const m = meta?.[d.key] ?? {};
        d.state = m.state ?? 'proposed'; d.shown = m.name || d.name; d.pinned = Boolean(m.pinned); d.lean = Boolean(m.lean);
        // Grew from: the older discovery whose name this one builds on.
        const parent = out.filter(x => x !== d && x.first < d.first && overlap(x.name, d.name) >= 0.5 && discKey(d.name).length > discKey(x.name).length).sort((a, b) => b.first - a.first)[0];
        d.grewFrom = parent ? (meta?.[parent.key]?.name || parent.name) : '';
    }
    return out.sort((a, b) => (b.pinned - a.pinned) || ((a.state === 'kept' ? 0 : 1) - (b.state === 'kept' ? 0 : 1)) || (Math.max(-1, ...b.seen) - Math.max(-1, ...a.seen)));
}
// The ones that may reach Claude: not dismissed; kept, or a story one (from the first time it is named, 5.1.4). Main first, then one underneath.
// One that a newer one grew from is history, not sent beside it, unless she pinned it.
export function sendable(list) {
    const ok = list.filter(d => d.state !== 'dismissed' && (d.state === 'kept' || (d.src === 'story' && d.seen.length >= 1)));
    const grown = new Set(ok.map(d => d.grewFrom).filter(Boolean));
    return ok.filter(d => d.pinned || !grown.has(d.shown)).slice(0, 2);
}

// The line. Substance is history: the moments it grew from, never behaviour. moments: W.moments.
export function discoveryLine(list, mode = 'labels', moments = []) {
    if (mode === 'off') return '';
    const send = sendable(list); if (!send.length) return '';
    // 5.1.37: a moment that grew two discoveries is told once, under the first.
    const told = new Set(), history = d => d.seen.slice(-3).map(at => moments.find(m => m.pos === at)?.text).filter(Boolean).map(t => short(t, 80)).filter(t => !told.has(t) && told.add(t));
    const one = (d, i) => {
        const name = `${i ? 'underneath, ' : ''}${d.shown}${d.lean ? ', which the player wants more of' : ''}`;
        const sub = history(d), about = d.about ? `about ${short(d.about, 50)}` : '';
        if (mode === 'labels') return name;
        const body = sub.length ? `it grew from ${sub.join('; ')}` : about;
        if (mode === 'substance') return body ? `${i ? 'underneath, ' : ''}${body}` : '';
        return body ? `${name} (${body})` : name;
    };
    const parts = send.map(one).filter(Boolean); if (!parts.length) return '';
    return mode === 'substance'
        ? `What the story between them has built up, as history: ${parts.join('. ')}.`
        : `What the story has become, as a name, not a script: ${parts.join('; ')}.`;
}
