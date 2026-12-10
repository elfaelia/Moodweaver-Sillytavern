// 5.1.16 Memories page (her ask, Dec 10): its own chapter under Who, because the list will get big. Sorted by kind
// (dialogue, events, documents, other). Same rows and editor as Things (mw-pk-*), so it looks like the rest of the panel.
import { ctx, ui } from '../app/state.js';
import { v5Meta } from '../app/v5/engine.js';
import { effectiveChat } from '../engine/ledger.js';
import { MEMORY_KINDS, MEMORY_REST, MEMORY_USED_REST, memoriesOf } from '../engine/memories.js';
import { escapeHtml as esc, shortName, turnOf } from '../engine/util.js';

const MARK = { dialogue: '\u201c', event: '\u2726', document: '\u2709\ufe0e', other: '\u25cb' };
const TONE = { dialogue: 'w', event: 't', document: 's', other: 'e' };

export function memoriesView(state, ch) {
    const list = memoriesOf(state), n = shortName(ch?.name ?? 'them'), open = ui.pastEdit ?? '', newKind = ui.pastKind ?? 'dialogue';
    let shown = {}, now = 0;
    try { shown = v5Meta(false)?.memShown ?? {}; now = turnOf(effectiveChat(ctx().chat ?? [])); } catch { /* no chat yet */ }
    const status = m => {
        const s = shown[m.id]; if (!s) return '';
        const ago = Math.max(0, now - s.at), rest = s.used ? MEMORY_USED_REST : MEMORY_REST;
        const when = ago <= 1 ? 'last reply' : `${ago} replies ago`;
        return `${s.used ? 'Came up' : 'Offered, not used'} ${when}${ago < rest ? ` \u00b7 resting ${rest - ago} more` : ''}`;
    };
    const pill = (id, k, label, on) => `<button type="button" class="mw-pk-pill" aria-pressed="${on}" data-past-kind="${esc(id)}:${k}">${esc(label)}</button>`;
    const editor = m => `<div class="mw-pk-edit">
        <textarea class="mw-pk-in mw-mem-in" data-past-text="${esc(m.id)}" rows="3" maxlength="2000" aria-label="Memory">${esc(m.t)}</textarea>
        <input type="text" class="mw-pk-in" data-past-words="${esc(m.id)}" maxlength="160" enterkeyhint="done" value="${esc(m.w)}" placeholder="Also brought up by (optional): pretty, mother, dress" aria-label="Other words that bring it up">
        <div class="mw-pk-picks"><span>Kind</span>${MEMORY_KINDS.map(([k, l]) => pill(m.id, k, l, m.k === k)).join('')}</div>
        <div class="mw-pk-foot"><button type="button" class="mw-pk-text" data-past-edit="${esc(m.id)}">Done</button><button type="button" class="mw-pk-text mw-pk-del" data-past-remove="${esc(m.id)}">Remove</button></div></div>`;
    const row = m => {
        const on = open === m.id, st = status(m);
        return `<div class="mw-pk-item${on ? ' is-open' : ''}" data-past-row="${esc(m.id)}">
            <div class="mw-pk-row"><button type="button" class="mw-pk-main" data-past-edit="${esc(m.id)}" aria-expanded="${on}"><span class="mw-pk-kind mw-pk-${TONE[m.k]}" aria-hidden="true">${MARK[m.k]}</span>
            <span class="mw-pk-tx"><span class="mw-pk-nm mw-mem-t">${esc(m.t)}</span>${st || m.w ? `<span class="mw-pk-dt">${esc([st, m.w ? `also: ${m.w}` : ''].filter(Boolean).join(' \u00b7 '))}</span>` : ''}</span></button></div>
            ${on ? editor(m) : ''}</div>`;
    };
    const groups = MEMORY_KINDS.map(([k, l, hint]) => [k, l, hint, list.filter(m => m.k === k)]).filter(g => g[3].length);
    const chance = state.memoryChance ?? 'some';
    return `<section class="mw-pockets mw-memories" data-anchor="memories">
        <div class="mw-pk-title"><b>Memories</b><small>${list.length ? `${list.length} \u00b7 one at most a reply` : `things from ${esc(n)}\u2019s past that can come up`}</small></div>
        <p class="mw-fine">Never forced into talk. A memory is only offered when ${esc(n)}\u2019s last reply or your message uses its words, one at a time, as something ${esc(n)} can bring up only if ${esc(n)} would. It can stay unsaid. After it comes up it rests for ${MEMORY_USED_REST} replies.</p>
        <div class="mw-pk-seg"><span>A touched memory is offered</span><div class="mw-pk-ctl" role="group" aria-label="How often a touched memory is offered">${[['rare', 'Rarely'], ['some', 'Sometimes'], ['often', 'Often']].map(([k, l]) => `<button type="button" data-past-chance="${k}" aria-pressed="${chance === k}">${l}</button>`).join('')}</div></div>
        <div class="mw-mem-new">
            <div class="mw-pk-picks">${MEMORY_KINDS.map(([k, l]) => `<button type="button" class="mw-pk-pill" aria-pressed="${newKind === k}" data-past-new-kind="${k}">${esc(l)}</button>`).join('')}</div>
            <div class="mw-pk-add"><textarea class="mw-pk-in mw-mem-in" data-past-new rows="2" maxlength="2000" placeholder="${esc(MEMORY_KINDS.find(x => x[0] === newKind)?.[2] ?? '')}\u2026" aria-label="New memory"></textarea><button type="button" data-action="past-add">\uff0b Add</button></div>
        </div>
        ${groups.map(([k, l, , rows]) => `<div class="mw-pk-place"><span aria-hidden="true">${MARK[k]}</span>${esc(l)} <small>${rows.length}</small></div><div class="mw-pk-group">${rows.map(row).join('')}</div>`).join('')}
        ${list.length ? '' : `<p class="mw-fine">Nothing yet. Add one above, or tap \u2606 on a sample line on Profile to copy it here.</p>`}
        <details class="mw-pk-help"><summary>How memories are picked</summary><p class="mw-fine">Each reply, Moodweaver looks at your message and ${esc(n)}\u2019s last reply. A memory is in reach when one of its telling words turns up there (everyday words like \u201clook\u201d or \u201chand\u201d don\u2019t count), or one of its \u201calso brought up by\u201d words. The best match goes in the note, and only by chance (Rarely, Sometimes, Often), so it doesn\u2019t come up every time it could. If the reply tells it, it rests ${MEMORY_USED_REST} replies; if not, ${MEMORY_REST}. Swipes get the same pick.</p></details>
    </section>`;
}
