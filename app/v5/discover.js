// Moodweaver 5: discoveries for the pages and the note (engine/v5/discover.js does the work).
//   discoveries5(ch)            the list, with her say applied, newest and kept first.
//   setDiscovery(ch, key, c)    her say: { state: 'kept' | 'dismissed' | '' (back to proposed), name, pinned, lean }.
//   sendMode5(ch) / setSendMode5(ch, mode)   labels (default), substance, both or off, per character.
// Stored in the chat's version 5 meta (disc, discSend); nothing here changes a reply or the world.
import { withLift } from './meters5.js';
import { computeBond } from '../../engine/bond.js';
import { discoveriesOf, discKey, SEND_MODES } from '../../engine/v5/discover.js';
import { shortName } from '../../engine/util.js';
import { persist, playerName } from '../chat.js';
import { bondAxes, bondData, bondList, liveChat } from '../replies.js';
import { v5Meta } from './engine.js';
import { worldFor } from './world.js';

// The library's current best fit, from the Bonds meters (which move on version 5 from his side of the hidden line).
function libraryFit(ch, chat) {
    try {
        const bond = bondData(ch); if (!bond) return null;
        const bd = computeBond(withLift(ch, { ...bond, on: true, extra: true }, chat), chat.length, shortName(ch.name), shortName(playerName()), bondAxes(ch), bondList(ch, chat), true);
        const d = bd?.dynamic; return d?.name && d.key !== 'Strangers' ? { name: d.name, about: '' } : null;
    } catch { return null; }
}
export function discoveries5(ch, chat = liveChat()) {
    if (!ch) return [];
    const meta = v5Meta(false)?.disc ?? {};
    return discoveriesOf(worldFor(ch, chat), meta, libraryFit(ch, chat));
}
export async function setDiscovery(ch, key, change = {}) {
    const m = v5Meta(); if (!m || !key) return;
    const d = discoveries5(ch).find(x => x.key === key);
    const e = { ...((m.disc ??= {})[key] ?? {}), ...change, at: liveChat().length };
    if (d && !e.was) e.was = d.name;
    if (d?.src === 'library') e.src = 'library';
    for (const k of Object.keys(e)) if (e[k] === '' || e[k] === null || e[k] === undefined || e[k] === false) delete e[k];
    m.disc[key] = e; m.rev = (m.rev ?? 0) + 1;
    await persist(null);
}
export const sendMode5 = ch => { const v = v5Meta(false)?.discSend?.[ch?.avatar ?? '']; return SEND_MODES.includes(v) ? v : 'labels'; };
export async function setSendMode5(ch, mode) {
    const m = v5Meta(); if (!m || !ch?.avatar || !SEND_MODES.includes(mode)) return;
    (m.discSend ??= {})[ch.avatar] = mode; m.rev = (m.rev ?? 0) + 1; await persist(null);
}
export { discKey };
