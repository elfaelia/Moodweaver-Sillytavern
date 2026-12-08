// 4.0: the Story log on Bond \u203a Story: swipe compare for the newest reply that has more than one swipe, then what
// happened in each recent reply, biggest first, with "Leave out of the story" per reply. Reading it changes nothing.
import { compareTarget, dynamicsSeen, storyLog, swipesOf } from '../app/storylog.js';
import { liveChat } from '../app/replies.js';
import { BY_ID } from '../data/catalogue.js';
import { ui } from '../app/state.js';
import { isV5 } from '../app/v5/engine.js';
import { whyOf } from '../app/v5/why.js';
import { keptList } from '../app/v5/keep.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const label = id => (BY_ID[id]?.label ?? id).split('/')[0].trim().toLowerCase();
const STATE = { active: 'now', emerging: 'emerging', secondary: 'also there', underlying: 'underneath', fading: 'fading' };
const SIG = { major: 'is-major', notable: 'is-notable', small: 'is-small' };
const events = (list, max = 6) => {
    const shown = list.filter(e => e.sig !== 'small').slice(0, max), rest = list.length - shown.length;
    return `<ul class="mw-log-events">${shown.map(e => `<li class="${SIG[e.sig]}">${esc(e.text)}</li>`).join('')}${rest > 0 ? `<li class="is-small">${rest === list.length ? esc(list.slice(0, 3).map(e => e.text).join('; ')) : `and ${rest} small ${rest === 1 ? 'change' : 'changes'}`}</li>` : ''}${!list.length ? '<li class="is-small">nothing changed</li>' : ''}</ul>`;
};
const diffLine = d => d.k === 'dynamic' ? `dynamic: ${esc(d.b || 'none')} instead of ${esc(d.a || 'none')}` : `${esc(['feeling', 'you'].includes(d.k) ? `${d.k === 'you' ? 'your ' : ''}${label(d.id)}` : d.k === 'dial' ? `his ${d.id}` : d.k === 'your dial' ? `your ${d.id}` : d.id)} ${d.b} <small>(now ${d.a})</small>`;

