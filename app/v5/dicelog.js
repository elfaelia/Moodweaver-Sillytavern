// Moodweaver 5: the dice kept on each reply, and the dice log.
//   recordTray()      when a reply finishes, the dice offered for it (spare dice and skill checks, run.trayGen) go on
//                     that exact swipe (message.extra.moodweaver_dice), so the fold can check what the hidden line says
//                     it used, and the log can show it. A continue keeps the same dice, so nothing changes then.
//   diceLog(ch)       every reply with dice, newest first: what was offered, what was used and whether it adds up.
import { ctx, run } from '../state.js';
import { DICE_KEY } from '../../engine/v5/dice.js';
import { sysMsg } from '../../engine/util.js';
import { liveChat } from '../replies.js';
import { worldFor } from './world.js';

// 5: what the note said for this reply (run.sentGen, a trimmed copy of its lines) goes on it too, for "Why did he do
// that?". Only the last SENT_KEEP messages keep theirs, so a long chat doesn't grow by a note per reply.
export const SENT_KEY = 'moodweaver_sent', SENT_KEEP = 60;
function put(m, key, rec) {
    m.extra ??= {}; m.extra[key] = rec;
    const info = Array.isArray(m.swipe_info) ? m.swipe_info[m.swipe_id ?? 0] : null;
    if (info && typeof info === 'object') { info.extra ??= {}; info.extra[key] = rec; }
}
export function recordSent(chat = ctx().chat ?? []) {
    const t = run.sentGen; if (!t) return false;
    const i = chat.findLastIndex(x => x && !sysMsg(x)), m = chat[i]; if (!m || m.is_user) return false;
    put(m, SENT_KEY, { s: t.s, lines: t.lines });
    for (let k = 0; k < i - SENT_KEEP; k++) { const o = chat[k]; if (o?.extra?.[SENT_KEY]) delete o.extra[SENT_KEY]; for (const sw of o?.swipe_info ?? []) if (sw?.extra?.[SENT_KEY]) delete sw.extra[SENT_KEY]; }
    run.sentGen = null;
    return true;
}
export function recordTray(chat = ctx().chat ?? []) {
    recordSent(chat);
    const t = run.trayGen; if (!t) return false;
    const m = [...chat].reverse().find(x => x && !sysMsg(x)); if (!m || m.is_user) return false;
    if (m.extra?.[DICE_KEY]?.s === t.s) return false;
    put(m, DICE_KEY, { s: t.s, draws: t.draws, dc: t.dc, rolls: t.rolls });
    run.trayGen = null;
    return true;
}
export function diceLog(ch, chat = liveChat()) {
    const W = worldFor(ch, chat), used = new Map();
    for (const d of W.dice ?? []) (used.get(d.at) ?? used.set(d.at, []).get(d.at)).push(d);
    const out = [];
    chat.forEach((m, i) => { const t = m?.extra?.[DICE_KEY]; if (t || used.has(i)) out.push({ at: i, offered: t?.draws ?? [], checks: t?.rolls ?? [], used: used.get(i) ?? [] }); });
    return out.reverse();
}
