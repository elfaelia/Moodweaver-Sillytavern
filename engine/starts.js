// 3.13.15: where two people start. A new chat used to begin every pair at nothing (strangers), so a story where they
// have years behind them played them as if they'd just met, and the only way to move a side was to pin it. A start
// sets both sides' five dials and the old meters at once, as where they stand NOW: the story moves them from there.
// It's picked by a tap (Bond \u203a Us \u203a Where they stand), or found on its own in a fresh chat from who they are to each
// other (Bond \u203a Dynamics roles), the card, your persona and lorebook entries that name the two of them.
// Data and pure functions.
import { clamp } from './util.js';

// [id, label, char side, player side, old meters { f, r, t, p }, history line for the note (n: char, u: player)].
// Dials: d desire, a attach, g regard, t trust, x fear (see engine/sides.js). Where both sides are the same, c is u.
const same = s => [s, s];
export const STARTS = [
    ['strangers', 'Just met', ...same({ d: 0, a: 0, g: 0, t: 0, x: 0 }), { f: 0, r: 0, t: 0 }, null],
    ['know', 'Know each other', ...same({ d: 0, a: 15, g: 15, t: 15, x: 0 }), { f: 20, r: 0, t: 15 },
        (n, u) => `${n} and ${u} already know each other and have for a while; they meet as people with a past, not as strangers`],
    ['friends', 'Friends', ...same({ d: 0, a: 40, g: 35, t: 45, x: 0 }), { f: 50, r: 0, t: 45 },
        (n, u) => `${n} and ${u} have been friends for some time, with years of small history between them`],
    ['close', 'Close', ...same({ d: 0, a: 65, g: 55, t: 70, x: 0 }), { f: 80, r: 0, t: 70 },
        (n, u) => `${n} and ${u} are as close as two people get: shared history, shorthand and old jokes`],
    ['spark', 'Something there', ...same({ d: 40, a: 20, g: 25, t: 15, x: 0 }), { f: 20, r: 30, t: 15 },
        (n, u) => `${n} and ${u} already know each other, and there has been an attraction or tension between them for a while that neither has said out loud`],
    ['lovers', 'Lovers', ...same({ d: 65, a: 65, g: 45, t: 50, x: 0 }), { f: 45, r: 65, t: 50 },
        (n, u) => `${n} and ${u} are already lovers; they know each other's bodies, habits and tells, and nothing between them is new`],
    ['affair', 'Affair', ...same({ d: 75, a: 55, g: 35, t: 35, x: 0 }), { f: 30, r: 65, t: 35 },
        (n, u) => `${n} and ${u} have already been having an affair for some time; they know each other's bodies and habits, and they want this`],
    ['married', 'Married', ...same({ d: 40, a: 70, g: 40, t: 55, x: 0 }), { f: 50, r: 50, t: 55 },
        (n, u) => `${n} and ${u} have a long shared life behind them, with its routines and old arguments`],
    ['exes', 'Exes', ...same({ d: 30, a: 30, g: -10, t: -25, x: 0 }), { f: -10, r: 15, t: -25 },
        (n, u) => `${n} and ${u} used to be together; the history is still there, and so is how it ended`],
    ['family', 'Family', ...same({ d: 0, a: 55, g: 35, t: 50, x: 0 }), { f: 55, r: 0, t: 50 },
        (n, u) => `${n} and ${u} are family and have known each other all their lives`],
    ['rivals', 'Rivals', ...same({ d: 10, a: 0, g: 20, t: -35, x: 0 }), { f: -30, r: 0, t: -35 },
        (n, u) => `${n} and ${u} have been rivals for a long time and know exactly where to push`],
    ['enemies', 'Enemies', ...same({ d: 0, a: -40, g: -45, t: -70, x: 20 }), { f: -70, r: 0, t: -70 },
        (n, u) => `${n} and ${u} have a long, bad history and are enemies already`],
    ['captive', 'Captive', { d: 40, a: 30, g: -10, t: -30, x: 0 }, { d: -10, a: -10, g: -20, t: -60, x: 55 }, { f: -20, r: 0, t: -40, p: 60 },
        (n, u) => `${n} has been holding ${u} for some time already; neither of them is new to this`],
].map(([id, label, c, u, m, history]) => ({ id, label, c, u, m, history }));
export const START_BY_ID = Object.fromEntries(STARTS.map(s => [s.id, s]));

