// 5.1.36: the Bonds bars on Moodweaver 5 read his feelings toward her (engine/v5/meters5.js); a tap on a bar sets them.
import { liftFrom, tapFeelings } from '../../engine/v5/meters5.js';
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
