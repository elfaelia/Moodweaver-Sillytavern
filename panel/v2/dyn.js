// 4.1.2 (new look, part 2): Dynamics, from round thirteen. The page opens with a dome: a half-disc window with the two
// of them on one orbit and the dynamic's name, cut flat by the was / now / underneath strip. Under the words (Dynamics,
// Bonds, Turn-ons, Intimacy) a squared switch picks one of four views:
//   Us        what each wants, the five dials mirrored (his left, hers right; now and where it settles), power and
//             what it rests on, and what each has come to expect (each with its x).
//   Patterns  the newest pattern in a medallion, then Now (raised), Changing (dashed), Underneath (a well).
//   History   big changes to keep, soften or undo; which way each dial has been heading; where attachment and fear
//             came from.
//   Choose    the old controls: who they are, who names the dynamic, underneath, by nature, and the catalogue (which
//             stays folded until opened, so the page never lists every dynamic).
// All data from app/model.js (read only); the x and keep/soften/undo go through its actions, which bump run.uiRev.
import { bigChanges, dials, dynamicNames, expectations, patterns, profile, wants } from '../../app/model.js';
import { storyLog } from '../../app/storylog.js';
import { playerName } from '../../app/chat.js';
import { ui } from '../../app/state.js';
import { dynamicRows } from '../../engine/bond.js';
import { fill } from '../../engine/dynamics.js';
import { pronounize } from '../../engine/pronouns.js';
import { escapeHtml as esc, shortName } from '../../engine/util.js';
import { art, star4 } from './art.js';
import { forgetBtn } from './held.js';

const safe = (f, d = []) => { try { return f() ?? d; } catch { return d; } };
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t;
export const DYN_SUBS = [['us', 'Us'], ['patterns', 'Patterns'], ['history', 'History'], ['choose', 'Choose']];
export const dynSub = () => DYN_SUBS.some(([k]) => k === ui.dynSub) ? ui.dynSub : 'us';

// What a dynamic means, in a line, from the catalogue (its name may be filled with their names).
function cueOf(name, n, u) {
    const r = dynamicRows().find(x => x[0] === name || fill(x[0], n, u) === name);
    try { return r ? cap(pronounize(r[2](n, u), n, u)) : ''; } catch { return ''; }
}
// How many replies in a row the story has read this dynamic, counting back from the newest.
function heldFor(ch, now) {
    if (!now) return 0;
    const log = safe(() => storyLog(ch)); let k = 0;
    for (let i = log.length - 1; i >= 0; i--) { const dy = log[i].point?.dy; if (!dy) continue; if (dy !== now) break; k++; }
    return k;
}

export function dynHero(ch) {
    const n = shortName(ch.name), u = shortName(playerName()), names = safe(() => dynamicNames(ch), {}), now = names.now;
    const held = heldFor(ch, now), cell = (k, label, v) => `<div class="${k === 'now' ? 'is-on' : ''}"><span>${label}</span><b>${esc(v || '\u2014')}</b></div>`;
    return `<figure class="v2-dome" style="--w:url(${art('half')})"><img class="v2-dome-bond" src="${art('bond')}" alt="" decoding="async">
        <img class="v2-dome-p is-char" src="${art('gold')}" alt="" decoding="async"><img class="v2-dome-p is-user" src="${art('rose')}" alt="" decoding="async">
        <figcaption><span class="v2-eyb">${esc(n)} and ${esc(u)}</span><h1>${esc(now ?? 'Not yet named')}</h1>${held > 1 ? `<small class="v2-rl">${held} replies</small>` : ''}</figcaption></figure>
        <div class="v2-wnu">${cell('was', 'was', names.was)}${cell('now', 'now', now)}${cell('under', 'underneath', names.underneath)}</div>`;
}
export function dynSeg() {
    const at = dynSub();
    return `<div class="v2-seg v2-dyn-seg" role="group" aria-label="Views" style="--n:${DYN_SUBS.length}">${DYN_SUBS.map(([k, l]) => `<button type="button" data-dyn-sub="${k}" aria-pressed="${k === at}">${l}</button>`).join('')}</div>`;
}