// Who they are to each other (data/catalogue/roles.js ids) \u2192 a start. Strongest first: one role decides it.
const ROLE_START = [
    ['captive', ['captor', 'hostage', 'warden', 'owner']],
    ['affair', ['affair', 'married_away']],
    ['married', ['married', 'arranged', 'convenience']],
    ['lovers', ['engaged', 'dating', 'secret_couple', 'hidden_from_family', 'forbidden', 'enemies_public', 'childhood_sweethearts', 'kept', 'killer_couple', 'betrothed', 'fake']],
    ['exes', ['exes']],
    ['family', ['parent', 'stepparent', 'sibling', 'stepsibling', 'twins', 'uncle', 'cousins', 'guardian', 'godparent', 'parent_in_law', 'sibling_in_law', 'raised_together']],
    ['close', ['best_friends', 'childhood_friends', 'partners_crime', 'comrades']],
    ['enemies', ['enemies', 'hunter', 'hired_to_kill', 'blackmail']],
    ['rivals', ['rivals', 'cop_crook', 'detective']],
    ['friends', ['roommates', 'bandmates', 'partners_force', 'business_partners']],
    ['know', ['boss', 'secretary', 'housekeeper', 'servant', 'teacher', 'professor', 'tutor', 'supervisor', 'teaching_assistant', 'mentor', 'patron', 'master_apprentice',
        'coach', 'colleagues', 'landlord', 'photographer', 'muse', 'doctor', 'psychiatrist', 'therapist', 'nurse', 'scientist', 'carer', 'dealer', 'cult', 'handler', 'bodyguard',
        'debtor', 'informant', 'enforcer', 'accomplice', 'priest', 'pastor', 'lord', 'neighbours', 'friends_sibling', 'friends_parent', 'friends_partner', 'siblings_ex']],
    ['strangers', ['strangers', 'star_fan']],
];
export function startFromRoles(ids = []) {
    const have = new Set(ids);
    for (const [start, list] of ROLE_START) { const hit = list.find(id => have.has(id)); if (hit) return { id: start, role: hit }; }
    return null;
}

