// Drives Moodweaver's reconcile + note builder over a scripted chat, in Node.
import { C } from './env.mjs';
export { C };
export const R = await import('../../app/replies.js');
export const N = await import('../../app/note.js');
export const CH = await import('../../app/chat.js');
export const S = await import('../../app/settings.js');
export const ST = await import('../../app/state.js');
let clock = Date.parse('2026-01-01T10:00:00.000Z');
const stamp = () => new Date(clock += 60000).toISOString();
export function reset(opts = {}) {
  C.chat.length = 0; for (const k of Object.keys(C.chatMetadata)) delete C.chatMetadata[k]; C.prompts = {};
  // 5: the classic tests run on the classic engine; Moodweaver 5 tests pass { v5: true }.
  C.extensionSettings = { moodweaver: { ...(opts.v5 ? {} : { engine: 'classic' }), ...(opts.settings ?? {}) } };
  C.chatId = opts.chatId ?? 'chat1';
}
export const user = text => { const m = { name: C.name1, is_user: true, is_system: false, mes: text, send_date: stamp() }; C.chat.push(m); return m; };
export const bot = (text, name = C.name2) => { const d = stamp(); const m = { name, is_user: false, is_system: false, mes: text, send_date: d, swipes: [text], swipe_id: 0, swipe_info: [{ send_date: d }] }; C.chat.push(m); return m; };
// Swipe the last reply to a new text (as SillyTavern does once the new swipe has finished streaming).
export function swipe(text) { const m = C.chat.at(-1); const d = stamp(); m.swipes.push(text); m.swipe_info.push({ send_date: d }); m.swipe_id = m.swipes.length - 1; m.mes = text; m.send_date = d; return m; }
export function swipeTo(i) { const m = C.chat.at(-1); m.swipe_id = i; m.mes = m.swipes[i]; m.send_date = m.swipe_info[i].send_date; return m; }
export const rec = () => R.reconcile();
export const ch = () => CH.target();
export const st = () => CH.getState(ch());
export const meta = () => C.chatMetadata.moodweaver;
export async function note() { await N.syncPromptNow(); return { guide: C.prompts['moodweaver-guide'] ?? '', note: C.prompts['moodweaver-state'] ?? '' }; }
export const w = body => `<!-- weave: ${body} -->`;
