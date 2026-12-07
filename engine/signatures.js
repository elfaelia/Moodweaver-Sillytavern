// 4.9.0 signatures, 4.9.1 rebuilt on meaning and direction. Each named dynamic is checked against what is actually
// known about the pair, not only the meters. The same numbers can be a steamy affair or a Stockholm turn; what tells
// them apart is who is held, whose feelings came from what, who seeks whose approval, which way power runs.
//
// What a dynamic needs is read from its own description (n and u filled with markers, so the direction is kept:
// "N holds the keys and U has started to need N" means U is held and U's attachment is the point), not from words
// in its name: "Kept out of it" is about keeping someone away from the drugs, not captivity.
//   gate   ruled out only when what it rests on is known to be ABSENT for the person it's about (null = not known yet)
//   lean   fits and against, added to the score in rankDynamics (engine/bond.js); the scene, meters and story decide.
// Evidence is per event (one reply counts once, however many dials it moved), weighed by lifespan and whether it was
// settled since, and kept per person and per feeling: attachment born of care is not fear born of a threat.
import { recurring } from './recurring.js';
import { originsOfText } from './origins.js';
import { tieOf, powerKinds } from './freedom.js';

const OTHER = { c: 'u', u: 'c' };
const HELD_FACTS = ['captive', 'committed', 'ward_of_someone'];
// events: [{ i, who: 'c'|'u', d: { k: step }, why: { k: text }, w: weight 0..1 }] (one per reply and side that has
// reasons; w from lifespan and settling, app/replies.js). stays: { c: [...], u: [...] } oldest first. facts: { c, u }.
// need: { c, u } attachment now (the same numbers the page shows). Returns the profile, per person where it matters.
export function pairSignals({ events = [], steps = [], stays = {}, facts = {}, secrets = [], roles = [], ties = {}, need = {} } = {}) {
    const o = { c: {}, u: {} }, oa = { c: {}, u: {} }, ox = { c: {}, u: {} };
    const add = (m, k, w) => { m[k] = Math.round(((m[k] ?? 0) + w) * 100) / 100; };
    for (const e of events) {
        const kinds = new Set(Object.values(e.why ?? {}).flatMap(originsOfText));
        for (const k of kinds) add(o[e.who], k, e.w);
        // Where this person's attachment or desire came from, and where their fear came from: kept apart.
        const up = new Set(Object.entries(e.why ?? {}).filter(([dk]) => (dk === 'a' || dk === 'd') && (e.d?.[dk] ?? 0) > 0).flatMap(([, t]) => originsOfText(t)));
        for (const k of up) add(oa[e.who], k, e.w);
        const fear = new Set(Object.entries(e.why ?? {}).filter(([dk]) => dk === 'x' && (e.d?.x ?? 0) > 0).flatMap(([, t]) => originsOfText(t)));
        for (const k of fear) add(ox[e.who], k, e.w);
    }
    // Held, per person: by fact, by what the story last said keeps them (only since a release), by recent captivity.
    // Choosing it once says nothing about now; one person being free says nothing about the other.
    const held = { c: null, u: null };
    for (const w of ['c', 'u']) {
        const list = stays[w] ?? [], lastFree = list.findLastIndex(s => s.free), since = list.slice(lastFree + 1), last = since.at(-1);
        const f = facts[w] ?? {}, kind = last ? tieOf(last.why)?.[2] : '';
        if (HELD_FACTS.some(id => f[id] > 0) || kind === 'held' || last?.choice === 'trapped' || last?.can === 'cant') held[w] = true;
        else if (lastFree >= 0 && !since.length) held[w] = false;
        else if (last && last.can === 'can') held[w] = false;
        else if ((o[w].captivity ?? 0) >= 1.5 && lastFree < 0) held[w] = true;
    }
    const hiddenText = [...secrets, ...events.flatMap(e => Object.values(e.why ?? {}))].some(t => /\b(affair|sleeping with|seeing (him|her|each other)|mistress|lover|behind (his|her) (wife|husband)'?s? back|cheat)/i.test(t));
    const married = Object.keys(ties).some(id => /marri|spouse|wife|husband/.test(id) && ties[id] > 0) || secrets.some(t => /\b(his|her) (wife|husband)\b/i.test(t));
    const work = roles.some(id => /boss|employ|assistant|secretary|colleague|mentor|teacher|professor|student/.test(id)) || Object.values(stays).flat().some(s => tieOf(s.why)?.[0] === 'work');
    const clinic = roles.some(id => /doctor|patient|nurse|therap|psych|subject|research/.test(id));
    const pats = recurring(steps, { now: steps.at(-1)?.i ?? 0 }).filter(x => x.state !== 'fading');
    return { o, oa, ox, held, hidden: hiddenText ? true : null, married, work, clinic, pats, need: { c: need.c ?? 0, u: need.u ?? 0 }, n: steps.length };
}
const pat = (sg, id, who) => sg.pats.some(x => x.id.split(':')[0] === id && (!who || !x.who || x.who === who));

// Read a description for what it rests on. The markers stand for the character (N) and the player (U).
const N = 'Nq', U = 'Uq';
function needsOf(row) {
    let text = '';
    try { text = typeof row[2] === 'function' ? String(row[2](N, U)) : String(row[2] ?? ''); } catch { text = ''; }
    const t = `${row[0]} . ${text}`, has = rx => rx.test(t);
    const who = (rxU, rxN) => rxU.test(t) ? 'u' : rxN.test(t) ? 'c' : '';
    const out = {};
    // Captivity: locks, keys held over someone, confinement, a cage, a gate, escape. Who is held is the one the lock is on.
    // Locks mean a locked door or room, not a locked face or file; keys are the keys someone holds over another,
    // not a spare key to a second home; "not a cage" is the opposite. "Can't leave X" alone is attachment, not walls.
    const tc = t.replace(/\b(not (a|the) cage|a locked door within reach)\b/gi, '');
    if (/\b(locked (door|room|in|up|away)|lock(s|ed)? (\w+ )?(in|up)\b|holds? the keys?|cage|confine|captiv|captor|in a cell|imprison|prisoner|kidnap|warden|escape|the gate|won'?t let \w+ (go|leave)|abduct|quarantin)/i.test(tc) || row[3] === 'captor')
        out.held = who(new RegExp(`(keeps ${U}\\b|holds ${U}\\b|${U}'?s? (confinement|cage|cell|escape)|${U} (can'?t|cannot) leave|${U} (is|stays) (locked|kept|held)|${N} holds the keys?|takes ${U}\\b(?!'s)|kept ${U})`, 'i'),
            new RegExp(`(keeps ${N}\\b|holds ${N}\\b|${N}'?s? (confinement|cage|cell|escape)|${N} (can'?t|cannot) leave|${U} holds the keys?|takes ${N}\\b(?!'s)|${N} has nowhere)`, 'i')) || 'u';
    // Attachment growing out of being held or depended on (needing the one who holds the keys).
    if (out.held && has(/\b(need|depend|waiting for|attach|love|cling|footsteps|only comfort|grateful|seeking)/i)) out.bondFromHeld = out.held;
    // Approval: who works for whose approval, and who withholds it.
    if (has(/\b(approval|praise|proud|earn)/i)) out.seeker = who(new RegExp(`(${U} (works?|seeks?|seeking|wants?|craves?|begs?)[^.]{0,40}(approval|praise)|${N} makes ${U} work|${N}'s approval|for ${N}'s (praise|approval)|praise from ${N})`, 'i'), new RegExp(`(${N} (works?|seeks?|seeking|wants?|craves?|begs?)[^.]{0,40}(approval|praise)|${U} makes ${N} work|${U}'s approval|for ${U}'s (praise|approval))`, 'i'));
    // The one in charge being steered or held by the other (power one way, sway the other).
    if (has(new RegExp(`(${U} (has learned to )?holds? ${N}\\b|${U} holds the strings|${N} gives in|would let go|${U} (steers?|softens?)|wrapped around|on a leash)`, 'i'))) out.crossed = 'u';
    else if (has(new RegExp(`(${N} holds the strings|${U} gives in|${N} (steers?|softens?) ${U})`, 'i'))) out.crossed = 'c';
    // Hurt and comfort from the same person, in rounds.
    if (has(/(then tenderness|then sorry|only comfort|\bround\b|cycle|hoover|sorry by morning|can'?t be together, can'?t be apart)/i)) out.cycle = who(new RegExp(`${N} hurts ${U}|${U} holding on`, 'i'), new RegExp(`${U} hurts ${N}|${N} holding on`, 'i')) || 'u';
    // Hidden from someone: affairs and secret lovers (not secrets in general).
    if (has(/\b(affair|mistress|wife|husband|married|behind \w+'?s? back|can'?t be seen|cheat)/i)) out.hidden = true;
    // What keeps happening, by what the description says the relationship does.
    if (has(/\b(chase|pursu|reaches?|pulls? (back|away)|hard to get|waiting to be chosen|at (a|arm'?s) (polite|friendly|length|distance)|distance on purpose)/i)) out.pursuit = true;
    if (has(/\b(ritual|every (night|morning|evening|day|week)|at six|routine|clockwork|the same (table|chair|song|time))/i)) out.ritual = true;
    if (has(/\b(further|escalat|over the line|spiral|worse each)/i)) out.further = true;
    if (has(/\b(mend|thaw|earn(ing)? (it|trust) back|second chance|making up|made up|learning each other)/i)) out.mend = true;
    if (has(/\b(drift(ing|ed)? apart|fading|stale|estrang|cooling|grown apart)/i)) out.cool = true;
    if (has(/\b(depend|provid|pays\b|debt|owes?\b|supplier|nowhere else)/i)) out.need = true;
    return out;
}
const cache = new Map();
export const signatureNeeds = row => { const k = row[0]; if (!cache.has(k)) cache.set(k, needsOf(row)); return cache.get(k); };

// sigScore(row, sg, d): { ok, lean (-1..1), signs }. d: the meters the dynamic was tested on (control p, pull l), so
// power here is the same power the page and the note show.
export function sigScore(row, sg, d = {}) {
    if (!sg || !row) return { ok: true, lean: 0, signs: [] };
    const need = signatureNeeds(row), signs = [];
    let lean = 0;
    const pk = powerKinds({ p: d.p ?? 0, l: d.l ?? 0, needC: sg.need.c, needU: sg.need.u });
    const power = pk.circumstance === 'char' ? 'c' : pk.circumstance === 'user' ? 'u' : '', sway = pk.sway === 'char' ? 'c' : pk.sway === 'user' ? 'u' : '';
    if (need.held) {
        const h = sg.held[need.held];
        if (h === false) return { ok: false, lean: -1, signs: [] };
        if (h === true) { lean += 0.4; signs.push('someone is held'); } else lean -= 0.25;
        if (need.bondFromHeld) {
            const from = sg.oa[need.bondFromHeld] ?? {}, w = (from.captivity ?? 0) + (from.dependence ?? 0) + (from.protection ?? 0) + (from.care ?? 0) * 0.5;
            if (h === true && w >= 1) { lean += 0.5; signs.push('attachment grown out of it'); } else if (h === true) lean -= 0.2;
        }
    }
    if (need.seeker) {
        const mine = sg.o[need.seeker]?.approval ?? 0, theirs = sg.o[OTHER[need.seeker]]?.approval ?? 0, giver = OTHER[need.seeker];
        if (mine > 0 && mine >= theirs) { lean += 0.4; signs.push('wanting the other\u2019s approval'); }
        else if (theirs > mine) lean -= 0.5;   // the approval runs the other way
        if (power && power === giver) lean += 0.2; else if (power && power === need.seeker) lean -= 0.3;
    }
    if (need.crossed) {
        if (power && sway === need.crossed && power !== sway) { lean += 0.7; signs.push('the one in charge is held another way'); }
        else if (sway && sway !== need.crossed) lean -= 0.3;
    }
    if (need.cycle) {
        const s = need.cycle, harm = (sg.o[s]?.harm ?? 0) + (sg.o[s]?.threat ?? 0);
        if (pat(sg, 'mend', s) && harm > 0) { lean += 0.8; signs.push('hurt, then mending, again'); }
        else if (harm === 0 && sg.n >= 12) lean -= 0.4;
    }
    if (need.hidden) { if (sg.hidden) { lean += 0.6; signs.push('kept hidden'); } else if (sg.married) { lean += 0.3; signs.push('one of them is married'); } }
    if (need.pursuit && (pat(sg, 'pursue') || pat(sg, 'pushpull'))) { lean += 0.6; signs.push(pat(sg, 'pushpull') ? 'push and pull' : 'one reaches, the other pulls back'); }
    if (need.ritual && pat(sg, 'ritual')) { lean += 0.6; signs.push('small rituals'); }
    if (need.further && pat(sg, 'further')) { lean += 0.6; signs.push('each round goes further'); }
    if (need.mend && (pat(sg, 'thaw') || pat(sg, 'mend'))) { lean += 0.5; signs.push(pat(sg, 'thaw') ? 'warming a little at a time' : 'hurt, then mending'); }
    if (need.cool && pat(sg, 'cool')) { lean += 0.5; signs.push('cooling a little at a time'); }
    if (need.need && ((sg.o.c.dependence ?? 0) + (sg.o.u.dependence ?? 0)) > 0) { lean += 0.3; signs.push('need behind the feelings'); }
    // Group leans, small: toxic with no harm anywhere and plenty of care, tender ones where it all came from harm.
    const harmAll = ['c', 'u'].reduce((t, w) => t + (sg.o[w].harm ?? 0) + (sg.o[w].threat ?? 0), 0), careAll = ['c', 'u'].reduce((t, w) => t + (sg.o[w].care ?? 0) + (sg.o[w].repair ?? 0), 0);
    if (row[3] === 'toxic') { if (harmAll > 0) { lean += Math.min(0.4, harmAll / 6); signs.push('hurt behind the feelings'); } else if (careAll >= 4 && sg.n >= 12) lean -= 0.3; }
    if ((row[3] === 'romance' || row[3] === 'allies') && harmAll >= 3 && careAll <= 0.5) lean -= 0.25;
    if (row[3] === 'clinic') lean += sg.clinic ? 0.4 : sg.n >= 12 ? -0.2 : 0;
    if (row[3] === 'power' && power) lean += 0.15;
    return { ok: true, lean: Math.max(-1, Math.min(1, lean)), signs: [...new Set(signs)] };
}
export const SIG_WEIGHT = 0.6;
