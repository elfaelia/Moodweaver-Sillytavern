// 3.1: strings. A string is a named hold one person has on the other, earned from something that happened: a secret
// they know, a crime they saw or helped with, a debt, a rescue, a humiliation. Spending one is a move (guilt,
// blackmail, calling in a debt, pressing on a soft spot); then it's gone.
// Where they come from:
//   the hidden line's "strings" field ("Ellie holds saw him cry; Damien spends her debt");
//   secrets: whoever knows one holds a string on its owner (engine/secrets.js states);
//   crimes: knowing about one holds a string on the one who did it; helping makes it mutual;
//   your own, added on Bond.
// Sent only when it matters: the reply after one is earned, when the scene touches it, when one is spent, and
// otherwise one held string as a quiet reminder every few replies. The rest stay on the panel.
import { pt } from './util.js';

const STOP = new Set('the and for with from that this their them they his her him she has have had was were what about into over just been when then than your you are not but out off all any own'.split(' '));
const wordsOf = t => String(t ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w));
export const stringKey = t => { let h = 7; for (const c of String(t).toLowerCase().replace(/\s+/g, ' ').trim()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36).slice(0, 8); };
const HOLD = /^(holds?|has|have|earned|earns|gets?|got|gained|gains|now holds)$/i, SPEND = /^(spends?|spent|uses?|used|calls in|called in|plays?|played)$/i;

// One hidden-line "strings" field: "Ellie holds saw him cry; Damien spends her debt". Returns [{ who, act, text }].
export function readStrings(raw) {
    const out = [];
    for (const part of String(raw ?? '').split(';')) {
        const m = part.trim().match(/^([^\s]+(?:\s+[A-Z][^\s]*)?)\s+(holds?|has|have|earned|earns|gets?|got|gained|gains|now holds|spends?|spent|uses?|used|calls in|called in|plays?|played)\s*:?\s+(.{3,})$/i);
        if (!m) continue;
        out.push({ who: m[1].trim().slice(0, 40), act: SPEND.test(m[2].trim()) ? 'spend' : HOLD.test(m[2].trim()) ? 'hold' : 'hold', text: m[3].replace(/[.\s]+$/, '').slice(0, 90) });
    }
    return out.slice(0, 3);
}
// Who a name in the line is: 'n' (the character) or 'u' (the player), by first name.
export function whoOf(name, n, u) {
    const first = s => String(s ?? '').trim().split(/\s+/)[0].toLowerCase(), w = first(name), c = first(n), p = first(u);
    const is = x => x && w && (w === x || x.startsWith(w) || w.startsWith(x));
    return is(c) ? 'n' : is(p) ? 'u' : '';
}
// A spend names the string loosely ("her debt"): the held one it shares the most words with.
function matchHeld(text, held) {
    const ws = new Set(wordsOf(text)); let best = null, score = 0;
    for (const s of held) { const hit = wordsOf(s.text).filter(w => ws.has(w)).length; if (hit > score) { best = s; score = hit; } }
    return score ? best : null;
}
// Every string in this chat, oldest first: [{ key, holder: 'n'|'u', text, from, at, spent }].
// steps: [{ pos, who: 'n'|'u', act, text }] from the hidden lines; derived: [{ holder, text, from, at }] from
// secrets and crimes; own: [{ key, holder, text, at, spent }] added on Bond; gone: Set of keys let go by hand.
export function stringLedger({ steps = [], derived = [], own = [], gone = new Set() } = {}) {
    const list = [];
    for (const d of derived) list.push({ key: stringKey(`${d.holder}:${d.text}`), holder: d.holder, text: d.text, from: d.from, at: d.at ?? -1, spent: null });
    for (const o of own) list.push({ key: o.key, holder: o.holder, text: o.text, from: 'you', at: o.at ?? -1, spent: Number.isFinite(o.spent) ? o.spent : null });
    for (const s of [...steps].sort((a, b) => a.pos - b.pos)) {
        if (s.act === 'hold') { const key = stringKey(`${s.who}:${s.text}`); if (!list.some(x => x.key === key)) list.push({ key, holder: s.who, text: s.text, from: 'story', at: s.pos, spent: null }); continue; }
        const held = list.filter(x => x.holder === s.who && x.spent === null && x.at <= s.pos), hit = matchHeld(s.text, held) ?? (held.length === 1 ? held[0] : null);
        if (hit) hit.spent = s.pos;
    }
    return list.filter(x => !gone.has(x.key));
}
// What strings do to a reply's meters: earning one gives the holder pull (+ toward the character), and having one
// spent on you is strain (stress) for the character. Per chat position.
export function stringNudges(list = []) {
    const at = new Map(), add = (pos, k, v) => { const x = at.get(pos) ?? { l: 0, strain: 0 }; x[k] += v; at.set(pos, x); };
    for (const s of list) {
        if (s.at >= 0 && s.from !== 'you') add(s.at, 'l', s.holder === 'n' ? 3 : -3);
        if (s.spent !== null) { if (s.holder === 'u') add(s.spent, 'strain', 6); add(s.spent, 'l', s.holder === 'n' ? 2 : -2); }
    }
    return at;
}
const near = (s, scene) => { const t = ` ${String(scene ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ')} `, ws = wordsOf(s.text); return ws.length && ws.filter(w => t.includes(` ${w}`)).length >= Math.min(2, ws.length); };
// The lines for this reply. now: the chat length; every: how often a quiet reminder goes.
export function stringLines({ list = [], n, u, scene = '', now = 0, every = 4 } = {}) {
    const name = h => pt(h === 'n' ? n : u), other = h => pt(h === 'n' ? u : n), out = [], used = new Set();
    const held = list.filter(s => s.spent === null);
    for (const s of list) if (s.spent !== null && now - s.spent <= 1) { out.push(`${name(s.holder)} just used the hold over ${other(s.holder)} (${pt(s.text)}); it's spent now, and ${other(s.holder)} feels the cost.`); used.add(s.key); }
    for (const s of held) if (!used.has(s.key) && s.at >= 0 && now - s.at <= 2) { out.push(`${name(s.holder)} now holds something over ${other(s.holder)}: ${pt(s.text)}. It shifts the balance between them.`); used.add(s.key); }
    for (const s of held) if (!used.has(s.key) && near(s, scene)) { out.push(`The scene comes near something ${name(s.holder)} holds over ${other(s.holder)}: ${pt(s.text)}. It can be kept, hinted at or spent.`); used.add(s.key); }
    if (!out.length && held.length && every > 0 && now % every === 0) { const s = held[Math.floor(now / every) % held.length]; out.push(`Still held, in the background: ${name(s.holder)} has something over ${other(s.holder)} (${pt(s.text)}).`); }
    return out.slice(0, 3);
}
