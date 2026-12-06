import { whichName } from './util.js';
// 3.0: two sides. Every relationship is two one-way sides: how A feels about B, and separately how B feels
// about A. Each side has five dials:
//   d desire  (the body: drawn to them, or repelled)        -100..100
//   a attach  (the heart: needing them, or cold to them)    -100..100
//   g regard  (worship and respect, or scorn and contempt)  -100..100
//   t trust                                                 -100..100
//   x fear                                                     0..100
// The hidden line's "sides" field moves them (engine/weave.js readSides). Older replies that only scored
// friendship, romance and trust move the character's side the old way, so every chat carries over.
// Feelings aimed at the other person that pull against the side's lean are its undertows ("wants him, undertow
// of disgust"), read from the feelings and relationship sliders already set; nothing extra is scored for them.
import { clamp, pt } from './util.js';
import { BY_ID } from '../data/catalogue.js';
import { RELATIONSHIP_BY_ID } from './relationships.js';

export const DIALS = ['d', 'a', 'g', 't', 'x'];
export const DIAL_NAMES = { d: 'desire', a: 'attach', g: 'regard', t: 'trust', x: 'fear' };
export const DIAL_LABELS = { d: 'Desire', a: 'Attachment', g: 'Regard', t: 'Trust', x: 'Fear' };
const DIAL_WORDS = { desire: 'd', want: 'd', wants: 'd', lust: 'd', attraction: 'd', attach: 'a', attachment: 'a', attached: 'a', need: 'a', needs: 'a', love: 'a',
    regard: 'g', respect: 'g', trust: 't', fear: 'x', afraid: 'x' };
const low = k => (k === 'x' ? 0 : -100);
const zero = () => Object.fromEntries(DIALS.map(k => [k, 0]));
export const USER_MODES = ['auto', 'pins', 'steer'];

// One hidden-line "sides" field: "Damien desire +2, fear -1; Ellie regard +3". Returns [{ who, steps }], who as written.
export function readSides(raw) {
    const out = [];
    for (const part of String(raw ?? '').split(';')) {
        const m = part.trim().match(/^([^\d+\-\u2212:]+?)\s*[:]?\s+((?:[a-z]+\s*[+\-\u2212]\s*\d+[\s,]*)+)$/i);
        if (!m) continue;
        const steps = {};
        for (const x of m[2].matchAll(/([a-z]+)\s*([+\-\u2212])\s*(\d+)/gi)) {
            const k = DIAL_WORDS[x[1].toLowerCase()]; if (!k) continue;
            steps[k] = clamp((x[2] === '+' ? 1 : -1) * Number(x[3]), -25, 25);
        }
        if (Object.keys(steps).length) out.push({ who: m[1].trim().replace(/^the\s+/i, '').slice(0, 40), steps });
    }
    return out.slice(0, 4);
}
// The step for each side from one reply's sides field: c is the character, u the player.
export function sideStep(items, charName, userName) {
    const out = {};
    for (const { who, steps } of items) {
        const key = { a: 'c', b: 'u' }[whichName(who, charName, userName)] ?? '';
        if (key && !out[key]) out[key] = steps;
    }
    return out;
}
// An older reply's friendship, romance and trust, as a move on the character's side.
const fromMeters = s => ({ d: s.r ?? 0, a: Math.round(((s.r ?? 0) + (s.f ?? 0)) / 2), g: s.f ?? 0, t: s.t ?? 0, x: 0 });
// The old meters a side gives back, so everything still reading friendship, romance and trust keeps working.
export const toMeters = step => ({ f: Math.round(((step.g ?? 0) + (step.a ?? 0)) / 2), r: Math.round(((step.d ?? 0) + (step.a ?? 0)) / 2), t: step.t ?? 0 });

