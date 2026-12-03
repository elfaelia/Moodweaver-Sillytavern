// Lorebook cast (2.0): when SillyTavern activates lorebook entries for a reply, the ones about a person (a short
// capitalised name as the entry's title or first key, written about with he/she/they) are offered on Scene as side
// characters. Their entry text is kept for this session so Read the card can read it for that person.
import { getCast, getStoryState, members, persist, playerName, target } from './chat.js';
import { relationsFromBoard } from '../engine/board.js';
import { BY_ID } from '../data/catalogue.js';
import { ctx, run } from './state.js';
import { settings } from './settings.js';

const NAME = /^[A-Z][A-Za-z'\u2019.-]{1,20}(?:\s[A-Z][A-Za-z'\u2019.-]{1,20}){0,2}$/;
const PERSON = /\b(he|she|his|her|him|they're|years old|aged? \d|born|wife|husband|mother|father|sister|brother|daughter|son)\b/i;
const NOT_PEOPLE = /\b(city|town|village|street|road|house|hospital|asylum|bar|club|church|school|company|corp|inc|ltd|hotel|motel|river|lake|island|county|state|war|era|rules?|setting|world|lore|faction|gang|family|kingdom|empire)\b/i;
const strip = s => String(s ?? '').replace(/\s*\(.*?\)\s*/g, ' ').trim();

// 2.5.0: every entry that fires is listed on Scene \u203a Lorebook, where you can say what it is: a Person (offered for
// the cast, its text read by Read the card), a Place (remembered, and when the story names it, its description tells
// the music what kind of place it is) or Other (left alone). Your choice is kept for that entry in every chat.
const PLACE_TEXT = /\b(?:is|was) (?:a|an|the) (?:[\w'-]+ ){0,4}(?:bar|pub|club|lounge|tavern|saloon|speakeasy|restaurant|diner|caf[e\u00e9]|hotel|motel|inn|house|mansion|manor|apartment|flat|town|city|village|street|school|academy|college|university|hospital|asylum|church|chapel|shop|store|office|warehouse|venue|theat(?:re|er)|park|island|estate|building|district|neighbo(?:u)?rhood)\b/i;
const PLACE_NAME = /\b(city|town|village|street|road|avenue|house|hospital|asylum|bar|pub|club|lounge|church|school|academy|college|hotel|motel|inn|diner|caf[e\u00e9]|restaurant|river|lake|island|county|park|estate|manor|district)\b/i;
// 2.5.2: a Setting entry (the world, the year, the town) sets the story's year for the music when the board has no
// date, and the Story period when none is set. Quiet entries are listed but never read for anything.
const SETTING_TEXT = /\b(setting|set in|takes place|the year|world|era|period|timeline|in the (?:early |mid |late )?(?:19|20)\d0s)\b/i;
const GROUP_NAME = /\b(friends|gang|crew|family|band|team|group|crowd|club|squad|clique|circle|society|siblings|brothers|sisters|cousins|roommates|coworkers|colleagues)\b/i;
const YEAR = /\b(1[89]\d\d|20\d\d)\b/;
const tags = () => { const s = settings(); s.loreTags ??= {}; s.lorePlaces ??= {}; return s; };
export const loreKey = name => String(name ?? '').trim().toLowerCase();
// What an entry looks like it is, before you say: a place, a person, or something else.
export function guessLore(name, text) {
    const head = String(text ?? '').slice(0, 500);
    if (GROUP_NAME.test(name) && groupMembers(name, text).length >= 2) return 'group';
    if (SETTING_TEXT.test(`${name} ${head}`) && YEAR.test(head)) return 'setting';
    if (PLACE_NAME.test(name) || PLACE_TEXT.test(head)) return 'place';
    if (NOT_PEOPLE.test(name)) return 'other';
    return NAME.test(name) && PERSON.test(head) ? 'person' : 'other';
}
export const loreKind = (name, text = '') => tags().loreTags[loreKey(name)] ?? guessLore(name, text);
// entries: what WORLD_INFO_ACTIVATED gives (an array of entry objects, or { entries }).
export function loreActivated(entries) {
    const list = Array.isArray(entries) ? entries : Array.isArray(entries?.entries) ? entries.entries : [];
    const people = new Map(run.lorePeople ?? []), active = new Map(run.loreActive ?? []), groups = new Map(run.loreGroups ?? []);
    for (const e of list) {
        const title = strip(e?.comment), first = strip(Array.isArray(e?.key) ? e.key[0] : String(e?.key ?? '').split(',')[0]);
        const name = (title || first).slice(0, 60), text = String(e?.content ?? '');
        if (!name || !text.trim()) continue;
        active.set(name, text.slice(0, 1500));
        // 3.2: entries Moodweaver saved (app/lore-save.js) are read back for their marked line only.
        if (/^Moodweaver:/i.test(title)) continue;
        const kind = loreKind(name, text);
        if (kind === 'quiet') continue;
        if (kind === 'group') { groups.set(name, groupMembers(name, text)); continue; }
        if (kind === 'setting') useSetting(name, text);
        if (kind === 'place') rememberPlace(name, e, text);
        const person = [title, first].find(x => NAME.test(x) && !NOT_PEOPLE.test(x));
        if (kind === 'person' && person) people.set(person, text.slice(0, 1500));
    }
    run.lorePeople = [...people].slice(-12); run.loreActive = [...active].slice(-20); run.loreGroups = [...groups].slice(-6);
}
// A place's names (title and keys) and the start of its description, kept so later replies can find it.
function rememberPlace(name, e, text) {
    const keys = [name, ...(Array.isArray(e?.key) ? e.key : String(e?.key ?? '').split(','))].map(strip).filter(k => k.length >= 3).slice(0, 6);
    tags().lorePlaces[loreKey(name)] = { name, keys: [...new Set(keys)], text: text.replace(/\s+/g, ' ').slice(0, 400) };
}
// You say what an entry is. A Person goes back on offer; a Place is remembered; Other is left alone.
export function setLoreKind(name, kind) {
    const s = tags(), k = loreKey(name), text = (run.loreActive ?? []).find(([n]) => loreKey(n) === k)?.[1] ?? '';
    s.loreTags[k] = kind;
    if (kind === 'place') rememberPlace(name, { key: [] }, text || s.lorePlaces[k]?.text || ''); else delete s.lorePlaces[k];
    if (kind === 'group' && text) run.loreGroups = [...new Map([...(run.loreGroups ?? []), [name, groupMembers(name, text)]])].slice(-6);
    else run.loreGroups = (run.loreGroups ?? []).filter(([n]) => loreKey(n) !== k);
    if (kind === 'setting' && text) useSetting(name, text); else if (s.loreYear?.name && loreKey(s.loreYear.name) === k) delete s.loreYear;
    if (kind === 'person' && text && NAME.test(name)) run.lorePeople = [...new Map([...(run.lorePeople ?? []), [name, text.slice(0, 1500)]])].slice(-12);
    else run.lorePeople = (run.lorePeople ?? []).filter(([n]) => loreKey(n) !== k);
    ctx().saveSettingsDebounced?.();
}
// The entries that fired lately, with what each is.
export const loreActive = () => (run.loreActive ?? []).map(([name, text]) => ({ name, text, kind: loreKind(name, text), set: Boolean(tags().loreTags[loreKey(name)]) }));
export const lorePlaces = () => Object.values(tags().lorePlaces);
// Story texts with each named lore place's description slipped in after the text that names it, so "at the Canary"
// reads as the jazz bar its entry describes.
export function withPlaces(texts = []) {
    const places = lorePlaces(); if (!places.length) return texts;
    return texts.flatMap(t => [t, ...places.filter(p => p.keys.some(k => new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(t))).map(p => p.text)]);
}
// People from active lore who aren't the character, the player or already in the cast.
export function lorePeople(ch) {
    const taken = [playerName(), ...members().map(m => m.name), ...getCast(ch).map(p => p.name)].map(x => String(x ?? '').toLowerCase());
    return (run.lorePeople ?? []).map(([name]) => name).filter(n => !taken.some(t => t === n.toLowerCase() || t.split(' ')[0] === n.toLowerCase().split(' ')[0]));
}
export const loreFor = name => (run.lorePeople ?? []).find(([n]) => n.toLowerCase() === String(name ?? '').toLowerCase())?.[1] ?? '';
export const clearLore = () => { run.lorePeople = []; };

// 2.5.2: Setting entries. The year is kept (Music reads it after your own Story year and the board's date); the
// decade, with America or Britain when the entry says so, turns on the matching Story period if none is on yet.
function useSetting(name, text) {
    const y = String(text).match(YEAR); if (!y) return;
    const year = Number(y[1]), s = tags();
    if (s.loreYear?.year !== year || s.loreYear?.name !== name) { s.loreYear = { year, name }; ctx().saveSettingsDebounced?.(); }
    const story = getStoryState(target()); if (!story) return;
    if (Object.entries(story.moods ?? {}).some(([id, v]) => v > 0 && BY_ID[id]?.category === 'era')) return;
    const decade = `era_${Math.floor(year / 10) * 10}s`, where = /\b(america|american|usa|u\.s\.|united states|seattle|oregon|new york|california|texas|chicago)\b/i.test(text) ? '_america' : /\b(britain|british|england|english|london|uk|scotland|wales)\b/i.test(text) ? '_britain' : '';
    const id = BY_ID[decade + where] ? decade + where : BY_ID[decade] ? decade : ''; if (!id) return;
    story.enabled = true; story.moods[id] = 60; if (!story.loadout.includes(id)) story.loadout.push(id);
    void persist(story);
}
export const loreYear = () => tags().loreYear ?? null;

// 2.5.2: what a person's entry says they feel about the main two, clause by clause, so "resents Mark and is in love
// with Ellie" goes to the right person. Returns [{ to: '{{char}}' | '{{user}}', id, value }].
const first = name => String(name ?? '').trim().split(/\s+/)[0].toLowerCase();
export function loreFeelings(text, charName, userName) {
    const who = [['{{char}}', first(charName)], ['{{user}}', first(userName)]].filter(([, f]) => f.length >= 2), out = new Map();
    for (const clause of String(text ?? '').split(/[.;!?\n]+|,\s+|\s+(?:and|but|while|though)\s+/i)) {
        const lc = ` ${clause.toLowerCase()} `, named = who.filter(([, f]) => new RegExp(`\\b${f}(?:'s|\u2019s)?\\b`).test(lc));
        if (named.length !== 1) continue;
        const [to, f] = named[0];
        for (const r of relationsFromBoard({ toward: clause }, f)) if (!out.has(`${to}:${r.id}`)) out.set(`${to}:${r.id}`, { to, id: r.id, value: Math.min(70, r.value ?? 50) });
    }
    return [...out.values()].slice(0, 6);
}

// 2.5.2: who the main two are to each other, read from any entry that isn't quiet: "Mark is Ellie's ex",
// "Ellie's older brother Mark". Offered as chips on Scene \u203a Lorebook; nothing is set by itself.
const ROLE_WORDS = [[/ex(?:-(?:boyfriend|girlfriend|husband|wife|partner))?/, 'exes'], [/husband|wife/, 'married'], [/fianc[e\u00e9]e?/, 'engaged'], [/boyfriend|girlfriend/, 'dating'],
    [/(?:older |younger |big |little )?(?:brother|sister)/, 'sibling'], [/step(?:brother|sister)/, 'stepsibling'], [/father|mother|dad|mum|mom/, 'parent'], [/step(?:father|mother|dad|mum|mom)/, 'stepparent'],
    [/(?:daughter|son)/, 'parent', true], [/uncle|aunt/, 'uncle'], [/cousin/, 'cousins'], [/guardian/, 'guardian'], [/ward/, 'guardian', true], [/god(?:father|mother)/, 'godparent'],
    [/boss|employer/, 'boss'], [/secretary|assistant|employee/, 'boss', true], [/teacher|professor/, 'teacher'], [/student|pupil/, 'teacher', true], [/tutor/, 'tutor'], [/mentor/, 'mentor'],
    [/doctor|psychiatrist/, 'doctor'], [/patient/, 'doctor', true], [/therapist/, 'therapist'], [/best friend/, 'best_friends'], [/childhood friend/, 'childhood_friends'],
    [/roommate|flatmate/, 'roommates'], [/neighbou?r/, 'neighbours'], [/rival/, 'rivals'], [/enemy|nemesis/, 'enemies'], [/landlord|landlady/, 'landlord'], [/bodyguard/, 'bodyguard'], [/dealer/, 'dealer'],
    [/colleague|co-?worker/, 'colleagues']];
export function loreRoles(charName, userName) {
    const n = first(charName), u = first(userName); if (n.length < 2 || u.length < 2) return [];
    const out = new Map(), rx = w => new RegExp(`^(?:${w.source})$`);
    for (const [name, text] of run.loreActive ?? []) {
        if (loreKind(name, text) === 'quiet') continue;
        const t = String(text).toLowerCase().replace(/\u2019/g, "'");
        // "A is B's role" and "B's role, A" / "B's role A"
        const hits = [...t.matchAll(new RegExp(`\\b(${n}|${u})\\b[^.;]{0,30}?\\b(?:is|was|as)\\s+(?:also\\s+)?(${n}|${u})'s\\s+([a-z -]{2,22}?)(?=[\\s,.;]|$)`, 'g'))].map(m => [m[1], m[2], m[3]])
            .concat([...t.matchAll(new RegExp(`\\b(${n}|${u})'s\\s+([a-z -]{2,22}?),?\\s+(${n}|${u})\\b`, 'g'))].map(m => [m[3], m[1], m[2]]));
        for (const [a, b, word] of hits) {
            if (a === b) continue;
            const w = word.trim(), hit = ROLE_WORDS.find(([re]) => rx(re).test(w) || rx(re).test(w.split(' ').slice(-2).join(' ')) || rx(re).test(w.split(' ').at(-1)));
            if (!hit) continue;
            const [, id, inverse] = hit, aIsChar = (a === n) !== Boolean(inverse);
            out.set(id, { id, dir: aIsChar ? 'n' : 'u', from: name });
        }
    }
    return [...out.values()].slice(0, 4);
}

// 2.5.3: Group entries (Mark's friends, a gang, a family): one entry about several people. The people are found from
// "Name: ..." or "Name - ..." lines, or names that start a sentence and are written about ("Jake is", "Sam's",
// "Priya, who"). Each keeps the sentences about them as their own description.
const STARTS = /(?:^|[.!?\n]\s*|\n\s*[-*\u2022]\s*)([A-Z][a-z'\u2019]{1,15}(?:\s[A-Z][a-z'\u2019]{1,15})?)(?=\s*(?::|\s[-\u2013\u2014]\s|\sis\b|\swas\b|'s\b|\u2019s\b|,\s(?:who|a|an|the)\b|\shas\b|\sworks\b|\slikes\b))/g;
const NOT_NAME = new Set(['the', 'they', 'their', 'there', 'this', 'that', 'these', 'those', 'she', 'he', 'his', 'her', 'it', 'its', 'everyone', 'nobody', 'someone', 'one', 'both', 'all', 'most', 'some', 'each', 'when', 'while', 'after', 'before', 'once']);
export function groupMembers(groupName, text) {
    const t = String(text ?? ''), skip = new Set(String(groupName).toLowerCase().split(/[^a-z]+/));
    const names = new Map();
    for (const m of t.matchAll(STARTS)) {
        const name = m[1].replace(/['\u2019]s$/, ''), low = name.toLowerCase();
        if (NOT_NAME.has(low.split(' ')[0]) || skip.has(low) || NOT_PEOPLE.test(name) || names.has(name)) continue;
        names.set(name, '');
    }
    const sentences = t.split(/(?<=[.!?])\s+|\n+/);
    for (const name of names.keys()) names.set(name, sentences.filter(x => new RegExp(`\\b${name.split(' ')[0]}\\b`).test(x)).join(' ').slice(0, 600));
    return [...names].slice(0, 8).map(([name, about]) => ({ name, about }));
}
export const loreGroups = () => run.loreGroups ?? [];
export const groupText = (group, name) => (loreGroups().find(([g]) => g === group)?.[1] ?? []).find(m => m.name === name)?.about ?? '';

// 2.5.3: secrets in an entry, written the way people write them. Each becomes a chip for that person's Secrets box,
// kept hidden ("Does she know?" No) until you or the story say otherwise. owners: [{ key, name }] for the main two
// and the cast; a sentence goes to the entry's own person, else to the first owner it names.
const SECRET_RX = /\b(secretly|in secret|nobody knows|no one knows|no-one knows|hasn't told|has not told|never told|hides?|hiding|keeps? (?:it )?from|behind (?:[A-Z][a-z]+|his|her|their)(?:'s|\u2019s)? back|doesn't know (?:that|about)|does not know (?:that|about)|pretends?|is secretly|a secret)\b/i;
export function loreSecrets(owners) {
    const out = [], first = n => String(n ?? '').trim().split(/\s+/)[0];
    for (const [name, text] of run.loreActive ?? []) {
        if (loreKind(name, text) === 'quiet') continue;
        const own = owners.find(o => o.name.toLowerCase() === name.toLowerCase() || first(o.name).toLowerCase() === first(name).toLowerCase());
        for (const sentence of String(text).split(/(?<=[.!?])\s+|\n+/).map(x => x.trim()).filter(x => x.length >= 12 && x.length <= 220 && SECRET_RX.test(x))) {
            const by = own ?? owners.find(o => new RegExp(`^\\W*${first(o.name)}\\b`).test(sentence)) ?? owners.find(o => new RegExp(`\\b${first(o.name)}\\b`).test(sentence));
            if (by && !out.some(x => x.text === sentence)) out.push({ key: by.key, name: by.name, text: sentence });
        }
    }
    return out.slice(0, 6);
}
// 3.2: Marked lines from entries that fired this reply: [{ kind, line }].
export function loreMarks() {
    const out = [];
    for (const [, text] of run.loreActive ?? []) for (const m of String(text).matchAll(/\[mw:\s*(string|point)\s*\|\s*([^\]]{3,160})\]/gi)) out.push({ kind: m[1].toLowerCase(), line: m[2].trim() });
    return out;
}
// 3.2: ties between any two people that fired lorebook entries name ("Margaret is Jake's wife", "Jake's sister,
// Mara"), as web links: married, engaged and dating bind; family is kin. [{ a, b, marks }]
const TIE_WORDS = [[/^(?:husband|wife|fianc[e\u00e9]e?|boyfriend|girlfriend|partner)$/, { bound: 1 }], [/^(?:brother|sister|father|mother|dad|mum|mom|son|daughter|cousin|uncle|aunt)$/, { kin: 1 }]];
export function loreTies() {
    const out = [], seen = new Set();
    for (const [name, text] of run.loreActive ?? []) {
        if (loreKind(name, text) === 'quiet') continue;
        const t = String(text).replace(/\u2019/g, "'");
        const hits = [...t.matchAll(/\b([A-Z][a-z]{1,15})\b[^.;]{0,30}?\b(?:is|was)\s+(?:also\s+)?([A-Z][a-z]{1,15})'s\s+(?:older |younger |big |little )?([a-z]{3,10})\b/g)].map(m => [m[1], m[2], m[3]])
            .concat([...t.matchAll(/\b([A-Z][a-z]{1,15})'s\s+(?:older |younger |big |little )?([a-z]{3,10}),?\s+([A-Z][a-z]{1,15})\b/g)].map(m => [m[3], m[1], m[2]]));
        for (const [a, b, word] of hits) {
            const marks = TIE_WORDS.find(([re]) => re.test(word))?.[1]; if (!marks || a === b || NOT_NAME.has(a.toLowerCase()) || NOT_NAME.has(b.toLowerCase())) continue;
            const key = [a, b].sort().join('+'); if (seen.has(key)) continue; seen.add(key);
            out.push({ a, b, marks, size: 1, pos: -1 });
        }
    }
    return out.slice(0, 12);
}
