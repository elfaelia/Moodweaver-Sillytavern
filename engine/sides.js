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
// 4.5.0: each step can carry its reason and lifespan: "Lily trust -6 (he lied about Thursday) [until he owns it]".
// The reason is a few words of why, from this reply's own events; the tag says how long it lasts:
//   none or [passing]  felt strongly now, fades by itself and leaves a little behind
//   [lasting]          a sentiment that holds
//   [until ...]        stays open, at full strength, until something settles it (the words say what would)
//   [formative]        changes them for good
//   [resolved]         this step settles an earlier open reason on the same dial
// Returns [{ who, steps, why: { k: text }, life: { k: 'p'|'l'|'u'|'f'|'r' }, until: { k: text } }].
const STEP_RX = /([a-z]+)\s*([+\-\u2212])\s*(\d+)\s*(?:\(([^()]{1,160})\))?\s*(?:\[([^\]]{1,80})\])?/gi;
export function lifeOf(tag = '') {
    const t = String(tag).trim().toLowerCase();
    if (!t) return '';
    // 4.9.1: ways an open reason can end, which are not all the same. Resolved: dealt with, it fades. Forgiven: closed,
    // but it leaves more behind (forgiving isn't trusting the same). Accepted: closed, it stays as a lasting mark.
    // Eased (feels better for now) and buried (pushed down) close nothing: the open reason stays open underneath.
    if (/^forgiv/.test(t)) return 'fg';
    if (/^accept/.test(t)) return 'ac';
    if (/^(buried|suppress|pushed down|swallowed)/.test(t)) return 'b';
    if (/^(eased|easing|for now|soothed)/.test(t)) return 'e';
    if (/^(resolved|resolves|settled|settles|healed|made up)\b/.test(t)) return 'r';
    if (/^until\b/.test(t) || /\bopen\b|unresolved/.test(t)) return 'u';
    if (/formative|for good|for ever|forever|changed them/.test(t)) return 'f';
    if (/lasting|lasts|sentiment|holds|deep/.test(t)) return 'l';
    if (/passing|brief|moment|fades/.test(t)) return 'p';
    return '';
}
export function readSides(raw) {
    const out = [];
    for (const part of String(raw ?? '').split(';')) {
        const text = part.trim(), first = text.search(/[a-z]+\s*[+\-\u2212]\s*\d/i);
        if (first <= 0) continue;
        const who = text.slice(0, first).replace(/[:\s]+$/, '').trim().replace(/^the\s+/i, '');
        if (!who || /[\d()[\]]/.test(who)) continue;
        const steps = {}, why = {}, life = {}, until = {};
        for (const x of text.slice(first).matchAll(STEP_RX)) {
            const k = DIAL_WORDS[x[1].toLowerCase()]; if (!k || k in steps) continue;
            steps[k] = clamp((x[2] === '+' ? 1 : -1) * Number(x[3]), -25, 25);
            if (x[4]?.trim()) why[k] = x[4].trim().slice(0, 120);
            const l = lifeOf(x[5]); if (l) life[k] = l;
            if (l === 'u') until[k] = String(x[5]).trim().replace(/^until\s+/i, '').slice(0, 80);
        }
        if (Object.keys(steps).length) out.push({ who: who.slice(0, 40), steps, ...(Object.keys(why).length || Object.keys(life).length ? { why, life, until } : {}) });
    }
    return out.slice(0, 4);
}
// The step for each side from one reply's sides field: c is the character, u the player. 4.5.0: r holds the reasons
// ({ c: { k: { why, life, until } }, u: ... }) when the line gave any, so computeSides knows these steps have lifespans.
export function sideStep(items, charName, userName) {
    const out = {}, r = {};
    for (const x of items) {
        const key = { a: 'c', b: 'u' }[whichName(x.who, charName, userName)] ?? '';
        if (!key) continue;
        // 5: the same person can come in several entries ("Easterman desire up strongly (x); Easterman trust down clearly (y)");
        // each dial keeps its first step, so a later entry adds dials instead of being dropped.
        const add = Object.keys(x.steps ?? {}).filter(k => !(k in (out[key] ?? {})));
        if (!add.length) continue;
        out[key] = { ...(out[key] ?? {}), ...Object.fromEntries(add.map(k => [k, x.steps[k]])) };
        if (x.why || x.life) r[key] = { ...(r[key] ?? {}), ...Object.fromEntries(add.map(k => [k, { why: x.why?.[k] ?? '', life: x.life?.[k] ?? '', until: x.until?.[k] ?? '' }])) };
    }
    if (Object.keys(r).length) out.r = r;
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
// 4.5.0: steps that came with reasons have lifespans. A passing one is felt in full now and fades toward a quarter
// of itself (what it leaves behind) at the pair's pace; lasting and formative ones hold; one left open [until ...]
// holds in full until a later [resolved] step on the same side and dial settles it, then fades from there. Older
// replies, written before reasons, count in full as they always did, so existing chats keep their values.
// opts.settled: where things settle, so passing steps count only for what they leave behind.
export const LIFE_HALF = { slow: 16, steady: 10, quick: 6, volatile: 4 };
export const RESIDUE = 0.25;
export function stepWeight(life, age, half, settled = false, residue = RESIDUE) {
    if (life === 'l' || life === 'f' || life === 'u' || life === 'r' || life === 'fg' || life === 'ac') return 1;
    if (settled) return residue;
    return residue + (1 - residue) * Math.pow(0.5, Math.max(0, age) / half);
}
// 5.1.5: steps from a Moodweaver 5 report (x.s.v5). The report gives strength words, not small numbers, and no lifespan
// tags, so without this every "clearly" counted in full for good and long chats pinned every dial at the end. Now an
// everyday step is felt now and leaves V5_RESIDUE behind; "strongly" and up, or a turning point, lasts. A step that
// pushes a dial further out counts for less the nearer it already is to the end (a step back toward the middle counts
// harder the further out it stood), so a dial can still move late in a long story and a betrayal still breaks trust that
// stood high.
export const V5_RESIDUE = 0.4, V5_LASTING = 15;
export const v5Life = (raw, major = false) => (major || Math.abs(raw) >= V5_LASTING ? 'l' : 'p');
export function v5Room(k, now, d) {
    const out = k === 'x' ? d > 0 : now === 0 || Math.sign(d) === Math.sign(now), far = Math.min(1, Math.abs(now) / 100);
    return out ? Math.max(0.05, 1 - far) : 1 + far;
}
// The lifespan a step with reasons gets: the tag if there is one, else lasting for a turning-point-sized step or
// one in a reply marked major, else passing.
const STOP = new Set(['that', 'this', 'with', 'from', 'when', 'they', 'them', 'their', 'have', 'into', 'about', 'again', 'after', 'over', 'just', 'what', 'were', 'been', 'still']);
export const reasonWords = t => new Set(String(t ?? '').toLowerCase().match(/[a-z]{4,}/g)?.filter(w => !STOP.has(w)) ?? []);
export const overlap = (a, b) => { if (!a.size || !b.size) return 0; let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.min(a.size, b.size); };
export const defaultLife = (d, major = false) => (major || Math.abs(d) >= 8 ? 'l' : 'p');
export const AGAIN = /\b(again|another|once more|second time|third time|yet again|one more time|keeps?|kept on)\b/i;
export const CLOSING = new Set(['r', 'fg', 'ac']);
// 4.10.2: closings match by meaning-bearing words, stemmed and down to three letters, so "he admitted the lie" finds
// "he lied about Thursday" (lie/lied/lies/lying are one word here). Only used to match a closing to its open reason.
const SHORT_STOP = new Set(['the', 'and', 'for', 'but', 'not', 'you', 'she', 'her', 'him', 'his', 'was', 'are', 'had', 'has', 'did', 'too', 'all', 'any', 'out', 'one', 'two', 'its', 'our', 'who', 'how', 'why', 'now', 'yet', 'off', 'own', 'got', 'get', 'let', 'may', 'can', 'way', 'new', 'old', 'saw', 'see', 'say', 'put', 'set', 'use', 'try', 'ask']);
const closeStem = w => w.length <= 4 && /ie[ds]$/.test(w) ? w.slice(0, -1) : /ying$/.test(w) && w.length <= 6 ? `${w.slice(0, -4)}ie` : w.length > 5 ? w.replace(/(?:ing|ed|es|s)$/, '') : w.length > 3 ? w.replace(/(?<!s)s$/, '') : w;
const closeWords = t => new Set((String(t ?? '').toLowerCase().match(/[a-z]{3,}/g) ?? []).filter(w => !STOP.has(w) && !SHORT_STOP.has(w)).map(closeStem));
// closingsOf(list): Map "i|who|k" of each open reason -> { at, kind, by } for the reply that closed it. Only a reason
// whose words match (a quarter of the shorter one's words in common, with that reason or what would settle it) closes.
export function closingsOf(list = []) {
    const closed = new Map(), open = { c: [], u: [] };
    list.forEach((x, i) => { const r = x.s?.sd?.r; if (!r) return; for (const who of ['c', 'u']) for (const [k, y] of Object.entries(r[who] ?? {})) {
        if (y.life === 'u') { open[who].push({ i, k, words: closeWords(`${y.why} ${y.until}`) }); continue; }
        if (!CLOSING.has(y.life) || !open[who].length) continue;
        const words = closeWords(y.why);
        let best = null, score = 0;
        for (const o of open[who]) { const sc = overlap(words, o.words) + (o.k === k ? 0.05 : 0); if (sc > score) { best = o; score = sc; } }
        // 4.10.2: no guessing. A closing whose words match no open reason closes nothing (it used to close the newest
        // open one on its dial, so a hug [resolved] could quietly settle the lie about Thursday).
        if (!best || score < 0.25) continue;
        open[who] = open[who].filter(o => o !== best);
        closed.set(`${best.i}|${who}|${best.k}`, { at: i, kind: y.life, by: y.why });
    } });
    return closed;
}
export function computeSides(bond, list = [], cap = 10, opts = {}) {
    const sides = cleanSides(bond?.sides, bond?.base), v = { c: { ...sides.base.c }, u: { ...sides.base.u } }, recent = { c: zero(), u: zero() };
    for (const who of ['c', 'u']) for (const [k, a] of Object.entries(sides.set[who])) v[who][k] = a.v;
    const tail = Math.max(0, list.length - 6), half = LIFE_HALF[bond?.pace] ?? LIFE_HALF.steady, last = list.length - 1;
    // Where each open reason was settled: index of the resolving reply, per side and dial (first [resolved] after it).
    // 4.9.1: the reason that closes is the one it is about (the most words in common with its reason or with what
    // would settle it, on any of that person's dials: returning the ring settles the stolen ring, not the Thursday
    // lie). 4.10.2: when nothing matches, nothing closes. Never simply the oldest or the newest.
    const closedAt = closingsOf(list);
    // A reason that repeats a recent one on the same side and dial (the same words, a few replies on) counts for a
    // quarter: Claude echoing the notes, or the same thing happening again, which wears thinner each time.
    const seen = { c: {}, u: {} }, echo = new Set();
    list.forEach((x, i) => { const r = x.s?.sd?.r; if (!r) return; for (const who of ['c', 'u']) for (const [k, y] of Object.entries(r[who] ?? {})) {
        const words = reasonWords(y.why); if (!words.size) continue;
        const prev = (seen[who][k] ??= []);
        // 4.9.1: "again", "another", "a second time" means a new instance of the same kind of thing (the line is asked
        // to say so), which counts in full: betrayals and dependability both add up. Without it, it's an echo.
        if (!AGAIN.test(y.why) && prev.some(p => i - p.i <= 8 && overlap(words, p.words) >= 0.5)) echo.add(`${i}|${who}|${k}`);
        prev.push({ i, words });
    } });
    list.forEach((x, i) => {
        const sd = x.s?.sd;
        const steps = { c: sd?.c ?? (sd ? null : fromMeters(x.s ?? {})), u: sides.user === 'steer' ? null : sd?.u ?? null };
        for (const who of ['c', 'u']) {
            const st = steps[who]; if (!st) continue;
            const rs = sd?.r ? sd.r[who] ?? {} : null;
            for (const k of DIALS) {
                const a = sides.set[who][k]; if (a && Number.isFinite(x.pos) && x.pos <= a.pos) continue;
                const raw = Number(st[k]) || 0, v5 = Boolean(x.s?.v5);
                let d = clamp(raw, -cap, cap); if (!d) continue;
                if (rs) {
                    let life = rs[k]?.life || (v5 ? v5Life(raw, x.s?.major) : defaultLife(d, x.s?.major)), age = last - i;
                    let keep = 1;
                    if (life === 'u' && closedAt.has(`${i}|${who}|${k}`)) {
                        const c = closedAt.get(`${i}|${who}|${k}`);
                        // Resolved fades to what it leaves behind; forgiven keeps half for good; accepted keeps three quarters.
                        if (c.kind === 'fg') { life = 'l'; keep = 0.5; } else if (c.kind === 'ac') { life = 'l'; keep = 0.75; } else { life = 'p'; age = last - c.at; }
                    }
                    if (life === 'e' || life === 'b') life = 'p';
                    d *= keep * stepWeight(life, age, half, opts.settled, v5 ? V5_RESIDUE : RESIDUE) * (echo.has(`${i}|${who}|${k}`) ? 0.25 : 1);
                }
                if (v5) d *= v5Room(k, v[who][k], d);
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
    d: [[80, 'aching desire'], [55, 'wants'], [30, 'drawn'], [12, 'a little interest'], [-11, ''], [-40, 'put off'], [-70, 'turned off'], [-101, 'repelled']],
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

// 5.1.8: Mind shapes how a person's side of the bond moves (Moodweaver 5 report steps only). Code decides the size of
// the step, never what anyone feels: an anxious attachment takes closeness and its loss harder, an avoidant one warms
// slowly, a paranoid mind is slow to trust and quick to stop. [ids, { dial+: up factor, dial-: down factor }]. A row
// counts from 41 and in full from 81; several rows multiply.
const MIND_SIDES = [
    [['anxious_attachment', 'abandonment_dread', 'borderline', 'limerence'], { 'a+': 1.3, 'a-': 1.3, 't-': 1.3, 'x+': 1.2 }],
    [['avoidant_attachment', 'schizoid', 'moves_away'], { 'a+': 0.7, 'd+': 0.85 }],
    [['fearful_avoidant'], { 'a+': 1.1, 'x+': 1.3, 'a-': 1.2 }],
    [['paranoid_personality', 'persecution_complex', 'hypervigilant', 'complex_ptsd', 'persecutory_delusion'], { 't+': 0.6, 't-': 1.4 }],
    [['dependent_personality', 'stockholm_syndrome', 'fawns', 'cinderella_complex', 'ophelia_complex'], { 'a+': 1.3, 't+': 1.2 }],
    [['psychopathic'], { 'a+': 0.6, 'x+': 0.5 }],
    [['idealise_devalue'], { 'g+': 1.4, 'g-': 1.4 }],
    [['secure_attachment', 'good_boundaries'], { 'a-': 0.8, 't-': 0.8 }],
    [['traumatised', 'ptsd'], { 'x+': 1.3, 't+': 0.8 }],
];
export function mindSideScale(moods = {}) {
    const out = {};
    for (const [ids, f] of MIND_SIDES) {
        const v = Math.max(0, ...ids.map(id => Number(moods?.[id]) || 0)); if (v < 41) continue;
        const w = Math.min(1, (v - 40) / 40);
        for (const [k, m] of Object.entries(f)) out[k] = (out[k] ?? 1) * (1 + (m - 1) * w);
    }
    return out;
}
export const scaleStep = (steps, scale) => Object.fromEntries(Object.entries(steps ?? {}).map(([k, d]) => [k, Math.round(d * (scale[`${k}${d >= 0 ? '+' : '-'}`] ?? 1))]));
// A Mind-scaled step keeps the lifespan its reported size earned: a strong step stays lasting even when a paranoid
// character's trust only moves 9 for it, and an everyday step stays passing even when it grows to 10.
export function scaleSide(sd, who, scale) {
    if (!sd?.[who] || !Object.keys(scale ?? {}).length) return;
    const r = sd.r?.[who] ?? {};
    for (const [k, d] of Object.entries(sd[who])) if (r[k] && !r[k].life) r[k] = { ...r[k], life: v5Life(d) };
    sd[who] = scaleStep(sd[who], scale);
}