export function cleanSides(raw = {}, base = {}) {
    const n = (v, k) => clamp(Math.round(Number(v) || 0), low(k), 100);
    const side = (s, seed) => Object.fromEntries(DIALS.map(k => [k, n(s?.[k] ?? seed[k], k)]));
    const pins = s => Object.fromEntries(DIALS.map(k => [k, s?.[k] === null || s?.[k] === undefined || s?.[k] === '' ? null : n(s[k], k)]));
    // A chat from before 3.0 starts both sides where its meters started.
    const seed = { ...zero(), d: base.r ?? 0, a: Math.round(((base.r ?? 0) + (base.f ?? 0)) / 2), g: base.f ?? 0, t: base.t ?? 0 };
    // 3.13.15: set by a tap (or a start): "this dial stood at v just after the reply at pos"; the story moves it on from there.
    const set = s => Object.fromEntries(DIALS.filter(k => s?.[k] && Number.isFinite(Number(s[k].v))).map(k => [k, { v: n(s[k].v, k), pos: Math.max(-1, Math.round(Number(s[k].pos) || 0)) }]));
    return { base: { c: side(raw.base?.c, seed), u: side(raw.base?.u, seed) }, pins: { c: pins(raw.pins?.c), u: pins(raw.pins?.u) },
        set: { c: set(raw.set?.c), u: set(raw.set?.u) }, user: USER_MODES.includes(raw.user) ? raw.user : 'auto' };
}
// Where both sides stand after the replies in list ([{ s }] oldest first, from replies.js bondList).
export function computeSides(bond, list = [], cap = 10) {
    const sides = cleanSides(bond?.sides, bond?.base), v = { c: { ...sides.base.c }, u: { ...sides.base.u } }, recent = { c: zero(), u: zero() };
    for (const who of ['c', 'u']) for (const [k, a] of Object.entries(sides.set[who])) v[who][k] = a.v;
    const tail = Math.max(0, list.length - 6);
    list.forEach((x, i) => {
        const sd = x.s?.sd;
        const steps = { c: sd?.c ?? (sd ? null : fromMeters(x.s ?? {})), u: sides.user === 'steer' ? null : sd?.u ?? null };
        for (const who of ['c', 'u']) {
            const st = steps[who]; if (!st) continue;
            for (const k of DIALS) {
                const a = sides.set[who][k]; if (a && Number.isFinite(x.pos) && x.pos <= a.pos) continue;
                const d = clamp(Number(st[k]) || 0, -cap, cap); if (!d) continue;
                v[who][k] = clamp(v[who][k] + d, low(k), 100);
                if (i >= tail) recent[who][k] += d;
            }
        }
    });
    for (const who of ['c', 'u']) for (const k of DIALS) if (sides.pins[who][k] !== null) v[who][k] = sides.pins[who][k];
    return { ...v, recent, user: sides.user };
}

// ---- Words ----
const WORDS = {
    d: [[80, 'aching desire'], [55, 'wants'], [30, 'drawn'], [12, 'a flicker of interest'], [-11, ''], [-40, 'put off'], [-70, 'turned off'], [-101, 'repelled']],
    a: [[80, 'can\u2019t do without'], [55, 'attached'], [30, 'fond'], [12, 'warming'], [-11, ''], [-40, 'distant'], [-70, 'cold'], [-101, 'wants nothing to do with']],
    g: [[80, 'worships'], [55, 'admires'], [30, 'respects'], [12, 'thinks well of'], [-11, ''], [-40, 'unimpressed'], [-70, 'scorn'], [-101, 'contempt']],
    t: [[75, 'trusts completely'], [40, 'trusts'], [15, 'mostly trusts'], [-14, ''], [-40, 'wary'], [-70, 'distrusts'], [-101, 'no trust at all']],
    x: [[75, 'terrified'], [50, 'afraid'], [25, 'uneasy'], [0, '']],
};
export const dialWord = (k, v) => WORDS[k].find(([min]) => v >= min)?.[1] ?? '';
// The levels a dial can be held at on the Bonds tab: [value, word], strongest first, the middle as 'neutral'.
export const dialLevels = k => WORDS[k].map(([min, w], i, all) => [w ? Math.round(((i ? all[i - 1][0] : 100) + Math.max(min, low(k))) / 2) : 0, w || (k === 'x' ? 'no fear' : 'neutral')]);

