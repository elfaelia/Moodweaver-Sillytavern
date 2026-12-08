// 3.3 Sky chart: the person whose page this is sits low in the middle like a rising planet, and everyone they know is
// placed on three arcs above, closest first. Each arc holds a set number and spreads its people evenly, so nobody
// overlaps however many there are; past fifteen, the rest wait in a "more" fold as plain rows. Every planet is a
// button with the same data-peer the old list used, so picking someone works exactly as before.
import { escapeHtml as esc } from '../engine/util.js';
import { activeRelationshipTags, activeSharedTags } from '../engine/relationships.js';
import { planet, planetOf } from './planets.js';

// Rings are spaced evenly both across and up, so the gap between two rings is the same at the sides as at the top.
const ARCS = [{ cap: 3, rx: 19, ry: 30, size: 40 }, { cap: 5, rx: 32, ry: 56, size: 34 }, { cap: 7, rx: 46, ry: 82, size: 30 }];
const SHOWN = ARCS.reduce((n, a) => n + a.cap, 0);
const sum = o => Object.values(o?.moods ?? {}).reduce((t, v) => t + Math.max(0, Number(v) || 0), 0);
// How close someone is: everything set between them, the main counterpart first, the scene before the rest.
const closeness = (p, main) => (p.key === main ? 1e6 : 0) + sum(p.relation) + sum(p.pair) + (p.offScene ? 0 : 60);
// The name on a planet: the first word, unless that is only a title (Mrs Delacroix shows Delacroix).
const TITLE = /^(mr|mrs|ms|miss|dr|doctor|det|detective|officer|sgt|sergeant|capt|captain|father|sister|aunt|uncle|lady|lord|sir|madam|professor|prof)\.?$/i;
const shortOf = name => { const w = String(name).split(/\s+/).filter(Boolean); return w.length > 1 && TITLE.test(w[0]) ? w[1] : w[0] ?? ''; };
const tagLine = p => [...(p.pair ? activeSharedTags(p.pair) : []), ...(p.relation ? activeRelationshipTags(p.relation) : [])].slice(0, 2).map(t => t.label).join(', ');

// peers: from app/chat.js peers(); kindOf(p) gives a planet kind; center: { kind, name }; main: the counterpart's key.
export function peopleSky({ peers, selectedKey, kindOf, center, main }) {
    if (!peers.length) return '';
    const sorted = [...peers].sort((a, b) => closeness(b, main) - closeness(a, main)), shown = sorted.slice(0, SHOWN), rest = sorted.slice(SHOWN);
    // Fill arcs in order, then spread each arc's people evenly between 24 and 156 degrees (clear of the bottom edge).
    const placed = []; let i = 0;
    ARCS.forEach((arc, k) => {
        const on = shown.slice(i, i + arc.cap); i += arc.cap;
        on.forEach((p, j) => { const deg = on.length === 1 ? 90 : 24 + (132 * (j + .5)) / on.length, t = deg * Math.PI / 180;
            placed.push({ p, k, x: 50 - arc.rx * Math.cos(t), y: 96 - arc.ry * Math.sin(t), size: arc.size }); });
    });
    const used = Math.max(...placed.map(x => x.k)) + 1, depth = ARCS[used - 1].ry + 14, H = 130 + used * 56;
    // Each name gets the room to its nearest neighbour (in px on a 372px-wide chart), so labels never run together.
    const px = q => [q.x * 3.72, (q.y - (96 - depth)) / depth * H];
    for (const q of placed) { const [x, y] = px(q); q.room = Math.max(44, Math.min(84, ...placed.filter(o => o !== q).map(o => { const [a, b] = px(o); return Math.abs(b - y) < 30 ? Math.abs(a - x) - 6 : 99; }))); }
    const btn = ({ p, x, y, size, room }) => `<button type="button" class="mw-sky-p${p.key === selectedKey ? ' is-picked' : ''}${p.offScene ? ' is-away' : ''}" style="left:${x.toFixed(1)}%;top:${((y - (96 - depth)) / depth * 100).toFixed(1)}%" data-peer="${esc(p.key)}" data-filter-item="peers" aria-pressed="${p.key === selectedKey}" aria-label="${esc(`${p.name}${tagLine(p) ? `: ${tagLine(p)}` : ''}`)}">${planet(kindOf(p), size)}<span style="max-width:${Math.round(room)}px">${esc(shortOf(p.name))}</span></button>`;
    const arcs = ARCS.slice(0, used).map((a, k) => `<ellipse cx="50" cy="${(96 - (96 - depth)) / depth * 100}" rx="${a.rx}" ry="${a.ry / depth * 100}" class="mw-sky-arc${k ? ' is-far' : ''}"/>`).join('');
    const more = rest.length ? `<details class="mw-sky-more" data-anchor="sky-more"><summary>${rest.length} more ${rest.length === 1 ? 'person' : 'people'}</summary>${rest.map(p => `<button type="button" class="mw-sky-row${p.key === selectedKey ? ' is-picked' : ''}" data-peer="${esc(p.key)}" data-filter-item="peers" aria-pressed="${p.key === selectedKey}">${planet(kindOf(p), 28)}<b>${esc(p.name)}</b><small>${esc(tagLine(p) || p.role)}</small></button>`).join('')}</details>` : '';
    return `<section class="mw-people-sky" data-anchor="people-sky" aria-label="${esc(center.name)}\u2019s people">
        <div class="mw-sky-chart" style="--h:${H}px"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${arcs}</svg>
            ${placed.map(btn).join('')}<span class="mw-sky-center">${planet(center.kind, 64)}</span></div>
        <p class="mw-hint">Closer rings mean closer ties. Tap someone to see the two of them below.</p>${more}</section>`;
}
export { planetOf };
