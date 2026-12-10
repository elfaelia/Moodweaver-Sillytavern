// 5.1.20 (her report: Continue does nothing, on Sonnet and Opus alike). SillyTavern builds a continued reply from the
// text the generation interceptor left it, and Moodweaver strips hidden lines from every message there so Claude never
// copies them. So on Continue the reply came back without its own hidden line: that reply's report (feelings, events,
// wants) was lost, and if Claude only added a new hidden line, nothing visible changed. This puts the old line back,
// between the old text and the new, where it was; both lines are read (engine/weave.js weaveLines).
import { ctx, run } from './state.js';
import { weaveComments } from '../engine/weave.js';

// In the interceptor, for the message being continued: what the prompt saw and the hidden lines it lost.
export function noteContinued(original, sent) {
    const lines = weaveComments(original);
    run.contKeep = lines.length ? { index: (ctx().chat?.length ?? 0) - 1, base: String(sent ?? '').replace(/\s+$/, ''), lines } : null;
}
export async function restoreContinued() {
    const keep = run.contKeep; run.contKeep = null; if (!keep) return false;
    const c = ctx(), m = c.chat?.[keep.index]; if (!m || m.is_user || typeof m.mes !== 'string') return false;
    const missing = keep.lines.filter(l => !m.mes.includes(l)); if (!missing.length || !m.mes.startsWith(keep.base)) return false;
    const rest = m.mes.slice(keep.base.length).replace(/^\s+/, '');
    m.mes = `${keep.base}\n\n${missing.join('\n')}${rest ? `\n\n${rest}` : ''}`;
    if (Array.isArray(m.swipes) && Number.isInteger(m.swipe_id) && typeof m.swipes[m.swipe_id] === 'string') m.swipes[m.swipe_id] = m.mes;
    c.updateMessageBlock?.(keep.index, m);
    await c.saveChatConditional?.();
    await c.eventSource?.emit?.(c.eventTypes.MESSAGE_EDITED, keep.index);
    return true;
}
// 5.1.20: SillyTavern sends a Continue as: ..., his reply (assistant), then its continue nudge as a SYSTEM message.
// Some routes lift system messages out of the conversation, which leaves the request ending on his reply: a prefill,
// which newer Claude models refuse, so Continue fails at once on every Claude model. Sending the nudge as a user
// message makes the request end on a user turn on any route. Only on a Continue, never on dry runs.
export const CONTINUE_ASK = '[The player pressed Continue because they want more of this reply. Carry it on with new story from its last word: what happens next, and what people say and do. Then the hidden line, as usual.]';
export function fixContinueNudge(data) {
    if (!run.continuing || !data || data.dryRun || !Array.isArray(data.chat) || data.chat.length < 2) return false;
    const last = data.chat.at(-1), before = data.chat.at(-2);
    // No nudge at all (Continue prefill on, or none was added): the request would end on his reply, which newer
    // Claude models refuse. Add the ask as a user turn.
    if (last?.role === 'assistant') { data.chat.push({ role: 'user', content: CONTINUE_ASK }); return true; }
    if (!['system', 'user'].includes(last?.role) || before?.role !== 'assistant') return false;
    last.role = 'user';
    // 5.1.21 (her report: still nothing on Opus 5.5, no error; Opus 4.8 continues): 5.5 reads a finished-looking reply
    // plus "continue from where it stops" as nothing left to add and answers with nothing visible. The ask now sits in
    // the last message itself, right after his reply, and says plainly that new story is wanted.
    if (typeof last.content === 'string' && !last.content.includes(CONTINUE_ASK)) last.content = `${last.content.replace(/\s+$/, '')}\n${CONTINUE_ASK}`;
    return true;
}