// Feelings that lean warm or cold toward the other person, for undertows: a cold feeling under a warm side
// (wants him, undertow of disgust) or a warm one under a cold side (despises her, undertow of longing).
const WARM_MOODS = new Set(['desire', 'love', 'attachment', 'closeness', 'attraction']);
const COLD_MOODS = new Set(['scared', 'cruel', 'cold', 'angry']);
const DISGUST = /disgust|repuls|revuls|grossed|nause|sicken|creeped|contempt|scorn|loath/;
const WARM_REL = new Set(['Attraction & romance', 'Friendship & trust']);
const COLD_REL = new Set(['Dislike & hostility', 'Hurt & guilt']);
const ROMANCE_OFF = new Set(['not_attracted', 'finds_plain', 'finds_ugly', 'turned_off_by', 'finds_creepy', 'grossed_out']);
function leanOf(id) {
    if (DISGUST.test(id)) return -1;
    const rel = RELATIONSHIP_BY_ID[id];
    if (rel) return ROMANCE_OFF.has(id) || COLD_REL.has(rel.category) || /fears|distrusts|suspicious/.test(id) ? -1 : WARM_REL.has(rel.category) ? 1 : 0;
    const m = BY_ID[id]; if (!m || m.kind !== 'mood') return 0;
    return WARM_MOODS.has(m.category) ? 1 : COLD_MOODS.has(m.category) ? -1 : 0;
}
const nameOf = id => (RELATIONSHIP_BY_ID[id]?.label ?? BY_ID[id]?.label ?? id).split('/')[0].trim().toLowerCase();
// feelings: { id: value } aimed at the other (relationship sliders toward them, and their own feelings that aren't
// aimed at anyone else). Up to two, strongest first, only at 41 or more.
export function undertows(side, feelings = {}) {
    const lean = (side.d + side.a + side.g + side.t) - 2 * side.x;
    if (Math.abs(lean) < 40) return [];
    const want = lean > 0 ? -1 : 1;
    return Object.entries(feelings).filter(([id, v]) => v >= 41 && leanOf(id) === want).sort((a, b) => b[1] - a[1]).map(([id]) => nameOf(id))
        .filter((x, i, all) => x && all.indexOf(x) === i).slice(0, 2);
}
// "aching desire, scorn, wary; undertow of disgust". Empty dials are left out; nothing at all gives ''.
export function sideWords(side, under = []) {
    const parts = DIALS.map(k => dialWord(k, side[k])).filter(Boolean);
    return parts.length || under.length ? `${parts.join(', ')}${parts.length && under.length ? '; ' : ''}${under.length ? `undertow of ${under.join(' and ')}` : ''}` : '';
}
// "Damien toward Ellie: aching desire, scorn, wary; undertow of disgust".
export function sideLine(side, from, to, under = []) {
    return `${pt(from)} toward ${pt(to)}: ${sideWords(side, under) || 'nothing strong either way'}`;
}
// Pull is who needs whom less: the meter, leaned by how attached each side is. + means the player is hooked.
export const pullOf = (l, sides) => clamp(Math.round((l ?? 0) * 0.6 + ((sides?.u?.a ?? 0) - (sides?.c?.a ?? 0)) * 0.4), -100, 100);

// 3.13.15: the next level up or down from where a dial is now (Bond \u203a Us steppers). dir +1 or -1.
export function stepLevel(k, now, dir) {
    const vals = [...new Set(dialLevels(k).map(([v]) => v))].sort((a, b) => a - b);
    return dir > 0 ? vals.find(v => v > now + 4) ?? vals.at(-1) : [...vals].reverse().find(v => v < now - 4) ?? vals[0];
}