// Words in a card, persona or lorebook entry, read only in sentences that name the other person. Strongest first.
const TEXT_START = [
    ['captive', /\b(captive|kidnapp\w*|abduct\w*|held (?:prisoner|captive)|keeps? (?:him|her|them) locked|locked (?:up|away) by)\b/],
    ['affair', /\b(affair|mistress|his other woman|her other man|cheat\w* (?:on|with)|seeing (?:him|her) behind)\b/],
    ['married', /\b(married|wife|husband|spouse)\b/],
    ['lovers', /\b(lovers?|girlfriend|boyfriend|dating|in love|sleeping together|sleeps with|fianc[e\u00e9]e?|engaged)\b/],
    ['exes', /\b(ex|ex-\w+|used to date|broke up|former (?:lover|partner|girlfriend|boyfriend))\b/],
    ['family', /\b(brother|sister|father|mother|daughter|son|cousin|uncle|aunt|niece|nephew|stepbrother|stepsister)\b/],
    ['close', /\b(best friends?|childhood friends?|grew up together|closest friend)\b/],
    ['enemies', /\b(enem(?:y|ies)|nemesis|hates? (?:him|her|them)|despises?)\b/],
    ['rivals', /\b(rivals?|rivalry)\b/],
    ['friends', /\b(friends?|friendship)\b/],
    ['know', /\b(known each other|knows? (?:him|her|them) (?:well|from)|for years|years ago|old acquaintance|colleagues?|co-?workers?|neighbou?rs?|patient|regular|met (?:years|months|long) ago)\b/],
];
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 4.0.8: every part of the name but a title, as one alternation ("Doctor Easterman" is found as "Easterman"; it used to
// look only for "Doctor"). first() keeps its old name; it now returns that alternation, ready for a RegExp.
const TITLES = new Set(['doctor', 'dr', 'dr.', 'mr', 'mr.', 'mrs', 'mrs.', 'miss', 'ms', 'ms.', 'professor', 'prof', 'sir', 'lady', 'lord', 'captain', 'father', 'sister', 'nurse', 'detective', 'officer', 'agent', 'the']);
const first = s => { const parts = String(s ?? '').trim().split(/\s+/).filter(p => p.length >= 2 && !TITLES.has(p.toLowerCase())); return parts.length ? `(?:${parts.map(esc).join('|')})` : ''; };
// text: card + persona + lore; names: the two first names. Returns { id, said } (the sentence it came from) or null.
export function startFromText(text, n, u) {
    const a = first(n), b = first(u); if (!a || !b) return null;
    const both = new RegExp(`\\b${a}\\b[\\s\\S]*\\b${b}\\b|\\b${b}\\b[\\s\\S]*\\b${a}\\b`, 'i'), either = new RegExp(`\\b(?:${a}|${b})(?:'s|\u2019s)?\\b`, 'i');
    // Sentences naming both first; a sentence naming just one only counts where the text is about the other (a card's
    // "Lamb is his mistress" in Easterman's card names only Lamb).
    const sentences = String(text ?? '').replace(/\{\{user\}\}/gi, String(u ?? '')).split(/(?<=[.!?])\s+|\n+/).filter(s => s.length >= 8 && s.length <= 400);
    for (const pass of [s => both.test(s), s => either.test(s)]) {
        let best = null;
        for (const s of sentences.filter(pass)) {
            const low = s.toLowerCase(), i = TEXT_START.findIndex(([, re]) => re.test(low));
            if (i >= 0 && (!best || i < best.i)) best = { i, said: s.trim().slice(0, 140) };
        }
        if (best) return { id: TEXT_START[best.i][0], said: best.said };
    }
    return null;
}

// 4.0.8: how the player's character feels about the other one, from the persona and the intro ("Lamb is obsessed
// with him"). A start sets both sides alike (Captive made her afraid and distrustful even where her persona says she's
// obsessed with him), so a feeling stated in the player's own words sets their side over the start's guess.
const LEANS = [
    [/\b(?:obsess(?:ed|ion|ively)? (?:with|over)|fixat(?:ed|es) on|besotted (?:with|by)|worships?|can'?t stop thinking about)\b/, { d: 60, a: 85, g: 50, t: 30, x: 0 }, 'obsessed'],
    [/\b(?:in love with|loves?|adores?|devoted to|head over heels for)\b/, { d: 55, a: 70, g: 45, t: 40, x: 0 }, 'in love'],
    [/\b(?:crush on|infatuated with|drawn to|attracted to|has a thing for|wants? (?:him|her|them) badly)\b/, { d: 50, a: 40, g: 25, t: 15, x: 0 }, 'drawn'],
    [/\b(?:terrified of|afraid of|scared of|frightened of|fears?)\b/, { a: -10, t: -40, x: 60 }, 'afraid'],
    [/\b(?:hates?|loathes?|despises?|can'?t stand)\b/, { a: -20, g: -50, t: -50 }, 'hates'],
];
// text: persona and intro; u: the player's character, n: the other one. Returns { side, said, word } or null. A
// sentence counts where it names the player's character (or comes from the persona) and the feeling is aimed at the
// other one by name or by him / her / them within a few words.
export function leanFromText(text, n, u, personaText = '') {
    const a = first(n), b = first(u); if (!a || !b) return null;
    const aimed = re => new RegExp(`${re.source}[^.!?\\n]{0,30}?\\b(?:${a}|him|her|them)\\b`, 'i');
    const pick = (src, needU) => {
        const sentences = String(src ?? '').replace(/\{\{user\}\}/gi, String(u ?? '')).replace(/\{\{char\}\}/gi, String(n ?? '')).split(/(?<=[.!?])\s+|\n+/).filter(s => s.length >= 8 && s.length <= 400);
        for (const [re, side, word] of LEANS) for (const s of sentences) {
            const low = s.toLowerCase();
            if (needU && !new RegExp(`\\b${b}\\b`, 'i').test(s)) continue;
            if (new RegExp(`\\b${a}\\b[^.!?]{0,40}${re.source}`, 'i').test(low) && !new RegExp(`\\b${b}\\b[^.!?]{0,40}${re.source}`, 'i').test(low)) continue;
            if (aimed(re).test(low)) return { side: { ...side }, said: s.trim().slice(0, 140), word };
        }
        return null;
    };
    return pick(personaText, false) ?? pick(text, true);
}
// 4.1.1: the first reply's own read of where they stand ("already: affair; Lamb obsessed with him"). The words the
// hidden line is offered, and the start each one sets. Returns { id, word, rest } or null.
export const ALREADY_WORDS = 'just met, know each other, friends, close, something there, lovers, affair, married, exes, family, rivals, enemies, captive';
const ALREADY = [
    ['captive', /\b(captive|captor|prisoner|kidnapp\w*|held)\b/], ['affair', /\b(affair|cheating|mistress)\b/], ['married', /\b(married|spouses?)\b/],
    ['exes', /\b(exe?s|ex-\w+|former lovers)\b/], ['lovers', /\b(lovers?|together|couple|dating|in a relationship)\b/], ['family', /\b(family|siblings?|relatives?)\b/],
    ['enemies', /\b(enem(?:y|ies))\b/], ['rivals', /\b(rivals?)\b/], ['spark', /\b(something there|spark|tension|flirt\w*)\b/], ['close', /\b(close|best friends?)\b/],
    ['friends', /\b(friends?)\b/], ['know', /\b(know each other|acquaint\w*|colleagues?|known)\b/], ['strangers', /\b(just met|strangers?|never met)\b/],
];
export function startFromAlready(text) {
    const [head, ...more] = String(text ?? '').split(/;|\n/), low = head.toLowerCase().trim();
    if (!low) return null;
    const hit = ALREADY.find(([, re]) => re.test(low));
    return hit ? { id: hit[0], word: head.trim().slice(0, 40), rest: more.join(';').trim().slice(0, 140) } : null;
}
// The second half of that line ("Lamb obsessed with him"): the player's side, by the same five feelings as LEANS,
// without needing them aimed by name (the line is about the two of them already).
const LEAN_WORDS = [/\b(obsess\w*|fixat\w*|besotted|worships?)\b/, /\b(in love|loves?|adores?|devoted)\b/, /\b(crush|infatuat\w*|drawn|attract\w*|wants? (?:him|her|them))\b/,
    /\b(terrified|afraid|scared|frightened|fears?)\b/, /\b(hates?|loathes?|despises?)\b/];
export function leanFromWords(text) {
    const low = String(text ?? '').toLowerCase(); if (!low) return null;
    const i = LEAN_WORDS.findIndex(re => re.test(low)); if (i < 0) return null;
    const [, side, word] = LEANS[i];
    return { side: { ...side }, said: String(text).trim().slice(0, 140), word };
}
// Where each dial stands after a start: the values for both sides and the old meters.
export const startValues = id => { const s = START_BY_ID[id]; return s ? { c: { ...s.c }, u: { ...s.u }, m: { ...s.m } } : null; };
// The note's line about their past, for the first replies after a start (later the story itself carries it).
export const HISTORY_FOR = 30;
export function historyLine(start, n, u, now) {
    const s = START_BY_ID[start?.id]; if (!s?.history) return '';
    if (Number.isFinite(start.pos) && now - start.pos > HISTORY_FOR) return '';
    return s.history(n, u);
}
export const clampDial = (k, v) => clamp(Math.round(Number(v) || 0), k === 'x' ? 0 : -100, 100);

// Shared past and Knows about you (extra meters, only where switched on) follow the start too.
const PAST = { strangers: [0, 0], know: [30, 25], friends: [50, 45], close: [80, 70], spark: [30, 25], lovers: [60, 60], affair: [50, 55], married: [85, 80],
    exes: [70, 65], family: [90, 75], rivals: [50, 40], enemies: [60, 40], captive: [30, 50] };
// Sets where they stand now, both sides and the meters, as of the last reply in list (or the start of the chat).
// The story moves everything on from here; pins still hold. by: 'you' (a tap) or 'auto' (found in a fresh chat).
export function applyStart(bond, id, list = [], { by = 'you', why = '', setMeter, setMore } = {}) {
    const s = START_BY_ID[id]; if (!s) return false;
    const pos = list.at(-1)?.pos ?? -1, mark = side => Object.fromEntries(Object.entries(side).map(([k, v]) => [k, { v: clampDial(k, v), pos }]));
    for (const [k, v] of Object.entries(s.m)) setMeter?.(bond, k, v, list);
    bond.sides = { ...(bond.sides ?? {}), set: { c: mark(s.c), u: mark(s.u) } };
    const on = bond.more?.on ?? [], [hi, kn] = PAST[id] ?? [0, 0];
    if (on.includes('hi')) setMore?.(bond, 'hi', hi, list);
    if (on.includes('kn')) setMore?.(bond, 'kn', kn, list);
    bond.start = { id, by: by === 'auto' ? 'auto' : 'you', pos, why: String(why ?? '').slice(0, 160) };
    return true;
}
// 5: one side only, from a start's shape for that side (he's been in love for years, she only knows him). The other
// side and the meters stay where they are. bond.start notes which side was set how.
export function applyStartSide(bond, who, id, list = []) {
    const s = START_BY_ID[id]; if (!s || !['c', 'u'].includes(who)) return false;
    const pos = list.at(-1)?.pos ?? -1, sd = bond.sides ?? {}, set = { c: { ...(sd.set?.c ?? {}) }, u: { ...(sd.set?.u ?? {}) } };
    set[who] = Object.fromEntries(Object.entries(s[who]).map(([k, v]) => [k, { v: clampDial(k, v), pos }]));
    bond.sides = { ...sd, set };
    bond.start = { ...(bond.start ?? { id: 'strangers', pos }), by: 'you', sides: { ...(bond.start?.sides ?? {}), [who]: id } };
    return true;
}
// One dial, one side, one level up or down from where it is now, as of the last reply.
export function setDial(bond, who, k, v, list = []) {
    const pos = list.at(-1)?.pos ?? -1, sd = bond.sides ?? {}, set = { c: { ...(sd.set?.c ?? {}) }, u: { ...(sd.set?.u ?? {}) } };
    set[who][k] = { v: clampDial(k, v), pos };
    bond.sides = { ...sd, set };
    // A dial held with \u25c6 moves with the tap too, so the tap is never silently undone.
    if (sd.pins?.[who]?.[k] !== null && sd.pins?.[who]?.[k] !== undefined) bond.sides.pins = { ...sd.pins, [who]: { ...sd.pins[who], [k]: clampDial(k, v) } };
}
