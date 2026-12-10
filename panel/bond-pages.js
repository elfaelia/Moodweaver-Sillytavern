// 3.2: Bond as three pages you tap between, in the Star chart look (her pick):
//   Us: a heart map where each side is a star with a trail of where it has been, trust and fear as star rows, and
//       the shape card; then clocks, strings, the trauma bond and the meters and dials as before.
//   Web: the cast as a constellation (at most 8 stars; more and it's the list), tap a star for their ties.
//   Story: while you were away, lorebook offers, turning points down a gold thread, the shelf, recent changes.
import { bondView } from './bonds-tab.js';
import { threadsView } from './threads-card.js';
import { storyLogView } from './storylog-card.js';
import { holderOf } from '../app/note.js';
import { webNow } from '../app/web.js';
import { liveChat } from '../app/replies.js';
import { ui } from '../app/state.js';
import { settings } from '../app/settings.js';
import { computeBond, paceOf } from '../engine/bond.js';
import { DIALS, DIAL_LABELS, computeSides, dialWord } from '../engine/sides.js';
import { STARTS, START_BY_ID } from '../engine/starts.js';
import { edgeWords } from '../engine/web.js';
import { SHAPES, SHAPE_BY_ID } from '../data/catalogue/shapes.js';
import { planet, planetOf } from './planets.js';

