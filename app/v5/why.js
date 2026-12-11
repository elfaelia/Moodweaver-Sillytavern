// Moodweaver 5: "Why did he do that?" for one reply. Two lists, kept apart:
//   known     what Moodweaver can show was in front of Claude: the note's lines for that reply (kept on it, last 60
//             messages), and the dice it used.
//   inferred  the reply's own account in its hidden line (what someone meant, how it landed, what stayed live) and
//             Moodweaver's readings of her character, each marked as a reading. It can be wrong.
import { liveChat, weaveOf } from '../replies.js';
import { SENT_KEY } from './dicelog.js';
import { worldFor } from './world.js';
import { playerName } from '../chat.js';
import { sameName } from '../../engine/report.js';

export function whyOf(ch, pos, chat = liveChat()) {
    const m = chat[pos]; if (!m || m.is_user) return null;
    const sent = m.extra?.[SENT_KEY]?.lines ?? null, w = weaveOf(m) ?? {}, her = playerName();
    const dice = (worldFor(ch, chat).dice ?? []).filter(d => d.at === pos).map(d => `${d.who || '?'}, ${d.what || 'an attempt'}: ${d.want ?? d.result ?? ''}${d.ok === false ? ' (the sum didn\u2019t add up)' : ''}`);
    const herRead = x => x.who && sameName(x.who, her);
    const inferred = [
        ...(w.meant ?? []).map(x => `${x.who ? `${x.who} ` : ''}meant: ${x.aim}`),
        ...(w.landed ?? []).filter(x => !herRead(x)).map(x => `${x.who || 'it'} took it as ${x.feeling}${x.about ? ` at ${x.about}` : ''}${x.cause ? ` (${x.cause})` : ''}`),
        ...(w.landed ?? []).filter(herRead).map(x => `reading of ${her}: ${x.feeling}${x.cause ? ` (${x.cause})` : ''}, read from your own message`),
        ...(w.stirred ?? []).map(x => `still live after: ${x.who ? `${x.who}: ` : ''}${x.what}`),
    ];
    return { known: sent ?? [], kept: Boolean(sent), dice, inferred };
}
