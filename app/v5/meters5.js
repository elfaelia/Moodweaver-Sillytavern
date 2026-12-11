// 5.1.36: the Bonds bars on Moodweaver 5 read his feelings toward her (engine/v5/meters5.js); a tap on a bar sets them.
import { liftFrom, tapFeelings, tagFeeling } from '../../engine/v5/meters5.js';
import { TO_METER } from '../../engine/relationships.js';
import { person5, setFeel5 } from './view.js';
import { worldFor } from './world.js';
import { liveChat } from '../replies.js';
import { playerName } from '../chat.js';
import { keyName } from '../../engine/util.js';
import { BY_ID } from '../../data/catalogue.js';
import { isV5 } from './engine.js';

export function lift5(ch, chat = liveChat()) {
    try { return liftFrom(person5(worldFor(ch, chat), 'char')?.feel ?? {}, keyName(playerName())); } catch { return { main: {}, more: {} }; }
}
export async function tapBar5(ch, key, value, more = false) {
    let feel = {}; try { feel = person5(worldFor(ch, liveChat()), 'char')?.feel ?? {}; } catch { feel = {}; }
    for (const x of tapFeelings(key, value, feel, keyName(playerName()), more)) {
        if (!BY_ID[x.id]) continue;
        await setFeel5(ch, x.user ? 'user' : 'char', x.id, x.v, x.user ? ch.name : playerName());
    }
}
// The bond to read on 5: the stored one with lift added (never saved: pass it only to computeBond/computeMore).
export function withLift(ch, bond, chat = liveChat()) {
    if (!ch || !bond || !isV5(ch)) return bond;
    const L = lift5(ch, chat); return { ...bond, lift: L };
}

// 5.1.40: a Bonds tag that is really a feeling sets that feeling on 5 (his toward her from his side, hers toward him
// from her side), held like any hand-set one, so the bars, the feelings and the note say the same thing.
export async function tagFeel5(ch, who, tagId, value) {
    if (!ch || !isV5(ch)) return false;
    const id = tagFeeling(tagId, TO_METER); if (!id || !BY_ID[id]) return false;
    await setFeel5(ch, who, id, Math.max(0, Math.min(100, Number(value) || 0)), who === 'user' ? ch.name : playerName());
    return true;
}
// The tags on one side that are feelings already held on 5 (the note says the feeling, so the tag isn't said again).
export function tagsAsFeelings(ch, who, moods = {}, chat = liveChat()) {
    const out = new Set(); if (!ch || !isV5(ch)) return out;
    let feel = {}; try { feel = person5(worldFor(ch, chat), who)?.feel ?? {}; } catch { return out; }
    const to = keyName(who === 'user' ? ch.name : playerName());
    for (const [tag, v] of Object.entries(moods ?? {})) {
        if (!(v > 0)) continue;
        const id = tagFeeling(tag, TO_METER); if (!id) continue;
        if (Object.entries(feel).some(([k, f]) => k === `${id}>${to}` && (f?.v ?? 0) > 0)) out.add(tag);
    }
    return out;
}
