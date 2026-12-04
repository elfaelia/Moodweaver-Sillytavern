// 3.0: one scene read per reply. The note, the links and the alarms all wanted the last few messages, each slicing
// and joining the chat again. This reads them once per chat state (same length, same last message, same writer)
// and hands everyone the same strings.
const seen = new Map();
const keyOf = (history, who) => `${history.length}|${who}|${String(history.at(-1)?.mes ?? '').length}|${String(history.at(-1)?.mes ?? '').slice(-40)}`;
// history: the chat as the note sees it; writes(m): whether a message is the character's own.
export function readScene(history = [], writes = () => false, who = '') {
    const key = keyOf(history, who);
    if (seen.has(key)) return seen.get(key);
    const mine = history.filter(m => writes(m) && !m.is_system), own = mine.slice(-5).map(m => m.mes);
    // 3.13.8: the last fifteen too, so a habit caught once stays on the check list for a while.
    const value = { own, ownLong: mine.slice(-15).map(m => m.mes), lastTwo: history.slice(-2).map(m => m?.mes ?? '').join(' '), length: history.length };
    seen.set(key, value); if (seen.size > 6) seen.delete(seen.keys().next().value);
    return value;
}
