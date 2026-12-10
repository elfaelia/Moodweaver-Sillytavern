// 4.3.3 (new look, part 2): Story > Swipes, from round thirteen. The newest reply that has more than one swipe:
// your message above it on a paper slip, two swipes side by side under arches (the one on show, and the one you
// pick from the numbers), what turns out differently between them, and what happens in each. Nothing here
// leans toward one swipe: both arches are drawn the same, the one on show only carries its tag.
import { compareTarget, swipesOf } from '../../app/storylog.js';
import { liveChat } from '../../app/replies.js';
import { playerName } from '../../app/chat.js';
import { BY_ID } from '../../data/catalogue.js';
import { ui } from '../../app/state.js';
import { escapeHtml as esc, shortName } from '../../engine/util.js';
import { art, star4 } from './art.js';

const safe = (f, d = null) => { try { return f() ?? d; } catch { return d; } };
const label = id => (BY_ID[id]?.label ?? id).split('/')[0].trim().toLowerCase();
const plain = s => String(s ?? '').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const cut = (s, n) => s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n) > n * 0.6 ? s.lastIndexOf(' ', n) : n)}\u2026`;
// One row of the table: what it is, and its value in each swipe.
function what(d, n, u) {
    if (d.k === 'dynamic') return 'Dynamic';
    if (d.k === 'feeling') return `${n}: ${label(d.id)}`;
    if (d.k === 'you') return `${u}: ${label(d.id)}`;
    if (d.k === 'dial') return `${n}: ${d.id}`;
    if (d.k === 'your dial') return `${u}: ${d.id}`;
    return String(d.id ?? d.k).replace(/^./, c => c.toUpperCase());
}
const val = v => v === null || v === undefined || v === '' ? 'none' : String(v);
export function swipesTitle(ch) { const m = safe(() => compareTarget(ch, liveChat())); return m ? `${(m.swipes?.length ?? 1)} swipes` : ''; }
export function swipesPage(ch) {
    const chat = liveChat(), m = safe(() => compareTarget(ch, chat));
    if (!m) return '<div class="v2-story"><p class="v2-empty">No reply has a second swipe yet.</p></div>';
    const rows = safe(() => swipesOf(ch, m), []), on = rows.find(r => r.on) ?? rows[0];
    const others = rows.filter(r => r !== on), other = others.find(r => r.i === ui.swipeSel) ?? [...others].reverse().find(r => String(r.said ?? '').trim()) ?? others[0];
    if (!on || !other) return '<div class="v2-story"><p class="v2-empty">No reply has a second swipe yet.</p></div>';
    const n = shortName(ch.name), u = shortName(playerName());
    const at = chat.indexOf(m), mine = [...chat.slice(0, at)].reverse().find(x => x?.is_user && !x.is_system);
    const pick = `<div class="v2-swn" role="group" aria-label="Swipes">${rows.map(r => `<button type="button" ${r === on ? 'disabled' : `data-swipe-sel="${r.i}"`} aria-pressed="${r === other}" class="${r === on ? 'is-show' : ''}"><b>${r.i + 1}</b>${r === on ? '<small>on show</small>' : ''}</button>`).join('')}</div>`;
    const slip = mine ? `<div class="v2-slip"><span class="v2-eyb">Your message</span><p>${esc(cut(plain(mine.mes), 110))}</p></div>` : '';
    const arch = r => `<figure class="v2-arch" style="--w:url(${art('half')})">${star4(12, 'v2-arch-st')}<blockquote>${String(r.said ?? '').trim() ? esc(cut(r.said, 170)) : '<small>Empty swipe: no text came back (a stopped or failed reply).</small>'}</blockquote><figcaption class="v2-tab${r === on ? '' : ' is-o'}">${r === on ? `Swipe ${r.i + 1} \u00b7 on show` : `Swipe ${r.i + 1}`}</figcaption></figure>`;
    const diff = other.diff ?? [];
    const table = !on.point || !other.point ? `<p class="v2-sw-none">${!other.read || !on.read ? 'One of these has no hidden line, so nothing in it counts.' : 'Written before 4.0, so only what each says is shown.'}</p>`
        : diff.length ? diff.slice(0, 10).map(d => `<div class="v2-swr"><span>${esc(val(d.a))}</span><small>${esc(what(d, n, u))}</small><span>${esc(val(d.b))}</span></div>`).join('')
        : '<p class="v2-sw-none">No differences in the story.</p>';
    const evs = r => { const l = (r.events ?? []).filter(e => e.sig !== 'small').slice(0, 4); return l.length ? `<ul>${l.map(e => `<li class="is-${e.sig}">${esc(e.text)}</li>`).join('')}</ul>` : '<p class="v2-sw-none">no difference</p>'; };
    return `<div class="v2-story v2-swipes">${pick}${slip}<div class="v2-arches${slip ? ' has-slip' : ''}">${arch(on)}${arch(other)}</div>
        <section class="v2-panel v2-swt"><span class="v2-tab">Differences</span><div class="v2-swh"><b>Swipe ${on.i + 1}</b><b>Swipe ${other.i + 1}</b></div>${table}</section>
        <section class="v2-swev"><div><span class="v2-eyb">In swipe ${on.i + 1}</span>${evs(on)}</div><div><span class="v2-eyb">In swipe ${other.i + 1}</span>${evs(other)}</div></section></div>`;
}