// ---- Us ----
// Each bar grows out from the dial's name by how strong it is; below zero (scorn, distrust) it's drawn hollow.
const pct = v => Math.min(100, Math.abs(v));
const ten = v => Math.round(v / 10);
function dialRows(rows, n, u) {
    if (!rows.length) return '';
    const neg = v => v < 0 ? ' class="is-neg"' : '';
    const row = d => `<div class="v2-dl"><span class="v">${ten(d.char.now)}</span><span class="v2-trk is-l"><i${neg(d.char.now)} style="width:${pct(d.char.now)}%"></i><b style="right:${pct(d.char.settles)}%"></b></span><span class="lb">${esc(d.label)}</span><span class="v2-trk is-r"><i${neg(d.user.now)} style="width:${pct(d.user.now)}%"></i><b style="left:${pct(d.user.settles)}%"></b></span><span class="v">${ten(d.user.now)}</span></div>`;
    return `<section class="v2-well v2-dials"><div class="v2-dk"><span class="him">${esc(n)}</span><span><i class="kn"></i>now <i class="ks"></i>settles</span><span class="her">${esc(u)}</span></div>${rows.map(row).join('')}</section>`;
}
function usView(ch, n, u) {
    const w = safe(() => wants(ch), {}), pc = safe(() => profile(ch, 'char'), null), pu = safe(() => profile(ch, 'user'), null);
    const want = (who, name, text) => `<div class="v2-panel v2-want is-${who}"><span class="v2-eyb">${esc(name)} wants</span><b class="${text ? '' : 'is-none'}">${esc(text || 'Nothing named yet')}</b></div>`;
    const lean = pc?.power?.leans, power = pc ? `<section class="v2-panel v2-power"><span class="v2-tab is-o">Between them</span>
        ${pc.frame ? `<p class="v2-frame">${esc(cap(pc.frame))}</p>` : ''}
        <div class="v2-lean"><span>Power</span><b>${lean === 'char' ? `leans to ${esc(n)}` : lean === 'user' ? `leans to ${esc(u)}` : 'even'}</b>
            <span class="v2-scale" aria-hidden="true"><i style="left:${lean === 'char' ? 22 : lean === 'user' ? 78 : 50}%"></i></span></div>
        ${(pc.power.sources ?? []).slice(-4).reverse().map(s => `<p class="v2-src"><i class="is-${s.who}"></i>${esc(s.text)}</p>`).join('')}</section>` : '';
    const exp = [['char', n], ['user', u]].flatMap(([who, name]) => safe(() => expectations(ch, who)).map(e => [name, e]));
    const expBox = exp.length ? `<section class="v2-dash v2-exp"><span class="v2-tab is-o">What they expect</span>${exp.map(([name, e]) => `<div class="v2-held-row"><p><b>${esc(name)}</b> ${esc(e.text)}${e.state === 'broken' ? ' <em class="v2-broken">broken</em>' : ''}</p>${forgetBtn(e.forget, `${name}: ${e.text}`)}</div>`).join('')}</section>` : '';
    return `<div class="v2-wants">${want('char', n, w.char)}${want('user', u, w.user)}</div>${dialRows(safe(() => dials(ch)), n, u)}${power}${expBox}`;
}

