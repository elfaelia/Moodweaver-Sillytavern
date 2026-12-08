// Moodweaver 5: "Keep this moment", a star in each message's action bar (SillyTavern's #message_template
// .mes_buttons .extraMesButtons, so new messages get it too). A kept moment stays in the album for good and goes to
// Claude as a memory when the scene touches it (never as something to repeat). Keyed by the message itself, so an edit
// keeps it and a delete takes it away.
import { ctx } from '../state.js';
import { persist } from '../chat.js';
import { msgKey } from '../../engine/rewind.js';
import { stripWeave } from '../../engine/weave.js';
import { v5Meta } from './engine.js';

export const keptMoments = () => v5Meta(false)?.keepMoments ?? {};
export const isKept = m => Boolean(m && keptMoments()[msgKey(m)]);
export async function keepMoment(pos, on = true) {
    const meta = v5Meta(), m = ctx().chat?.[pos]; if (!meta || !m) return;
    meta.keepMoments ??= {};
    const k = msgKey(m);
    if (on) meta.keepMoments[k] = { at: pos, by: m.is_user ? 'user' : 'char' }; else delete meta.keepMoments[k];
    meta.rev = (meta.rev ?? 0) + 1; await persist(null);
}
// The kept moments still in the chat, oldest first: { pos, text, by }.
export function keptList(chat = ctx().chat ?? []) {
    const kept = keptMoments(), out = [];
    chat.forEach((m, pos) => { if (m && kept[msgKey(m)]) out.push({ pos, by: m.is_user ? 'user' : 'char', text: stripWeave(m.mes ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }); });
    return out;
}

// ---- The star in the message bar ----
const STAR = 'mw-keep-moment';
const button = () => { const d = document.createElement('div'); d.className = `mes_button ${STAR} fa-regular fa-star`; d.title = 'Keep this moment (Moodweaver)'; d.setAttribute('role', 'button'); d.tabIndex = 0; return d; };
export function refreshStars() {
    if (typeof document === 'undefined') return;
    const chat = ctx().chat ?? [], kept = keptMoments();
    for (const el of document.querySelectorAll('#chat .mes')) {
        const bar = el.querySelector('.extraMesButtons'); if (!bar) continue;
        let b = bar.querySelector(`.${STAR}`); if (!b) { b = button(); bar.prepend(b); }
        const m = chat[Number(el.getAttribute('mesid'))], on = Boolean(m && kept[msgKey(m)]);
        b.classList.toggle('fa-solid', on); b.classList.toggle('fa-regular', !on); b.setAttribute('aria-pressed', String(on));
    }
}
export function wireStars() {
    if (typeof document === 'undefined') return;
    const tpl = document.querySelector('#message_template .mes_buttons .extraMesButtons') ?? document.querySelector('#message_template .extraMesButtons');
    if (tpl && !tpl.querySelector(`.${STAR}`)) tpl.prepend(button());
    document.addEventListener('click', e => {
        const b = e.target?.closest?.(`.${STAR}`); if (!b) return;
        const pos = Number(b.closest('.mes')?.getAttribute('mesid')); if (!Number.isFinite(pos)) return;
        e.stopPropagation();
        void keepMoment(pos, b.getAttribute('aria-pressed') !== 'true').then(refreshStars);
    }, true);
    refreshStars();
}
