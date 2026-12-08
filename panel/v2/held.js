// 4.0.8 (her ask, 4.0.7 systems): take one thing out of what Moodweaver keeps sending, without undoing replies or
// leaving out a whole chat, like the old info board's x. Every removable item from app/model.js carries a .forget
// token; forget(ch, token, label) takes it out until a later reply brings it up again, unforget brings it back.
// heldView lists everything removable in one place (Dynamics > Story), grouped, each with an x; Removed sits under it.
import { beliefs, expectations, forgotten, possible, selfImage, threads, turningPoints, unresolvedOf } from '../../app/model.js';
import { playerName } from '../../app/chat.js';
import { BY_ID } from '../../data/catalogue.js';
import { escapeHtml as esc, shortName } from '../../engine/util.js';
import { ui } from '../../app/state.js';

const safe = f => { try { return f() ?? []; } catch { return []; } };
const STANCE = { knows: 'knows', suspects: 'suspects', believes: 'believes', denies: 'denies', drops: 'no longer believes' };
export const forgetBtn = (token, label) => token ? `<button type="button" class="v2-x" data-v2-forget="${esc(token)}" data-label="${esc(label)}" aria-label="Stop sending: ${esc(label)}">\u00d7</button>` : '';

function groups(ch) {
    const n = shortName(ch.name), u = shortName(playerName()), out = [];
    const feel = id => (BY_ID[id]?.label ?? String(id).replace(/_/g, ' ')).toLowerCase();
    const unres = ['char', 'user'].flatMap(who => safe(() => unresolvedOf(ch, who)).map(x => [`${who === 'char' ? n : u}: ${feel(x.id)}${x.at ? ` at ${shortName(x.at)}` : ''}`, x.forget, x.why]));
    out.push(['Unresolved feelings', unres]);
    // Newest first, each with the reply it came from, so two alike ("she laughed at the diner") can be told apart.
    const at = p => Number.isFinite(p) ? `message ${p + 1}` : '';
    out.push(['Turning points', [...safe(() => turningPoints(ch))].sort((a, b) => b.pos - a.pos).map(x => [x.title, x.forget, at(x.pos)])]);
    out.push(['Open threads', safe(() => threads(ch)).filter(x => x.forget).sort((a, b) => (b.when ?? 0) - (a.when ?? 0)).map(x => [x.title, x.forget, at(x.when)])]);
    out.push(['What they expect', ['char', 'user'].flatMap(who => safe(() => expectations(ch, who)).map(x => [`${who === 'char' ? n : u}: ${x.text}${x.state === 'broken' ? ' (broken)' : ''}`, x.forget, '']))]);
    out.push(['Who knows what', safe(() => beliefs(ch)).map(b => [b.claim + (b.wrong ? ' (wrong)' : ''), b.forget, b.holders.map(h => `${h.name} ${STANCE[h.stance] ?? h.stance}`).join(', ')])]);
    out.push(['Self-image', ['char', 'user'].map(who => { const s = selfImage(ch, who); return s?.quote ? [`${who === 'char' ? n : u}: \u201c${s.quote}\u201d`, s.forget, ''] : null; }).filter(Boolean)]);
    out.push(['Possible offscreen events', safe(() => possible(ch)).filter(x => x.forget).map(x => [x.text, x.forget, ''])]);
    return out.filter(([, rows]) => rows.length);
}
const MORE = 5;
export function heldView(ch) {
    if (!ch) return '';
    const gs = groups(ch), gone = forgotten(), total = gs.reduce((k, [, r]) => k + r.length, 0);
    if (!total && !gone.length) return '';
    const open = ui.v2HeldAll ?? {};
    const body = gs.map(([title, rows]) => { const all = open[title] || rows.length <= MORE + 1, shown = all ? rows : rows.slice(0, MORE);
        return `<div class="v2-held-g"><span class="v2-eyb">${esc(title)} <i>${rows.length}</i></span>${shown.map(([text, token, sub]) => `<div class="v2-held-row"><p>${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ''}</p>${forgetBtn(token, text)}</div>`).join('')}
            ${all ? '' : `<button type="button" class="v2-held-more" data-v2-held-all="${esc(title)}">Show all ${rows.length}</button>`}</div>`; }).join('');
    const removed = gone.length ? `<details class="v2-held-gone" data-anchor="held-gone"><summary>Removed <i>${gone.length}</i></summary>${gone.map(g => `<div class="v2-held-row is-gone"><p>${esc(g.text || 'Removed item')}</p><button type="button" class="v2-held-back" data-v2-unforget="${esc(g.token)}">Bring back</button></div>`).join('')}</details>` : '';
    return `<section class="v2-held" data-anchor="v2-held"><header><span class="v2-tab">Remembered</span><p>Tap \u00d7 to stop sending one. A later reply can bring it back.</p></header>${body}${removed}</section>`;
}