// ---- Patterns ----
const PHASE = { active: 'full', secondary: 'alongside', emerging: 'forming', fading: 'fading', underlying: 'under' };
const STATE = { active: 'active', secondary: 'alongside', emerging: 'forming', fading: 'fading', underlying: '' };
function patternsView(ch, n, u) {
    const list = safe(() => patterns(ch));
    if (!list.length) return '<p class="v2-empty">Patterns show once the story has a few replies read.</p>';
    const fresh = [...list].filter(p => p.state === 'emerging').sort((a, b) => (b.firstSeen ?? 0) - (a.firstSeen ?? 0))[0] ?? list.find(p => p.state === 'active') ?? list[0];
    const row = p => `<div class="v2-pr"><img src="${art(`ph-${PHASE[p.state] ?? 'full'}`)}" alt="" decoding="async"><div><b>${esc(p.name)}</b><small>${esc(cueOf(p.name, n, u) || p.words || '')}</small></div><span class="v2-sw">${STATE[p.state] ?? ''}</span></div>`;
    const grp = (cls, tab, rows) => rows.length ? `<section class="${cls} v2-grp"><span class="v2-tab${cls === 'v2-panel' ? '' : ' is-o'}">${tab}</span>${rows.map(row).join('')}</section>` : '';
    const medal = `<section class="v2-sight"><figure class="v2-medal" style="--w:url(${art('medal')})">${star4(54, 'v2-medal-star')}${fresh.state === 'emerging' ? '<span class="v2-new">New</span>' : ''}</figure>
        <div class="v2-stx"><span class="v2-eyb">${fresh.firstSeen != null ? `First seen \u00b7 message ${fresh.firstSeen + 1}` : 'Pattern'}</span><b>${esc(fresh.name)}</b><small>${esc(cueOf(fresh.name, n, u) || fresh.words || '')}</small>${fresh.why ? `<p class="v2-why">\u201c${esc(fresh.why)}\u201d</p>` : ''}</div></section>`;
    return medal + grp('v2-panel', 'Now', list.filter(p => ['active', 'secondary'].includes(p.state)))
        + grp('v2-dash', 'Changing', list.filter(p => ['emerging', 'fading'].includes(p.state)))
        + grp('v2-well', 'Underneath', list.filter(p => p.state === 'underlying'));
}

// ---- History ----
function historyView(ch, n, u) {
    const big = safe(() => bigChanges(ch)), pc = safe(() => profile(ch, 'char'), null), pu = safe(() => profile(ch, 'user'), null);
    const bigBox = big.length ? `<section class="v2-panel v2-big"><span class="v2-tab">Big changes</span>${big.map(c => `<div class="v2-bigrow"><p>${esc(c.text)}</p>
        <div class="v2-ans" role="group" aria-label="This change"><button type="button" data-v2-change="keep" data-id="${esc(c.id)}">Keep</button><button type="button" data-v2-change="soften" data-id="${esc(c.id)}">Soften</button><button type="button" data-v2-change="undo" data-id="${esc(c.id)}">Undo</button></div></div>`).join('')}</section>` : '';
    const dir = [...(pc?.direction ?? []), ...(pu?.direction ?? [])];
    const dirBox = dir.length ? `<section class="v2-dash v2-dir"><span class="v2-tab is-o">Over the last 30 replies</span>${dir.map(d => `<p><i class="${d.delta > 0 ? 'is-up' : 'is-down'}">${d.delta > 0 ? '\u2197' : '\u2198'}</i>${esc(d.text)}</p>`).join('')}</section>` : '';
    const came = [[pc, n], [pu, u]].flatMap(([p, name]) => p ? [['attachment', 'Attachment'], ['fear', 'Fear']].flatMap(([k, label]) => (p.came?.[k] ?? []).slice(0, 2).map(x => [name, label, x])) : []);
    const cameBox = came.length ? `<section class="v2-well v2-came"><span class="v2-tab is-o">Where it came from</span>${came.map(([name, label, x]) => `<div class="v2-came-r"><span>${esc(name)} \u00b7 ${label.toLowerCase()}</span><p>${esc(x.text)}</p><small>message ${x.pos + 1}</small></div>`).join('')}</section>` : '';
    return bigBox + dirBox + cameBox || '<p class="v2-empty">Nothing big has moved between them yet.</p>';
}

export function dynBody(ch, choose) {
    const n = shortName(ch.name), u = shortName(playerName()), at = dynSub();
    const body = at === 'patterns' ? patternsView(ch, n, u) : at === 'history' ? historyView(ch, n, u) : at === 'choose' ? choose() : usView(ch, n, u);
    return `${dynSeg()}<div class="v2-dyn v2-dyn-${at}">${body}</div>`;
}
