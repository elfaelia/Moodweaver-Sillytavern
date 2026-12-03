// 3.2: Bond as three pages you tap between, in the Star chart look (her pick):
//   Us: a heart map where each side is a star with a trail of where it has been, trust and fear as star rows, and
//       the shape card; then clocks, strings, the trauma bond and the meters and dials as before.
//   Web: the cast as a constellation (at most 8 stars; more and it's the list), tap a star for their ties.
//   Story: while you were away, lorebook offers, turning points down a gold thread, the shelf, recent changes.
import { bondView } from './bonds-tab.js';
import { threadsView } from './threads-card.js';
import { holderOf } from '../app/note.js';
import { webNow } from '../app/web.js';
import { liveChat } from '../app/replies.js';
import { ui } from '../app/state.js';
import { settings } from '../app/settings.js';
import { computeBond, paceOf } from '../engine/bond.js';
import { computeSides, dialWord } from '../engine/sides.js';
import { edgeWords } from '../engine/web.js';
import { SHAPES, SHAPE_BY_ID } from '../data/catalogue/shapes.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const PAGES = [['us', 'Us'], ['web', 'Web'], ['story', 'Story']];
const stars = (on, n = 5, cls = '') => `<span class="mw-tclock-stars ${cls}">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'is-on' : ''}"></i>`).join('')}</span>`;

export function bondPages(args, ch) {
    if (!args.bond.on) return bondView(args);
    const page = PAGES.some(([k]) => k === ui.bondPage) ? ui.bondPage : 'us', n = args.charName, u = args.userName;
    const pager = `<div class="mw-pills mw-bond-pager" role="tablist" aria-label="Bond pages">${PAGES.map(([k, l]) => `<button type="button" role="tab" data-bond-page="${k}" class="${page === k ? 'is-on' : ''}" aria-selected="${page === k}">${l}</button>`).join('')}</div>`;
    const list = settings().bondLook === 'list';
    if (page === 'web') return pager + (list ? threadsView(ch, n, u, ['web']) : webPage(ch, n, u));
    if (page === 'story') return pager + threadsView(ch, n, u, ['away', 'lore', 'points', 'shelf']) + bondView({ ...args, page: 'story' });
    return pager + usTop(args, n, u, list) + threadsView(ch, n, u, ['lore', 'clocks', 'strings', 'cycle']) + bondView({ ...args, page: 'us' });
}

// The heart map: x is regard (scorn to admire), y is want (cold to wanting). Each side is a star with a trail of
// its last few replies, so a drift from contempt toward need shows at a glance.
function usTop(args, n, u, list2 = false) {
    const { bond, list = [] } = args, cap = paceOf(bond).cap, d = computeBond(bond, args.chatLength, n, u, args.axes, list);
    const at = l => computeSides(bond, l, cap), now = at(list), trail = [4, 3, 2, 1].filter(k => list.length > k).map(k => at(list.slice(0, list.length - k)));
    const pt = s => [Math.round(14 + (s.g + 100) / 200 * 244), Math.round(206 - ((s.d + s.a) / 2 + 100) / 200 * 192)];
    const star = (key, col, name) => { const pts = [...trail.map(t => pt(t[key])), pt(now[key])], [x, y] = pts.at(-1);
        return `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="1.4" stroke-dasharray="2 3" opacity=".7"/>
            ${pts.slice(0, -1).map(([a, b], i) => `<circle cx="${a}" cy="${b}" r="${1.6 + i * 0.5}" fill="${col}" opacity="${0.25 + i * 0.12}"/>`).join('')}
            <circle cx="${x}" cy="${y}" r="7" fill="${col}" class="mw-heart-star"/><text x="${x > 190 ? x - 11 : x + 11}" y="${y + 4}" text-anchor="${x > 190 ? 'end' : 'start'}" class="mw-heart-name">${esc(name)}</text>`; };
    const map = `<div class="mw-heart" role="img" aria-label="${esc(`${n}: ${dialWord('d', now.c.d) || 'neutral'}, ${dialWord('g', now.c.g) || 'neutral'}. ${u}: ${dialWord('d', now.u.d) || 'neutral'}, ${dialWord('g', now.u.g) || 'neutral'}.`)}">
        <svg viewBox="0 0 272 220" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="1" y="1" width="270" height="218" rx="14" class="mw-heart-box"/>
            <line x1="136" y1="10" x2="136" y2="210" class="mw-heart-axis"/><line x1="10" y1="110" x2="262" y2="110" class="mw-heart-axis"/>
            <text x="14" y="24" class="mw-heart-corner">wants, scorns</text><text x="258" y="24" text-anchor="end" class="mw-heart-corner">wants, admires</text>
            <text x="14" y="208" class="mw-heart-corner">cold, scorns</text><text x="258" y="208" text-anchor="end" class="mw-heart-corner">cold, admires</text>
            ${star('c', 'var(--mw-gold)', n)}${star('u', '#e89bb4', u)}</svg></div>`;
    const rows = (key, name) => `<div class="mw-heart-rows"><b>${esc(name)}</b><span><small>Trust</small>${stars(Math.max(0, Math.round(now[key].t / 20)))}</span><span><small>Fear</small>${stars(Math.round(now[key].x / 20), 5, 'is-cold')}</span></div>`;
    const shape = bond.extra && d.dynamic.key !== 'Strangers' ? SHAPE_BY_ID[d.dynamic.shape] : null;
    let card = '';
    if (shape) {
        const who = holderOf(shape, d, now), [a, b] = who === 'u' ? [u, n] : [n, u], move = shape.moves[(list.length + SHAPES.indexOf(shape)) % shape.moves.length];
        card = `<div class="mw-bond-block mw-shape-card" data-anchor="bond-shape"><h4>${esc(shape.label)} <small>this reply</small></h4>
            <p class="mw-shape-wants">${esc(shape.wants[0](a, b))}. ${esc(shape.wants[1](a, b))}.</p><p class="mw-shape-move"><b>Move:</b> ${esc(move)}</p>
            <p class="mw-fine">${[d.dynamic, d.second].filter(Boolean).map(c => `<span class="mw-card-tag is-${c.dark ? 'dark' : 'light'}">${esc(c.name)}</span>`).join(' ')} <button type="button" class="mw-text-btn" data-tab="dyn">Shapes and cards \u203a</button></p></div>`;
    }
    // Side by side (the other look): each side as a column of star rows, one per dial.
    const col = (key, name) => `<div class="mw-side-col"><div class="mw-side-name">${esc(name)}</div>${[['d', 'Desire'], ['a', 'Attach'], ['g', 'Regard'], ['t', 'Trust'], ['x', 'Fear']].map(([k, l]) => `<div class="mw-side-row"><small>${l}</small>${stars(Math.max(0, Math.round(now[key][k] / 20)), 5, k === 'x' ? 'is-cold' : '')}</div>`).join('')}</div>`;
    if (list2) return `<div class="mw-bond-block mw-us-top" data-anchor="bond-heart"><div class="mw-side-cols">${col('c', n)}${col('u', u)}</div></div>${card}`;
    return `<div class="mw-bond-block mw-us-top" data-anchor="bond-heart">${map}<div class="mw-heart-pair">${rows('c', n)}${rows('u', u)}</div></div>${card}`;
}

// The constellation: the people awake around the focus, as stars on a ring; lines coloured by the strongest feeling
// (gold for a tie, rose for wanting, ice for fear, dashed for a secret or a threat). Over 8, it's the list only.
function webPage(ch, n, u) {
    const wn = webNow(ch, liveChat()); if (!wn) return '';
    const { web } = wn, awake = [...web.nodes.values()].filter(p => !p.dormant);
    const linked = awake.filter(p => p.kind === 'n' || p.kind === 'u' || [...web.edges.values()].some(e => (e.a === p.key || e.b === p.key) && edgeWords(e).length));
    let sky = '';
    if (linked.length >= 3 && linked.length <= 8) {
        const pos = new Map(linked.map((p, i) => { const ang = -Math.PI / 2 + i * 2 * Math.PI / linked.length; return [p.key, [50 + 36 * Math.cos(ang), 50 + 34 * Math.sin(ang)]]; }));
        const pairs = new Map();
        for (const e of web.edges.values()) if (pos.has(e.a) && pos.has(e.b) && edgeWords(e).length) { const k = [e.a, e.b].sort().join('+'); pairs.set(k, [...(pairs.get(k) ?? []), e]); }
        const lines = [...pairs.values()].map(es => {
            const f = k => es.some(e => e.flags[k]), max = k => Math.max(...es.map(e => e[k]));
            const cls = f('bound') || f('kin') ? 'is-tie' : max('w') >= 30 ? 'is-warm' : max('x') >= 30 ? 'is-cold' : 'is-faint';
            const dash = f('suspects') || f('involved') || f('harms') ? ' is-dashed' : '';
            const [[x1, y1], [x2, y2]] = [pos.get(es[0].a), pos.get(es[0].b)];
            return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="mw-sky-line ${cls}${dash}"/>`;
        }).join('');
        const pick = ui.webStar && pos.has(ui.webStar) ? ui.webStar : '';
        sky = `<div class="mw-sky" aria-label="The web as stars"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>
            ${linked.map(p => { const [x, y] = pos.get(p.key); return `<button type="button" class="mw-sky-star${p.kind === 'n' || p.kind === 'u' ? ' is-main' : ''}${pick === p.key ? ' is-picked' : ''}" style="left:${x}%;top:${y}%" data-web-star="${esc(p.key)}" aria-pressed="${pick === p.key}"><i></i><span>${esc(p.name)}</span></button>`; }).join('')}</div>
            <p class="mw-fine mw-sky-key">Gold: together or family \u00b7 rose: wants \u00b7 blue: fear \u00b7 dashed: a secret or a threat. Tap a star.</p>
            ${pick ? starCard(web, pick) : ''}`;
    }
    return `${sky}${threadsView(ch, n, u, ['web'])}`;
}
function starCard(web, key) {
    const p = web.nodes.get(key), name = k => web.nodes.get(k)?.name ?? k, rows = [];
    for (const e of web.edges.values()) {
        if (e.a === key && edgeWords(e).length) rows.push(`${esc(p.name)} ${edgeWords(e).map(esc).join(', ')} ${esc(name(e.b))}`);
        else if (e.b === key && edgeWords(e).length && !(e.flags.bound || e.flags.kin)) rows.push(`${esc(name(e.a))} ${edgeWords(e).map(esc).join(', ')} ${esc(p.name)}`);
    }
    return `<div class="mw-bond-block mw-star-card" data-anchor="bond-star"><h4>${esc(p.name)}${p.inScene ? ' <small>in the scene</small>' : ''}</h4>${rows.length ? `<ul class="mw-points">${rows.slice(0, 8).map(r => `<li>${r.replace(/\btogether\b/, 'is with').replace(/\bfamily\b/, 'is family of')}</li>`).join('')}</ul>` : '<p class="mw-fine">No ties yet.</p>'}</div>`;
}
