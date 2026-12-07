// 4.9.0 signatures: each named dynamic is checked against what is actually known about the pair, not only the
// meters. The same numbers can be a steamy affair or a Stockholm turn; what tells them apart is the frame, whether
// anyone is held, where the feelings came from, what keeps happening and which way power runs.
//
// A signature is a mix of a few gates and strong leans, never a recipe:
//   gate   the dynamic is ruled out only when the profile says the thing it rests on is ABSENT (known false),
//          never when it is simply not known yet (null): "not held" is different from "nobody has said".
//   lean   fits and against, added to the dynamic's score in rankDynamics (engine/bond.js), so the story, the
//          scene and the meters still decide; a signature only moves the odds.
// The 841 keep their variety: signatures come from the dynamic's group and from what its own name says it is,
// so every row gets the signs that belong to it without 841 hand-written recipes.
import { recurring } from './recurring.js';
import { ORIGINS } from './origins.js';
import { tieOf } from './freedom.js';

const originsOf = texts => { const o = {}; for (const t of texts) { const k = ORIGINS.find(([, rx]) => rx.test(String(t).toLowerCase()))?.[0]; if (k) o[k] = (o[k] ?? 0) + 1; } return o; };
const HELD_FACTS = ['captive', 'committed', 'ward_of_someone'];
// pairSignals: the profile a signature is checked against. Everything is read from the chat (swipe-safe).
//   steps: [{ i, c, u, why }] (as engine/recurring.js). stays: { c: [...], u: [...] } (engine/freedom.js staysOf, oldest first).
//   facts: { c: { id: v }, u: {...} }. secrets: [text]. roles: [role ids]. ties: { id: v }. p control, l pull, need: { c, u }.
// Returns { held: true|false|null, heldWho: 'c'|'u'|'', hidden: true|false|null, married, work, clinic, harm, care,
//   need, secrets, desire, pats: Set of pattern ids (prefix only), crossed, power: 'c'|'u'|'', sway: 'c'|'u'|'' }.
export function pairSignals({ steps = [], stays = {}, facts = {}, secrets = [], roles = [], ties = {}, p = 0, l = 0, need = {} } = {}) {
    const whys = steps.flatMap(s => [...Object.values(s.why?.c ?? {}), ...Object.values(s.why?.u ?? {})]);
    const o = originsOf(whys);
    // Held: by fact, by the story's own word on what keeps them, or by how often captivity comes up in the reasons.
    let held = null, heldWho = '';
    for (const w of ['c', 'u']) {
        const last = (stays[w] ?? []).at(-1), f = facts[w] ?? {};
        const byFact = HELD_FACTS.some(id => f[id] > 0), kind = last && !last.free ? tieOf(last.why)?.[2] : '';
        if (byFact || kind === 'held' || last?.choice === 'trapped' || last?.can === 'cant') { held = true; heldWho = w; break; }
        if (last && (last.free || last.can === 'can' || (last.choice === 'chose' && kind !== 'held'))) held = held ?? false;
    }
    if (held !== true && (o.captivity ?? 0) >= 3) { held = true; }
    // Kept hidden: an affair or something like it, from secrets that name it or the story's own reasons.
    const hiddenText = [...secrets, ...whys].some(t => /\b(affair|sleeping with|seeing (him|her|each other)|mistress|lover|behind (his|her) (wife|husband)'?s? back|cheat)/i.test(t));
    const married = Object.keys(ties).some(id => /marri|spouse|wife|husband/.test(id) && ties[id] > 0) || [...secrets, ...whys].some(t => /\b(his|her) (wife|husband)\b/i.test(t));
    const hidden = hiddenText ? true : null;
    const work = roles.some(id => /boss|employ|assistant|secretary|colleague|mentor|teacher|professor|student/.test(id)) || Object.values(stays).flat().some(s => tieOf(s.why)?.[0] === 'work');
    const clinic = roles.some(id => /doctor|patient|nurse|therap|psych|subject|research/.test(id));
    const pats = new Set(recurring(steps, { now: steps.at(-1)?.i ?? 0 }).filter(x => x.state !== 'fading').map(x => x.id.split(':')[0]));
    const power = Math.abs(p) >= 15 ? (p > 0 ? 'c' : 'u') : '', s = l * 0.6 + ((need.u ?? 0) - (need.c ?? 0)) * 0.4, sway = Math.abs(s) >= 12 ? (s > 0 ? 'c' : 'u') : '';
    return { held, heldWho, hidden, married, work, clinic, harm: (o.harm ?? 0) + (o.threat ?? 0), care: (o.care ?? 0) + (o.repair ?? 0) + (o['time together'] ?? 0),
        need: (o.dependence ?? 0) + (o.approval ?? 0), secrets: o.secrets ?? 0, desire: o.desire ?? 0, pats, power, sway, crossed: Boolean(power && sway && power !== sway), n: steps.length };
}

// Signature parts. Each: [test on the row (name, group), { gate?, fit?, against? }]; each part returns a number from
// the profile (fit and against 0..1) or, for gate, false when the dynamic is ruled out. They add up per row.
const has = (sg, id) => sg.pats.has(id);
const PARTS = [
    // Held: captivity dynamics rest on someone being held. Ruled out only when the story has said nobody is.
    [(n, g) => g === 'captor' || /\b(captiv|cage|kept|hostage|warden|cell\b|locked|quarantine|taken bride|stockholm|escape)/i.test(n),
        { gate: sg => sg.held !== false, fit: sg => sg.held ? 1 : 0, against: sg => sg.held === null ? 0.3 : 0, sign: sg => sg.held ? 'someone is held' : '' }],
    // Kept hidden: affairs and secret lovers.
    [n => /\b(affair|mistress|hidden one|can'?t be seen|under their noses|other woman|other man|cheat|forbidden|secret lover|behind)/i.test(n),
        { fit: sg => sg.hidden ? 1 : sg.married ? 0.5 : 0, against: sg => sg.hidden === false ? 1 : 0, sign: sg => sg.hidden ? 'kept hidden' : sg.married ? 'one of them is married' : '' }],
    // Cycles of hurt and making up.
    [(n, g) => /trauma bond|hoover|round again|cycle|sorry by morning|can'?t be together, can'?t be apart|honeymoon/i.test(n),
        { fit: sg => has(sg, 'mend') ? 1 : 0, against: sg => sg.harm === 0 && sg.n >= 12 ? 0.6 : 0, sign: sg => has(sg, 'mend') ? 'hurt, then mending, again' : '' }],
    // Toxic in general: harm in where feelings came from leans in; a long stretch with none leans out.
    [(n, g) => g === 'toxic',
        { fit: sg => Math.min(1, sg.harm / 4) * 0.6 + (has(sg, 'further') ? 0.3 : 0), against: sg => sg.harm === 0 && sg.care >= 6 ? 0.5 : 0, sign: sg => sg.harm ? 'hurt behind the feelings' : '' }],
    // Pursuit, push and pull.
    [n => /chase|pursu|push|pull|hard to get|wanting from a distance|waiting to be chosen|one-sided|thinks it'?s only them|will they/i.test(n),
        { fit: sg => has(sg, 'pursue') || has(sg, 'pushpull') ? 1 : 0, sign: sg => has(sg, 'pushpull') ? 'push and pull' : has(sg, 'pursue') ? 'one reaches, the other pulls back' : '' }],
    // Rituals, routines, domestic ease.
    [n => /ritual|dinner at six|clockwork|routine|domestic|comfortable|second home|every (night|morning)/i.test(n),
        { fit: sg => has(sg, 'ritual') ? 1 : 0, sign: sg => has(sg, 'ritual') ? 'small rituals' : '' }],
    // Mending and slow thaw; drifting and cooling.
    [n => /slow mend|mend|thaw|learning each other|second chance|earning (it|them) back|repair|making up|made up/i.test(n),
        { fit: sg => has(sg, 'thaw') ? 1 : has(sg, 'mend') ? 0.6 : 0, sign: sg => has(sg, 'thaw') ? 'warming a little at a time' : has(sg, 'mend') ? 'hurt, then mending' : '' }],
    [(n, g) => g === 'distance' || /drift|fading|gone stale|cold|estrang|ghost/i.test(n),
        { fit: sg => has(sg, 'cool') ? 0.8 : 0, against: sg => has(sg, 'thaw') ? 0.4 : 0, sign: sg => has(sg, 'cool') ? 'cooling a little at a time' : '' }],
    // Each round further.
    [n => /further|escalat|over the line|one line|spiral|deeper/i.test(n),
        { fit: sg => has(sg, 'further') ? 1 : 0, sign: sg => has(sg, 'further') ? 'each round goes further' : '' }],
    // Dependence and being kept.
    [n => /kept|provider|benefactor|sugar|owes|owed|debt|supplier|leaning on|only one who|nowhere else|dependen/i.test(n),
        { fit: sg => Math.min(1, sg.need / 3), sign: sg => sg.need ? 'need behind the feelings' : '' }],
    // The one in charge who needs the other: power running opposite ways.
    [n => /approval|soft touch|steering|strings|tables turned|wrapped|monster on a leash|defanged|brat|begging|beg\b|keeper would let go|defer/i.test(n),
        { fit: sg => sg.crossed ? 1 : 0, sign: sg => sg.crossed ? 'the one in charge needs the other' : '' }],
    // Plain power imbalance.
    [(n, g) => g === 'power',
        { fit: sg => sg.power ? 0.5 : 0, against: sg => !sg.power && !sg.sway && sg.n >= 12 ? 0.3 : 0, sign: sg => sg.power ? 'power over circumstances' : '' }],
    // Clinic and work frames.
    [(n, g) => g === 'clinic', { fit: sg => sg.clinic ? 1 : 0, against: sg => !sg.clinic && sg.n >= 12 ? 0.3 : 0, sign: sg => sg.clinic ? 'a clinical frame' : '' }],
    [n => /boss|assistant|office|secretary|colleague|professional|after hours|right hand|the trade/i.test(n), { fit: sg => sg.work ? 1 : 0, sign: sg => sg.work ? 'work between them' : '' }],
    // Secrets shared or kept.
    [(n, g) => g === 'secret', { fit: sg => Math.min(1, sg.secrets / 2) * 0.6 + (sg.hidden ? 0.4 : 0), sign: sg => sg.secrets || sg.hidden ? 'secrets between them' : '' }],
    // Tender ones lean away from a pair whose feelings mostly came from harm, without being ruled out (dark people can be tender).
    [(n, g) => g === 'romance' || g === 'allies', { fit: sg => Math.min(1, sg.care / 6) * 0.4, against: sg => sg.harm >= 4 && sg.care <= 1 ? 0.4 : 0, sign: sg => sg.care >= 3 ? 'care behind the feelings' : '' }],
];
const cache = new Map();
const partsOf = (name, group) => { const k = `${group}|${name}`; if (!cache.has(k)) cache.set(k, PARTS.filter(([t]) => t(name, group)).map(([, p]) => p)); return cache.get(k); };
// sigScore(name, group, sg): { ok, lean (-1..1), signs: [plain words that matched] }.
export function sigScore(name, group, sg) {
    if (!sg) return { ok: true, lean: 0, signs: [] };
    const parts = partsOf(name, group);
    if (!parts.length) return { ok: true, lean: 0, signs: [] };
    let lean = 0; const signs = [];
    for (const p of parts) {
        if (p.gate && p.gate(sg) === false) return { ok: false, lean: -1, signs: [] };
        lean += (p.fit?.(sg) ?? 0) - (p.against?.(sg) ?? 0);
        const s = p.sign?.(sg); if (s && !signs.includes(s)) signs.push(s);
    }
    return { ok: true, lean: Math.max(-1, Math.min(1, lean)), signs };
}
export const SIG_WEIGHT = 0.6;