// 5: "Why did he do that?": what Claude was shown for this reply (kept for the last 60 messages) and what the reply's own
// report says, kept apart, the second marked as a reading.
function whyBox(ch, pos, n) {
    let w = null; try { w = whyOf(ch, pos); } catch { return ''; }
    if (!w) return '';
    const list = (items, cls = '') => items.length ? `<ul class="mw-log-events${cls}">${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
    return `<details class="mw-why"><summary>Why did ${esc(n)} do that?</summary>
        <h5>What Claude was shown</h5>${w.kept ? list(w.known) : '<p class="mw-fine">Only the last 60 messages keep their note.</p>'}${w.dice.length ? `<h5>Dice used</h5>${list(w.dice)}` : ''}
        <h5>What the reply says about itself <small>a reading, can be wrong</small></h5>${list(w.inferred) || '<p class="mw-fine">Nothing in its hidden line.</p>'}</details>`;
}
export function storyLogView(ch, n, u) {
    if (!ch) return '';
    const v5 = isV5(ch);
    const chat = liveChat(), log = storyLog(ch, chat), out = [];
    const m = compareTarget(ch, chat);
    if (m) {
        const rows = swipesOf(ch, m);
        out.push(`<div class="mw-bond-block mw-swipe-compare" data-anchor="bond-compare"><h4>Swipes side by side <small>${rows.length} versions of ${esc(n)}\u2019s reply</small></h4>
            ${rows.map(r => `<div class="mw-swipe-card${r.on ? ' is-on' : ''}"><div class="mw-swipe-head"><b>Swipe ${r.i + 1}</b>${r.on ? '<span class="mw-swipe-tag">on show</span>' : ''}</div>
                <p class="mw-swipe-said">${esc(r.said)}${r.said.length >= 220 ? '\u2026' : ''}</p>
                ${r.read ? events(r.events, 5) : '<p class="mw-fine">No hidden line, so nothing in it counts.</p>'}
                ${!r.on && r.point && r.diff.length ? `<p class="mw-fine mw-swipe-diff">If you swiped to it: ${r.diff.slice(0, 6).map(diffLine).join(' \u00b7 ')}</p>` : ''}
                ${!r.on && !r.point && r.read ? '<p class="mw-fine">Written before 4.0, so only what its hidden line says is shown.</p>' : ''}</div>`).join('')}
            <p class="mw-fine">Swipe in the chat to switch. Only the swipe on show counts.</p></div>`);
    }
    // 5: moments she kept with the star in the message bar.
    const kept = v5 ? keptList(chat) : [];
    if (kept.length) out.push(`<div class="mw-bond-block mw-kept" data-anchor="bond-kept"><h4>Kept moments <small>\u2605 in the message bar</small></h4>
        <ul class="mw-log-events">${kept.slice(-12).reverse().map(k => `<li><span class="mw-log-pos">#${k.pos + 1}</span> ${esc(k.text.slice(0, 140))}${k.text.length > 140 ? '\u2026' : ''} <button type="button" class="mw-text-btn" data-keep-off="${k.pos}" aria-label="Stop keeping this moment">\u2715</button></li>`).join('')}</ul>
        <p class="mw-fine">Kept for good. Claude gets one as a memory when the scene touches it.</p></div>`);
    const seen = dynamicsSeen(ch, chat);
    if (seen.length) {
        const said = new Map(log.map(r => [r.pos, r.said]));
        out.push(`<div class="mw-bond-block mw-seen" data-anchor="bond-seen"><h4>Dynamics in the story <small>read from the replies</small></h4>
            ${seen.map(d => `<details class="mw-seen-row is-${d.state}"><summary><span class="mw-seen-name">${esc(d.name)}</span><span class="mw-swipe-tag">${STATE[d.state]}</span><span class="mw-seen-words">${esc(d.words)}</span></summary>
                <ul class="mw-log-events">${d.moments.filter(p => said.has(p)).map(p => `<li><span class="mw-log-pos">#${p + 1}</span> ${esc((said.get(p) || '\u2026').slice(0, 90))}</li>`).join('')}</ul></details>`).join('')}
            <p class="mw-fine">Weighed by how much happened in each reply, how recent it is and how often it comes back. It's Moodweaver's reading and can be wrong.</p></div>`);
    }
    const recent = log.slice(-(ui.logMore ? 40 : 8)).reverse();
    if (recent.length) out.push(`<div class="mw-bond-block mw-story-log" data-anchor="bond-log"><h4>Story log <small>what each reply changed</small></h4>
        ${recent.map(r => `<details class="mw-log-row${r.out ? ' is-out' : ''}"${r === recent[0] ? ' open' : ''}><summary><span class="mw-log-pos">#${r.pos + 1}</span><span class="mw-log-said">${esc(r.said || '\u2026')}</span>${r.out ? '<span class="mw-swipe-tag">left out</span>' : r.hidden ? '<span class="mw-swipe-tag">hidden, still counts</span>' : ''}${!r.read ? '<span class="mw-swipe-tag">not read</span>' : ''}</summary>
            ${r.read ? events(r.events, 8) : '<p class="mw-fine">This reply has no hidden line, so only the board (if any) was read from it.</p>'}
            ${v5 ? whyBox(ch, r.pos, n) : ''}
            <div class="mw-log-btns">${r.swipes > 1 ? `<small class="mw-fine">${r.swipes} swipes</small>` : ''}<button type="button" class="mw-text-btn" data-log-out="${r.pos}" data-log-on="${r.out ? '1' : ''}">${r.out ? 'Put back into the story' : 'Leave out of the story'}</button></div></details>`).join('')}
        ${log.length > recent.length || ui.logMore ? `<button type="button" class="mw-text-btn" data-action="log-more">${ui.logMore ? 'Show fewer' : `Show more (${log.length} replies)`}</button>` : ''}
        <p class="mw-fine">Leaving a reply out keeps it in the chat and in what Claude reads, but nothing in it counts here. Hiding it in SillyTavern does the opposite.</p></div>`);
    return out.join('');
}
