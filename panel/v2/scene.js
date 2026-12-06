// 4.0.1 Scene (round thirteen): the header and the dynamic's arch as one block, then the room as a filled plate with
// a grainy rim. The two main people sit on it as their own planets with a dotted thread between them (a small long
// star at its middle); side characters in the scene sit on the plate as small moons, the ones off scene on the bare
// canvas around it. The rim is named only by words along it. Every body is one tap: a person opens their page, the
// thread and the arch open Dynamics.
import { escapeHtml as esc, shortName } from '../../engine/util.js';
import { art, castMoon, longStar, star4 } from './art.js';
import { forgetBtn } from './held.js';

// Where things sit, in the room's own 402 x 300 frame (the plate's ellipse: centre 201,140; radii 186 x 104).
const CX = 201, CY = 140, RX = 186, RY = 104;
const CHAR = [124, 128], USER = [288, 150];
const IN_SLOTS = [[212, 70], [302, 92], [104, 206], [228, 210], [160, 62], [334, 176], [60, 150]];
const OUT_SLOTS = [[36, 22], [366, 22], [26, 278], [376, 278], [118, 284], [286, 284]];
const first = n => { const s = shortName(n ?? '') || String(n ?? ''); return esc(s.length > 12 ? s.split(/\s+/)[0] : s); };

export function sceneHead({ place, rest, when, dyn, under, hasBond }) {
    const long = place.length > 18 ? ' is-long' : place.length > 12 ? ' is-mid' : '';
    const name = dyn || (hasBond ? 'Forming' : 'No dynamic yet');
    return `<div class="v2-sc-top">
        <header class="v2-sc-head"><span class="v2-eyb">Scene</span><h1 class="v2-title${long}">${esc(place)}</h1>${when || rest ? `<p class="v2-col">${[when, rest].filter(Boolean).map(esc).join('<br>')}</p>` : ''}</header>
        <button type="button" class="v2-arch" data-dock="us" aria-label="Open Dynamics: ${esc(name)}" style="--w:url(${art('arch')})">
            <svg class="v2-arch-tx" viewBox="0 0 150 80" aria-hidden="true"><path id="mw-v2-ap" d="M16 78A59 59 0 0 1 134 78" fill="none"/><text><textPath href="#mw-v2-ap" startOffset="50%" text-anchor="middle">the dynamic</textPath></text></svg>
            ${longStar(70, 'v2-arch-spark')}${star4(12, 'v2-tw1')}${star4(9, 'v2-tw2')}
            <span class="v2-arch-name${name.length > 13 ? ' is-long' : ''}">${esc(name)}</span></button>
        ${under ? `<p class="v2-under">underneath<i>${esc(under)}</i></p>` : ''}
    </div>`;
}

export function sceneRoom({ charName, userName, charWord, userWord, cast, hasBond, near }) {
    const here = cast.filter(p => p.inScene), away = cast.filter(p => !p.inScene);
    const inShown = here.slice(0, IN_SLOTS.length), outShown = away.slice(0, OUT_SLOTS.length);
    const moon = (p, [x, y], size, dim) => `<button type="button" class="v2-body is-cast${dim ? ' is-away' : ''}" data-who="cast" data-cast-id="${esc(p.id)}" style="left:${x}px;top:${y}px" aria-label="Open ${esc(p.name)}${dim ? ', off scene' : ''}"><img src="${art(`cast-${castMoon(p.name)}`)}" alt="" width="${size}" height="${size}" decoding="async"><span class="v2-nm${dim ? ' is-dim' : ''}">${first(p.name)}</span></button>`;
    const [ex, ey] = CHAR, [lx, ly] = USER, mx = (ex + lx) / 2 + 6, my = (ey + ly) / 2 + 26;
    // The thread's weight follows how near they are; a cold bond thins it.
    const w = hasBond ? (1.4 + Math.max(0, near) / 100 * 1.4).toFixed(1) : '1.2';
    return `<div class="v2-room" role="group" aria-label="Who is in the room">
        <img class="v2-plate" src="${art('plate')}" alt="" decoding="async">
        <svg class="v2-rim" viewBox="0 0 402 300" aria-hidden="true">
            <path id="mw-v2-rt" d="M${CX - RX - 12} ${CY}A${RX + 12} ${RY + 12} 0 0 1 ${CX + RX + 12} ${CY}" fill="none"/><path id="mw-v2-rb" d="M${CX - RX - 20} ${CY}A${RX + 20} ${RY + 20} 0 0 0 ${CX + RX + 20} ${CY}" fill="none"/>
            <text><textPath href="#mw-v2-rt" startOffset="28%" text-anchor="middle">In the room</textPath></text>
            <text class="is-lo"><textPath href="#mw-v2-rb" startOffset="50%" text-anchor="middle">Nearby \u00b7 Elsewhere</textPath></text>
            <path class="v2-bond${hasBond ? '' : ' is-off'}${near < 0 ? ' is-cold' : ''}" style="stroke-width:${w}" d="M${ex + 44} ${ey + 14}Q${mx.toFixed(0)} ${my.toFixed(0)} ${lx - 22} ${ly + 8}"/>
        </svg>
        <button type="button" class="v2-bond-star" data-dock="us" style="left:${mx.toFixed(0)}px;top:${((ey + ly) / 2 + 11).toFixed(0)}px" aria-label="Open Dynamics">${longStar(18)}</button>
        <button type="button" class="v2-body is-char" data-dock="char" style="left:${ex}px;top:${ey}px" aria-label="Open ${esc(charName)}"><img src="${art('gold')}" alt="" width="172" height="80" decoding="async"><span class="v2-nm is-main">${first(charName)}${charWord ? `<small>${esc(charWord)}</small>` : ''}</span></button>
        <button type="button" class="v2-body is-user" data-dock="user" style="left:${lx}px;top:${ly}px" aria-label="Open ${esc(userName)}"><img src="${art('rose')}" alt="" width="50" height="50" decoding="async"><span class="v2-nm is-main">${first(userName)}${userWord ? `<small>${esc(userWord)}</small>` : ''}</span></button>
        ${inShown.map((p, i) => moon(p, IN_SLOTS[i], 28, false)).join('')}${outShown.map((p, i) => moon(p, OUT_SLOTS[i], 24, true)).join('')}
    </div>`;
}

