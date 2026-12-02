// Lorebook cast (2.0): when SillyTavern activates lorebook entries for a reply, the ones about a person (a short
// capitalised name as the entry's title or first key, written about with he/she/they) are offered on Scene as side
// characters. Their entry text is kept for this session so Read the card can read it for that person.
import { getCast, members, playerName } from './chat.js';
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
const tags = () => { const s = settings(); s.loreTags ??= {}; s.lorePlaces ??= {}; return s; };
export const loreKey = name => String(name ?? '').trim().toLowerCase();
// What an entry looks like it is, before you say: a place, a person, or something else.
export function guessLore(name, text) {
    const head = String(text ?? '').slice(0, 500);
    if (PLACE_NAME.test(name) || PLACE_TEXT.test(head)) return 'place';
    if (NOT_PEOPLE.test(name)) return 'other';
    return NAME.test(name) && PERSON.test(head) ? 'person' : 'other';
}
export const loreKind = (name, text = '') => tags().loreTags[loreKey(name)] ?? guessLore(name, text);
// entries: what WORLD_INFO_ACTIVATED gives (an array of entry objects, or { entries }).
export function loreActivated(entries) {
    const list = Array.isArray(entries) ? entries : Array.isArray(entries?.entries) ? entries.entries : [];
    const people = new Map(run.lorePeople ?? []), active = new Map(run.loreActive ?? []);
    for (const e of list) {
        const title = strip(e?.comment), first = strip(Array.isArray(e?.key) ? e.key[0] : String(e?.key ?? '').split(',')[0]);
        const name = (title || first).slice(0, 60), text = String(e?.content ?? '');
        if (!name || !text.trim()) continue;
        active.set(name, text.slice(0, 1500));
        const kind = loreKind(name, text);
        if (kind === 'place') rememberPlace(name, e, text);
        const person = [title, first].find(x => NAME.test(x) && !NOT_PEOPLE.test(x));
        if (kind === 'person' && person) people.set(person, text.slice(0, 1500));
    }
    run.lorePeople = [...people].slice(-12); run.loreActive = [...active].slice(-20);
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