import { heldView } from './v2/held.js';
import { isV5 } from '../app/v5/engine.js';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const PAGES = [['us', 'Us'], ['web', 'Web'], ['story', 'Story']];
const stars = (on, n = 5, cls = '') => `<span class="mw-tclock-stars ${cls}">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'is-on' : ''}"></i>`).join('')}</span>`;

export function bondPages(args, ch) {
    if (!args.bond.on) return bondView(args);
    const page = PAGES.some(([k]) => k === ui.bondPage) ? ui.bondPage : 'us', n = args.charName, u = args.userName;
    const pager = `<div class="mw-pills mw-bond-pager" role="tablist" aria-label="Bond pages">${PAGES.map(([k, l]) => `<button type="button" role="tab" data-bond-page="${k}" class="${page === k ? 'is-on' : ''}" aria-selected="${page === k}">${l}</button>`).join('')}</div>`;
    const list = settings().bondLook === 'list';
    if (page === 'web') return pager + (list ? threadsView(ch, n, u, ['web']) : webPage(ch, n, u));
    if (page === 'story') return pager + heldView(ch) + storyLogView(ch, n, u) + threadsView(ch, n, u, ['away', 'lore', 'points', 'shelf']) + bondView({ ...args, page: 'story' });
    // 3.13.15: Where they stand sits on top while the chat is young, then folds under the heart map.
    const young = (args.list ?? []).length < 3;
    // 5.1.7: on 5 the five dials (and the classic shape card, which 5 never sends) are on Dynamics \u203a Us, with their
    // \u2212 / +; here they'd only be drawn a second time, so one tap takes you there instead.
    const top = isV5(ch) ? '<button type="button" class="mw-fam-add" data-dyn-go="us">The five dials are on Dynamics \u203a Us</button>' : usTop(args, n, u, list);
    return pager + (young ? startCard(args, n, u, true) : '') + top + (young ? '' : startCard(args, n, u, false)) + threadsView(ch, n, u, ['lore', 'clocks', 'strings', 'cycle']) + bondView({ ...args, page: 'us' });
}

// 3.3 Star atlas: each dial is one line with both of them on it (gold for the character, rose for the player), words
// at its two ends, and a faint ring where each stood a few replies ago, so a drift shows without a chart to read.
const ATLAS = [['d', 'Desire', 'cold', 'burning'], ['a', 'Attach', 'loose', 'bound'], ['g', 'Regard', 'scorn', 'admire'], ['t', 'Trust', 'wary', 'trusting'], ['x', 'Fear', 'none', 'terror']];
const pct = (k, v) => Math.round(k === 'x' ? Math.max(0, Math.min(100, v)) : (Math.max(-100, Math.min(100, v)) + 100) / 2);
function usTop(args, n, u, list2 = false) {
    const { bond, list = [] } = args, cap = paceOf(bond).cap, d = computeBond(bond, args.chatLength, n, u, args.axes, list);
    const at = l => computeSides(bond, l, cap), now = at(list), was = list.length > 4 ? at(list.slice(0, list.length - 4)) : null;
    const near = Math.max(d.f ?? 0, d.r ?? 0), nearWord = (d.r ?? 0) > (d.f ?? 0) ? d.romance : d.friend;
    const mark = (who, k, ghost) => { const v = pct(k, (ghost ? was : now)[who][k]); return ghost && Math.abs(v - pct(k, now[who][k])) < 4 ? '' : `<span class="is-${who}${ghost ? ' is-was' : ''}" style="left:${v}%"></span>`; };
    const row = ([k, l, lo, hi]) => `<div class="mw-atlas-row" role="img" aria-label="${esc(`${l}: ${n} ${dialWord(k, now.c[k]) || 'neutral'}, ${u} ${dialWord(k, now.u[k]) || 'neutral'}`)}"><b>${l}</b>
        <span class="mw-atlas-tr"><small>${lo}</small><small>${hi}</small>${was ? mark('c', k, true) + mark('u', k, true) : ''}${mark('c', k)}${mark('u', k)}</span></div>`;
    const atlas = `<div class="mw-duo"><span class="mw-duo-who">${planet('gold', 34)}<b>${esc(n)}</b></span><i class="mw-duo-line" aria-hidden="true"></i><span class="mw-duo-who is-u"><b>${esc(u)}</b>${planet('rose', 30)}</span></div>
        ${nearWord ? `<p class="mw-duo-near">${esc(nearWord)}${near < 0 ? ', and cold' : ''}</p>` : ''}
        <div class="mw-atlas">${ATLAS.map(row).join('')}</div>
        <p class="mw-hint">Gold is ${esc(n)}, rose is ${esc(u)}.${was ? ' A faint ring is where each stood four replies ago.' : ''}</p>`;
    const shape = bond.extra && d.dynamic.key !== 'Strangers' ? SHAPE_BY_ID[d.dynamic.shape] : null;
    let card = '';
    if (shape) {
        const who = holderOf(shape, d, now), [a, b] = who === 'u' ? [u, n] : [n, u], move = shape.moves[(list.length + SHAPES.indexOf(shape)) % shape.moves.length];
        card = `<div class="mw-bond-block mw-shape-card" data-anchor="bond-shape"><h4>${esc(shape.label)} <small>this reply</small></h4>
            <p class="mw-shape-wants">${esc(shape.wants[0](a, b))}. ${esc(shape.wants[1](a, b))}.</p><p class="mw-shape-move"><b>Move:</b> ${esc(move)}</p>
            <p class="mw-fine">${[d.dynamic, d.second].filter(Boolean).map(c => `<span class="mw-card-tag is-${c.dark ? 'dark' : 'light'}">${esc(c.name)}</span>`).join(' ')} <button type="button" class="mw-text-btn" data-tab="dyn">Dynamics \u203a</button></p></div>`;
    }
    // Side by side (the other look): each side as a column of star rows, one per dial.
    const col = (key, name) => `<div class="mw-side-col"><div class="mw-side-name">${esc(name)}</div>${[['d', 'Desire'], ['a', 'Attach'], ['g', 'Regard'], ['t', 'Trust'], ['x', 'Fear']].map(([k, l]) => `<div class="mw-side-row"><small>${l}</small>${stars(Math.max(0, Math.round(now[key][k] / 20)), 5, k === 'x' ? 'is-cold' : '')}</div>`).join('')}</div>`;
    if (list2) return `<div class="mw-bond-block mw-us-top" data-anchor="bond-heart"><div class="mw-side-cols">${col('c', n)}${col('u', u)}</div></div>${card}`;
    return `<div class="mw-bond-block mw-us-top mw-atlas-card" data-anchor="bond-heart">${atlas}</div>${card}`;
}

// The constellation: the people awake around the focus, as stars on a ring; lines coloured by the strongest feeling
// (gold for a tie, rose for wanting, ice for fear, dashed for a secret or a threat). Over 8, it's the list only.
function webPage(ch, n, u) {
    const wn = webNow(ch, liveChat()); if (!wn) return '';
    const { web } = wn, awake = [...web.nodes.values()].filter(p => !p.dormant);
    const linked = awake.filter(p => p.kind === 'n' || p.kind === 'u' || [...web.edges.values()].some(e => (e.a === p.key || e.b === p.key) && edgeWords(e).length));
    let sky = '';
    if (linked.length >= 3 && linked.length <= 8) {
        const pos = new Map(linked.map((p, i) => { const ang = -Math.PI / 2 + i * 2 * Math.PI / linked.length; return [p.key, [50 + 33 * Math.cos(ang), 48 + 31 * Math.sin(ang)]]; }));
        const pairs = new Map();
        for (const e of web.edges.values()) if (pos.has(e.a) && pos.has(e.b) && edgeWords(e).length) { const k = [e.a, e.b].sort().join('+'); pairs.set(k, [...(pairs.get(k) ?? []), e]); }
        const lines = [...pairs.values()].map(es => {
            const f = k => es.some(e => e.flags[k]), max = k => Math.max(...es.map(e => e[k]));
            const cls = f('bound') || f('kin') ? 'is-tie' : max('w') >= 30 ? 'is-warm' : max('x') >= 30 ? 'is-cold' : 'is-faint';
            const dash = f('suspects') || f('involved') || f('harms') ? ' is-dashed' : '';
            const [[x1, y1], [x2, y2]] = [pos.get(es[0].a), pos.get(es[0].b)];
            return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="mw-wsky-line ${cls}${dash}"/>`;
        }).join('');
        const pick = ui.webStar && pos.has(ui.webStar) ? ui.webStar : '';
        sky = `<div class="mw-wsky is-lens" aria-label="The web, through the lens"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>
            ${linked.map(p => { const [x, y] = pos.get(p.key); return `<button type="button" class="mw-wsky-star${p.kind === 'n' || p.kind === 'u' ? ' is-main' : ''}${pick === p.key ? ' is-picked' : ''}" style="left:${x}%;top:${y}%" data-web-star="${esc(p.key)}" aria-pressed="${pick === p.key}">${planet(p.kind === 'n' ? 'gold' : p.kind === 'u' ? 'rose' : planetOf('cast', p.name), p.kind === 'n' || p.kind === 'u' ? 30 : 24)}<span>${esc(p.name)}</span></button>`; }).join('')}</div>
            <p class="mw-hint mw-wsky-key">Gold: together or family \u00b7 rose: wants \u00b7 blue: fear \u00b7 dashed: a secret or a threat. Tap a planet for their ties.</p>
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
    return `<div class="mw-bond-block mw-star-card mw-lens-card" data-anchor="bond-star"><h4>${esc(p.name)}${p.inScene ? ' <small>in the scene</small>' : ''}</h4>${rows.length ? `<ul class="mw-points">${rows.slice(0, 8).map(r => `<li>${r.replace(/\btogether\b/, 'is with').replace(/\bfamily\b/, 'is family of')}</li>`).join('')}</ul>` : '<p class="mw-fine">No ties yet.</p>'}</div>`;
}

// 3.13.15: Where they stand. One tap sets both sides and the meters at once (a new roleplay where they already know
// each other); then each dial can go a level up or down for either of them with big \u2212 / + buttons. It sets where
// they stand now and the story moves them on from there; \u25c6 in Two sides still holds one still.
function startCard(args, n, u, open) {
    const { bond, list = [] } = args, now = computeSides(bond, list, paceOf(bond).cap), st = bond.start, cur = START_BY_ID[st?.id];
    const said = cur ? `${cur.label}${st.by === 'auto' ? ` \u00b7 found in ${st.why || 'the card'}` : ' \u00b7 your pick'}` : 'not set';
    const pills = STARTS.map(x => `<button type="button" class="mw-start-pill" data-start="${x.id}" aria-pressed="${cur?.id === x.id}">${esc(x.label)}</button>`).join('');
    const word = (who, k) => dialWord(k, now[who][k]) || (k === 'x' ? 'no fear' : 'neutral');
    const step = (who, k, d) => `<button type="button" class="mw-step" data-side-step="${who}:${k}:${d}" aria-label="${esc(`${who === 'c' ? n : u}: ${DIAL_LABELS[k]} ${d > 0 ? 'up' : 'down'}`)}">${d > 0 ? '+' : '\u2212'}</button>`;
    const cell = (who, k) => `<div class="mw-start-cell is-${who}">${step(who, k, -1)}<span>${esc(word(who, k))}</span>${step(who, k, 1)}</div>`;
    const rows = DIALS.map(k => `<div class="mw-start-row"><b>${DIAL_LABELS[k]}</b>${cell('c', k)}${cell('u', k)}</div>`).join('');
    return `<details class="mw-bond-block mw-start-card" data-anchor="bond-start"${open ? ' open' : ''}><summary><span>Starting relationship</span><small>${esc(said)}</small></summary>
        <p class="mw-fine">Already know each other? Tap what they are, and both sides start there. The story moves them on from it.</p>
        <div class="mw-start-grid" role="group" aria-label="Where they start">${pills}</div>
        ${st?.by === 'auto' && st.why ? `<p class="mw-hint">Found by itself from ${esc(st.why)}. Tap another to change it.</p>` : ''}
        <details class="mw-start-each"${st?.sides ? ' open' : ''}><summary>Different for each of them</summary>
            ${[['c', n], ['u', u]].map(([who, name]) => `<p class="mw-fine"><b>${esc(name)}</b>${st?.sides?.[who] ? ` \u00b7 ${esc(START_BY_ID[st.sides[who]]?.label ?? '')}` : ''}</p><div class="mw-start-grid" role="group" aria-label="${esc(name)} starts">${STARTS.map(x => `<button type="button" class="mw-start-pill" data-start-side="${who}:${x.id}" aria-pressed="${st?.sides?.[who] === x.id}">${esc(x.label)}</button>`).join('')}</div>`).join('')}
            <p class="mw-fine">Sets only that side (say he has loved her for years and she only knows him). The other side stays.</p></details>
        <div class="mw-start-sides"><div class="mw-start-row is-head"><b></b><span class="is-c">${esc(n)}</span><span class="is-u">${esc(u)}</span></div>${rows}</div>
        <p class="mw-fine">\u2212 / + moves one side a level, from now on. To hold one still, use \u25c6 in Two sides further down.</p></details>`;
}
