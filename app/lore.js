// Lorebook cast (2.0): when SillyTavern activates lorebook entries for a reply, the ones about a person (a short
// capitalised name as the entry's title or first key, written about with he/she/they) are offered on Scene as side
// characters. Their entry text is kept for this session so Read the card can read it for that person.
import { getCast, getStoryState, members, persist, playerName, target } from './chat.js';
import { relationsFromBoard } from '../engine/board.js';
import { BY_ID } from '../data/catalogue.js';
import { ctx, run } from './state.js';
import { settings } from './settings.js';

const NAME = /^[A-Z][A-Za-z'\u2019.-]{1,20}(?:\s[A-Z][A-Za-z'\u2019.-]{1,20}){0,2}$/;
const PERSON = /\b(he|she|his|her|him|they're|years old|aged? \d|is \d{1,2}\b|\d{1,2}[- ]year[- ]old|born|wife|husband|mother|father|sister|brother|daughter|son)\b/i;
const NOT_PEOPLE = /\b(city|town|village|street|road|house|hospital|asylum|bar|club|church|school|company|corp|inc|ltd|hotel|motel|river|lake|island|county|state|war|era|rules?|setting|world|lore|faction|gang|family|kingdom|empire)\b/i;
const strip = s => String(s ?? '').replace(/\s*\(.*?\)\s*/g, ' ').trim();

// 2.5.0: every entry that fires is listed on Scene \u203a Lorebook, where you can say what it is: a Person (offered for
// the cast, its text read by Read the card), a Place (remembered, and when the story names it, its description tells
// the music what kind of place it is) or Other (left alone). Your choice is kept for that entry in every chat.
const PLACE_TEXT = /\b(?:is|was) (?:a|an|the) (?:[\w'-]+ ){0,4}(?:bar|pub|club|lounge|tavern|saloon|speakeasy|restaurant|diner|caf[e\u00e9]|hotel|motel|inn|house|mansion|manor|apartment|flat|town|city|village|street|school|academy|college|university|hospital|asylum|church|chapel|shop|store|office|warehouse|venue|theat(?:re|er)|park|island|estate|building|district|neighbo(?:u)?rhood|room|basement|cellar|attic|ward|lab)\b|^(?:a|an|the) (?:[\w'-]+ ){0,3}(?:room|basement|cellar|attic|bar|club|house|flat|apartment|office|ward|lab|bedroom|kitchen|garden|shop)\b/i;
const PLACE_NAME = /\b(city|town|village|street|road|avenue|house|hospital|room|basement|cellar|attic|ward|bedroom|kitchen|asylum|bar|pub|club|lounge|church|school|academy|college|hotel|motel|inn|diner|caf[e\u00e9]|restaurant|river|lake|island|county|park|estate|manor|district)\b/i;
// 2.5.2: a Setting entry (the world, the year, the town) sets the story's year for the music when the board has no
// date, and the Story period when none is set. Quiet entries are listed but never read for anything.
const SETTING_TEXT = /\b(setting|set in|takes place|the year|world|era|period|timeline|in the (?:early |mid |late )?(?:19|20)\d0s)\b/i;
const GROUP_NAME = /\b(friends|gang|crew|family|band|team|group|crowd|club|squad|clique|circle|society|siblings|brothers|sisters|cousins|roommates|coworkers|colleagues)\b/i;
const YEAR = /\b(1[89]\d\d|20\d\d)\b/;
// 3.13.15 (her ask): what you say about entries, the places and the year are kept for ONE bot (its chats share them),
// never for every bot. The older all-bots store is only read to bring a choice back when that entry fires here.
const botKey = () => { const c = ctx(); if (c.groupId) return `group:${c.groupId}`; const ch = c.characters?.[c.characterId]; return ch?.avatar ? `char:${ch.avatar}` : ''; };
const tags = () => {
    const s = settings(); s.loreBy ??= {};
    const b = s.loreBy[botKey() || '_none'] ??= {}; b.loreTags ??= {}; b.lorePlaces ??= {};
    return b;
};
// An entry that fires for this bot picks up the choice you made for it before 3.13.15 (when choices were shared).
function adoptOld(name) {
    const s = settings(), k = loreKey(name), b = tags();
    if (b.loreTags[k] === undefined && s.loreTags?.[k]) b.loreTags[k] = s.loreTags[k];
}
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
// 3.13.16: an entry can be more than one kind (a hospital that's a Place and the Setting). Stored as one kind or a
// list; Quiet stands alone. loreKind gives the main one (the first) for older callers; loreHas asks about any.
export const LORE_ORDER = ['person', 'group', 'place', 'setting', 'other', 'quiet'];
const asKinds = v => { const l = (Array.isArray(v) ? v : [v]).filter(k => LORE_ORDER.includes(k)); return l.includes('quiet') ? ['quiet'] : LORE_ORDER.filter(k => l.includes(k)); };
export const loreKinds = (name, text = '') => { const set = tags().loreTags[loreKey(name)]; const l = set === undefined ? [] : asKinds(set); return l.length ? l : [guessLore(name, text)]; };
export const loreKind = (name, text = '') => loreKinds(name, text)[0];
export const loreHas = (name, text, kind) => loreKinds(name, text).includes(kind);
// entries: what WORLD_INFO_ACTIVATED gives (an array of entry objects, or { entries }).
export function loreActivated(entries) {
    const list = Array.isArray(entries) ? entries : Array.isArray(entries?.entries) ? entries.entries : [];
    const people = new Map(run.lorePeople ?? []), active = new Map(run.loreActive ?? []), groups = new Map(run.loreGroups ?? []);
    for (const e of list) {
        const title = strip(e?.comment), first = strip(Array.isArray(e?.key) ? e.key[0] : String(e?.key ?? '').split(',')[0]);
        const name = (title || first).slice(0, 60), text = String(e?.content ?? '');
        if (!name || !text.trim()) continue;
        adoptOld(name);
        active.set(name, text.slice(0, 1500));
        // 3.2: entries Moodweaver saved (app/lore-save.js) are read back for their marked line only.
        if (/^Moodweaver:/i.test(title)) continue;
        const kinds = loreKinds(name, text);
        if (kinds.includes('quiet')) continue;
        if (kinds.includes('group')) groups.set(name, groupMembers(name, text));
        if (kinds.includes('setting')) useSetting(name, text);
        if (kinds.includes('place')) rememberPlace(name, e, text);
        const person = [title, first].find(x => NAME.test(x) && !NOT_PEOPLE.test(x));
        if (kinds.includes('person') && person) people.set(person, text.slice(0, 1500));
    }
    run.lorePeople = [...people].slice(-12); run.loreActive = [...active].slice(-20); run.loreGroups = [...groups].slice(-6);
}
// A place's names (title and keys) and the start of its description, kept so later replies can find it.
function rememberPlace(name, e, text) {
    const keys = [name, ...(Array.isArray(e?.key) ? e.key : String(e?.key ?? '').split(','))].map(strip).filter(k => k.length >= 3).slice(0, 6);
    tags().lorePlaces[loreKey(name)] = { name, keys: [...new Set(keys)], text: text.replace(/\s+/g, ' ').slice(0, 400) };
}
// You say what an entry is. A Person goes back on offer; a Place is remembered; Other is left alone.
// kind: one kind (it becomes the only one) or a list. text and keys come from the lorebook page when the entry hasn't
// fired lately.
export function setLoreKind(name, kind, text = '', keys = []) {
    const s = tags(), k = loreKey(name), kinds = asKinds(kind), has = x => kinds.includes(x);
    text = text || (run.loreActive ?? []).find(([n]) => loreKey(n) === k)?.[1] || (run.loreBook?.list ?? []).find(e => loreKey(e.name) === k)?.text || '';
    keys = keys.length ? keys : (run.loreBook?.list ?? []).find(e => loreKey(e.name) === k)?.keys ?? [];
    s.loreTags[k] = kinds.length === 1 ? kinds[0] : kinds;
    if (has('place')) rememberPlace(name, { key: keys }, text || s.lorePlaces[k]?.text || ''); else delete s.lorePlaces[k];
    if (has('group') && text) run.loreGroups = [...new Map([...(run.loreGroups ?? []), [name, groupMembers(name, text)]])].slice(-6);
    else run.loreGroups = (run.loreGroups ?? []).filter(([n]) => loreKey(n) !== k);
    if (has('setting') && text) useSetting(name, text); else if (s.loreYear?.name && loreKey(s.loreYear.name) === k) delete s.loreYear;
    if (has('person') && text && NAME.test(name)) run.lorePeople = [...new Map([...(run.lorePeople ?? []), [name, text.slice(0, 1500)]])].slice(-12);
    else run.lorePeople = (run.lorePeople ?? []).filter(([n]) => loreKey(n) !== k);
    ctx().saveSettingsDebounced?.();
}
// One kind on or off; Quiet clears the rest, and taking the last one off leaves Other.
export function toggleLoreKind(name, kind, text = '', keys = []) {
    const now = loreKinds(name, text);
    let next = kind === 'quiet' ? (now.includes('quiet') ? ['other'] : ['quiet']) : now.includes(kind) ? now.filter(x => x !== kind) : [...now.filter(x => x !== 'quiet' && x !== 'other'), kind];
    if (!next.length) next = ['other'];
    setLoreKind(name, next, text, keys);
    return next;
}
export const loreSet = name => tags().loreTags[loreKey(name)] !== undefined;
// 3.13.16: every entry in this bot's own lorebook (the card's book, then the chat's), for the Lorebook page, not just
// the ones that fired. Loaded when the page opens; kept until the bot changes. [{ name, keys, text, book }]
const BOT = () => { const c = ctx(); return c.groupId ? `group:${c.groupId}` : c.characters?.[c.characterId]?.avatar ?? ''; };
export async function loadLoreBook(ch, force = false) {
    const c = ctx(), bot = BOT();
    if (!force && run.loreBook?.bot === bot && Date.now() - run.loreBook.at < 60000) return run.loreBook;
    const books = [...new Set([ch?.data?.extensions?.world, c.chatMetadata?.world_info].filter(Boolean))], list = [], seen = new Set();
    if (typeof c.loadWorldInfo === 'function') for (const book of books) {
        let data = null; try { data = await c.loadWorldInfo(book); } catch { data = null; }
        for (const e of Object.values(data?.entries ?? {})) {
            const title = strip(e?.comment), keys = (Array.isArray(e?.key) ? e.key : String(e?.key ?? '').split(',')).map(strip).filter(Boolean), name = (title || keys[0] || '').slice(0, 60);
            if (!name || /^Moodweaver:/i.test(title) || seen.has(loreKey(name)) || !String(e?.content ?? '').trim()) continue;
            seen.add(loreKey(name)); list.push({ name, keys: keys.slice(0, 8), text: String(e.content).slice(0, 1500), book, off: e.disable === true });
        }
    }
    run.loreBook = { bot, at: Date.now(), books, list };
    return run.loreBook;
}
// The entries that fired lately, with what each is.
export const loreActive = () => (run.loreActive ?? []).map(([name, text]) => ({ name, text, kind: loreKind(name, text), kinds: loreKinds(name, text), set: Boolean(tags().loreTags[loreKey(name)]) }));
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
export const loreFor = name => (run.lorePeople ?? []).find(([n]) => n.toLowerCase() === String(name ?? '').toLowerCase())?.[1] ?? (run.loreBook?.list ?? []).find(e => loreKey(e.name) === loreKey(name))?.text ?? '';
// A new chat starts with nothing from the last one's lorebook: entries, people and groups fire again if they belong.
export const clearLore = () => { run.lorePeople = []; run.loreActive = []; run.loreGroups = []; if (run.loreBook?.bot !== BOT()) run.loreBook = null; };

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
const LISTED = /(?:^|[:;,]\s*|\band\s)((?:(?:Dr|Nurse|Mr|Mrs|Miss|Ms|Father|Sister)\.?\s)?[A-Z][a-z'\u2019]{1,15}(?:\s[A-Z][a-z'\u2019]{1,15})?)(?=\s*\()/g;
const NOT_NAME = new Set(['the', 'they', 'their', 'there', 'this', 'that', 'these', 'those', 'she', 'he', 'his', 'her', 'it', 'its', 'everyone', 'nobody', 'someone', 'one', 'both', 'all', 'most', 'some', 'each', 'when', 'while', 'after', 'before', 'once']);
export function groupMembers(groupName, text) {
    const t = String(text ?? ''), skip = new Set(String(groupName).toLowerCase().split(/[^a-z]+/));
    const names = new Map();
    for (const m of t.matchAll(STARTS)) {
        const name = m[1].replace(/['\u2019]s$/, ''), low = name.toLowerCase();
        if (NOT_NAME.has(low.split(' ')[0]) || skip.has(low) || NOT_PEOPLE.test(name) || names.has(name)) continue;
        names.set(name, '');
    }
    // 3.13.16: names listed with their job in brackets ("Dr Hale (anaesthetist), Nurse Pike (scrub nurse)").
    for (const m of t.matchAll(LISTED)) {
        const name = m[1].trim(), first = name.split(' ').pop().toLowerCase();
        if (NOT_NAME.has(first) || skip.has(first) || NOT_PEOPLE.test(name) || names.has(name)) continue;
        names.set(name, '');
    }
    const sentences = t.split(/(?<=[.!?])\s+|\n+/);
    for (const name of names.keys()) names.set(name, sentences.filter(x => new RegExp(`\\b${name.replace(/^(?:Dr|Nurse|Mr|Mrs|Miss|Ms|Father|Sister)\.?\s/, '').split(' ')[0]}\\b`).test(x)).join(' ').slice(0, 600));
    return [...names].slice(0, 8).map(([name, about]) => ({ name, about }));
}
export const loreGroups = () => run.loreGroups ?? [];
// 3.13.16: a group's people, from when it fired or (on the Lorebook page) straight from the book's text.
export const loreGroupMembers = name => loreGroups().find(([g]) => loreKey(g) === loreKey(name))?.[1]
    ?? groupMembers(name, run.loreBook?.list?.find(e => loreKey(e.name) === loreKey(name))?.text ?? '');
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
