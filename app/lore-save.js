// 3.2: "Save to lorebook?" When something big happens (a hold, a turning point, a secret coming out), Bonds offers a
// chip. Tapped, it writes or updates an entry in the character's lorebook with the right keywords, so it fires in
// later chats too. Each entry carries one marked line Moodweaver reads back when the entry fires:
//   [mw: string | Ellie holds saw him cry]   or   [mw: point | she saw him cry over the photograph]
import { bondData, editBond, liveChat, secretsNow } from './replies.js';
import { playerName } from './chat.js';
import { settings } from './settings.js';
import { ctx } from './state.js';
import { pointsNow, stringsNow } from './story-threads.js';
import { contentWords } from '../engine/milestones.js';
import { stringKey } from '../engine/strings.js';

const first = s => String(s ?? '').trim().split(/\s+/)[0];
// What's new enough to offer: from the last two messages, not saved or waved off yet. [{ key, kind, title, text, line }]
export function loreOffers(ch, chat = liveChat()) {
    if (!ch || settings().loreChips === false || !bondData(ch).on) return [];
    const bond = bondData(ch), done = new Set([...(bond.loreSaved ?? []), ...(bond.loreSkipped ?? [])]), since = (chat?.length ?? 0) - 2, out = [];
    const n = first(ch.name), u = first(playerName());
    for (const s of stringsNow(ch, chat)) if (s.at >= since && s.spent === null && s.from !== 'you') {
        const who = s.holder === 'n' ? n : u, other = s.holder === 'n' ? u : n;
        out.push({ key: `s:${s.key}`, kind: 'string', title: `${who} holds ${s.text}`.slice(0, 60), text: `${who} has a hold over ${other}: ${s.text}.`, line: `${who} holds ${s.text}`, names: [who, other] });
    }
    for (const p of pointsNow(ch, chat)) if (p.pos >= since) out.push({ key: `p:${stringKey(p.text)}`, kind: 'point', title: p.text.slice(0, 60), text: `A turning point between ${n} and ${u}: ${p.text}.`, line: p.text, names: [n, u] });
    const sec = secretsNow(ch, chat);
    for (const [list, owner, other] of [[sec?.mine ?? [], n, u], [sec?.yours ?? [], u, n]]) for (const s of list) if (['known', 'out'].includes(s.state) && (s.at ?? -1) >= since)
        out.push({ key: `x:${stringKey(s.title || s.text)}`, kind: 'string', title: `${other} knows ${s.title || s.text}`.slice(0, 60), text: `${other} knows ${owner}'s secret: ${s.title || s.text}.`, line: `${other} holds knows ${s.title || s.text}`, names: [owner, other] });
    return out.filter(o => !done.has(o.key)).slice(0, 2);
}
// The book: the character's own lorebook, else the chat's. Returns its name or ''.
export const loreBook = ch => ch?.data?.extensions?.world || ctx().chatMetadata?.world_info || '';
// Write or update the entry. Returns a status line for the panel.
export async function saveOffer(ch, offer) {
    const c = ctx(), book = loreBook(ch);
    if (!book) return 'No lorebook is linked to this character yet. Link one in SillyTavern (the globe on the character card), then tap again.';
    if (typeof c.loadWorldInfo !== 'function' || typeof c.saveWorldInfo !== 'function') return 'This version of SillyTavern can\u2019t be written to from here.';
    const data = await c.loadWorldInfo(book); if (!data) return `Couldn\u2019t open the lorebook ${book}.`;
    data.entries ??= {};
    const comment = `Moodweaver: ${offer.title}`, list = Object.values(data.entries), had = list.find(e => e.comment === comment);
    const low = offer.names.map(x => x.toLowerCase()), keys = [...new Set([...offer.names, ...contentWords(offer.line).filter(w => !low.includes(w) && !['holds', 'knows', 'secret'].includes(w)).slice(0, 3)])].filter(Boolean).slice(0, 5);
    const content = `${offer.text}\n[mw: ${offer.kind} | ${offer.line}]`;
    if (had) Object.assign(had, { key: keys, content });
    else {
        const uid = list.reduce((m, e) => Math.max(m, Number(e.uid) || 0), -1) + 1;
        data.entries[uid] = { uid, key: keys, keysecondary: [], comment, content, constant: false, selective: true, selectiveLogic: 0, order: 100, position: 0, disable: false, addMemo: true,
            excludeRecursion: false, preventRecursion: false, probability: 100, useProbability: true, depth: 4, group: '', groupOverride: false, groupWeight: 100, scanDepth: null,
            caseSensitive: null, matchWholeWords: null, automationId: '', role: null, vectorized: false, displayIndex: uid };
    }
    await c.saveWorldInfo(book, data, true);
    await editBond(b => { b.loreSaved = [...new Set([...(b.loreSaved ?? []), offer.key])].slice(-80); });
    return had ? `Updated in ${book}.` : `Saved to ${book}.`;
}
export const skipOffer = key => editBond(b => { b.loreSkipped = [...new Set([...(b.loreSkipped ?? []), key])].slice(-80); });