// The beat: what kind of moment this is, and its tension as a row of ten drawn stars. 4.3.0: tension is six kinds
// (romantic, conflict, under strain, danger, suspense, social stakes) and never one number, so the stars are the
// strongest kind now; solid = where it stood the three replies before, pale violet = what it has risen by, hollow =
// what it has fallen by. The next kinds that are up at all sit under it as small words. Hold normal life is her
// switch: nothing new comes in from outside until it's lifted.
export function beatPanel({ b, list, kinds = [], hold = false, dyn, cue, near, nearWord, cold }) {
    const lead = kinds[0], prev = list.slice(-6, -3);
    const now = lead?.level ?? 0, before = lead && prev.length ? Math.round(prev.reduce((a, x) => a + (x.kinds?.[lead.kind] ?? 0), 0) / prev.length / 10) : now;
    const dir = now > before ? 'rising' : now < before ? 'falling' : 'steady';
    const stars = Array.from({ length: 10 }, (_, i) => { const v = i + 1, c = v <= Math.min(now, before) ? 'on' : dir === 'rising' && v <= now ? 'new' : dir === 'falling' && v <= before ? 'was' : 'off'; return star4(14, `v2-ts is-${c}`); }).join('');
    const words = lead && now > 0 ? `${lead.label} ${now} of 10, ${dir}${dir === 'steady' ? '' : ` from ${before}`}` : 'Quiet';
    const more = kinds.slice(1).filter(k => k.level > 0).slice(0, 3).map(k => `<span><b>${esc(k.label)}</b> ${k.level}${k.rising ? '\u2191' : ''}</span>`).join('');
    return `<section class="v2-panel v2-beat"><span class="v2-tab">The beat</span><b class="v2-beat-name">${esc(b.title)}</b>
        <div class="v2-beat-t"><small>${esc(words)}</small><span class="v2-trow" role="img" aria-label="${esc(words)}">${stars}</span></div>
        ${more ? `<div class="v2-beat-more">${more}</div>` : ''}
        ${dyn ? `<button type="button" class="v2-beat-dyn" data-dock="us"><span><b>${esc(dyn)}</b>${cue ? `${esc(cue)}` : ''}</span>${nearWord ? `<span class="v2-beat-near${cold ? ' is-cold' : ''}"><small>${esc(nearWord)}</small><i aria-hidden="true"><b style="width:${Math.round((near + 100) / 2)}%"></b></i></span>` : ''}</button>` : ''}
        <button type="button" class="v2-hold" data-v2-hold aria-pressed="${hold}"><i aria-hidden="true"></i><span><b>Hold normal life</b><small>${hold ? 'On: nothing new from outside' : 'Off'}</small></span></button></section>`;
}
// What may have happened off scene (until it's confirmed) and the holds someone has over someone.
export function maybePanels(pos, lev) {
    if (!pos.length && !lev.length) return '';
    const p = pos.slice(-2).reverse(), l = lev.slice(0, 2);
    return `<div class="v2-duo">${p.length ? `<div class="v2-panel"><span class="v2-tab is-o">Possible</span>${p.map(x => `<div class="v2-duo-i"><p class="v2-duo-t">${esc(x.text)}</p>${forgetBtn(x.forget, x.text)}</div>${x.confirmed ? '<small>confirmed</small>' : `<button type="button" class="v2-more" data-v2-confirm="${esc(x.id)}">Confirm</button>`}`).join('')}</div>` : ''}
        ${l.length ? `<div class="v2-panel"><span class="v2-tab is-o">Leverage</span>${l.map(x => `<p class="v2-duo-t">${esc(x.what)}</p><small>held by ${esc(x.where)}</small>`).join('')}</div>` : ''}</div>`;
}
