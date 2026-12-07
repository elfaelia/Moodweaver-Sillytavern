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
import { bigChanges, dials, dynamicNames, expectations, patterns, profile, reasons, setDial, wants, repertoire, freedom, powerNow, recurring } from '../../app/model.js';
import { freedomPart, powerPart } from '../../engine/freedom.js';
import { storyLog } from '../../app/storylog.js';
import { playerName, target } from '../../app/chat.js';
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
function dialRows(rows, n, u, rs = { c: [], u: [] }) {
    if (!rows.length) return '';
    const neg = v => v < 0 ? ' class="is-neg"' : '';
    // 4.4.0: tap a dial to set it yourself (minus/plus for each side); the story carries on from what you set.
    const open = ui.v2DialOpen ?? new Set();
    const step = (who, d, side, name) => `<div class="v2-dside"><small>${esc(name)}${side.set ? ' \u00b7 set by you' : ''}</small><div class="v2-stp" role="group" aria-label="${esc(d.label)} for ${esc(name)}"><button type="button" data-v2-dstep="${who}|${d.key}|-1" aria-label="Less">\u2212</button><span data-dv="${who}">${ten(side.now)}</span><button type="button" data-v2-dstep="${who}|${d.key}|1" aria-label="More">+</button></div>${side.set ? `<button type="button" class="v2-more v2-dfree" data-v2-dfree="${who}|${d.key}">Undo my setting</button>` : ''}</div>`;
    // 4.5.0: why it stands there, per side: the live reasons for this dial, newest first, with how long each lasts.
    const STATE = { raw: 'raw', fading: 'fading', 'left a mark': 'left a mark', open: 'still open', settled: 'settled', lasting: 'lasting', formative: 'formative' };
    const why = (k, who, name) => { const l = (rs[who] ?? []).filter(r => r.key === k && r.why && STATE[r.state]).slice(0, 4); return l.length ? `<ul class="v2-dwhy" aria-label="Why, for ${esc(name)}">${l.map(r => `<li><b>${r.d > 0 ? '+' : '\u2212'}${Math.abs(r.d)}</b> ${esc(r.why)} <small>${esc(STATE[r.state])}${r.state === 'open' && r.until ? ` until ${esc(r.until)}` : ''} \u00b7 ${esc(name)}</small></li>`).join('')}</ul>` : ''; };
    const row = d => `<div class="v2-dlw" data-dial="${d.key}" data-open="${open.has(d.key)}"><button type="button" class="v2-dl" data-v2-dial aria-expanded="${open.has(d.key)}"><span class="v">${ten(d.char.now)}</span><span class="v2-trk is-l"><i${neg(d.char.now)} style="width:${pct(d.char.now)}%"></i><b style="right:${pct(d.char.settles)}%"></b></span><span class="lb">${esc(d.label)}</span><span class="v2-trk is-r"><i${neg(d.user.now)} style="width:${pct(d.user.now)}%"></i><b style="left:${pct(d.user.settles)}%"></b></span><span class="v">${ten(d.user.now)}</span></button>
        <div class="v2-dx">${step('c', d, d.char, n)}${step('u', d, d.user, u)}${why(d.key, 'c', n)}${why(d.key, 'u', u)}<p class="v2-dnote">Starts from here; the next replies move it on as the story goes.</p></div></div>`;
    return `<section class="v2-well v2-dials"><div class="v2-dk"><span class="him">${esc(n)}</span><span><i class="kn"></i>now <i class="ks"></i>settles</span><span class="her">${esc(u)}</span></div>${rows.map(row).join('')}<p class="v2-dhint">Tap a dial to set it yourself.</p></section>`;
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
    // 4.6.0: the character's own ways of handling what they feel (app/model.js repertoire), from who they are and what
    // the story has shown them do. Sent to Claude only when one of these comes up, a few at a time.
    const rep = safe(() => repertoire(ch, 'char'));
    const repBox = rep.length ? `<section class="v2-dash v2-exp v2-rep"><span class="v2-tab is-o">How ${esc(n)} handles things</span>${rep.map(r => `<div class="v2-held-row"><p><b>${esc(r.label[0].toUpperCase() + r.label.slice(1))}</b> ${esc(r.ways.slice(0, 3).map(x => x.text).join('; '))}${r.last ? ` <em class="v2-last">last time: ${esc(r.last.did)}</em>` : ''}</p></div>`).join('')}</section>` : '';
    // 4.7.0: what keeps each of them, and which way power runs (circumstances vs sway). Read only: the story moves it.
    const keep = [freedomPart(n, safe(() => freedom(ch, 'char'), null)), freedomPart(u, safe(() => freedom(ch, 'user'), null))].filter(Boolean), pk = safe(() => powerNow(ch), null), pw = pk ? powerPart(n, u, pk) : '';
    const keepBox = keep.length || pw ? `<section class="v2-dash v2-exp v2-rep"><span class="v2-tab is-o">What keeps them</span>${keep.map(t => `<div class="v2-held-row"><p>${esc(t)}</p></div>`).join('')}${pw ? `<div class="v2-held-row"><p><b>Power</b> ${esc(pw)}</p></div>` : ''}</section>` : '';
    // 4.8.0: what keeps happening between them (history; fades when it stops).
    const rec = safe(() => recurring(ch)).slice(0, 6), REC = { active: 'keeps happening', forming: 'twice so far', fading: 'not lately' };
    const recBox = rec.length ? `<section class="v2-dash v2-exp v2-rep"><span class="v2-tab is-o">What keeps happening</span>${rec.map(x => `<div class="v2-held-row"><p>${esc(x.text)} <em class="v2-last">${REC[x.state] ?? ''}</em></p></div>`).join('')}</section>` : '';
    return `<div class="v2-wants">${want('char', n, w.char)}${want('user', u, w.user)}</div>${dialRows(safe(() => dials(ch)), n, u, { c: safe(() => reasons(ch, 'c')), u: safe(() => reasons(ch, 'u')) })}${power}${recBox}${keepBox}${expBox}${repBox}`;
}

// ---- Patterns ----
const PHASE = { active: 'full', secondary: 'alongside', emerging: 'forming', fading: 'fading', underlying: 'under' };
const STATE = { active: 'active', secondary: 'alongside', emerging: 'forming', fading: 'fading', underlying: '' };
function patternsView(ch, n, u) {
    const list = safe(() => patterns(ch));
    if (!list.length) return '<p class="v2-empty">Patterns show once the story has a few replies read.</p>';
    const fresh = [...list].filter(p => p.state === 'emerging').sort((a, b) => (b.firstSeen ?? 0) - (a.firstSeen ?? 0))[0] ?? list.find(p => p.state === 'active') ?? list[0];
    // 4.9.0: the signs that matched what's known, and how sure the reading is.
    const READ = { early: 'too early to tell', alongside: 'two things at once', 'another reading': 'another way to read it', 'not now': 'doesn\u2019t fit what\u2019s known now', ahead: 'the story is ahead of the numbers' };
    const signLine = p => (p.signs?.length || READ[p.reading]) ? `<small class="v2-signs">${esc([...(p.signs ?? []).slice(0, 3), READ[p.reading] ?? ''].filter(Boolean).join(' \u00b7 '))}</small>` : '';
    const row = p => `<div class="v2-pr"><img src="${art(`ph-${PHASE[p.state] ?? 'full'}`)}" alt="" decoding="async"><div><b>${esc(p.name)}</b><small>${esc(cueOf(p.name, n, u) || p.words || '')}</small>${signLine(p)}</div><span class="v2-sw">${STATE[p.state] ?? ''}</span></div>`;
    const grp = (cls, tab, rows) => rows.length ? `<section class="${cls} v2-grp"><span class="v2-tab${cls === 'v2-panel' ? '' : ' is-o'}">${tab}</span>${rows.map(row).join('')}</section>` : '';
    const medal = `<section class="v2-sight"><figure class="v2-medal" style="--w:url(${art('medal')})">${star4(54, 'v2-medal-star')}${fresh.state === 'emerging' ? '<span class="v2-new">New</span>' : ''}</figure>
        <div class="v2-stx"><span class="v2-eyb">${fresh.firstSeen != null ? `First seen \u00b7 message ${fresh.firstSeen + 1}` : 'Pattern'}</span><b>${esc(fresh.name)}</b><small>${esc(cueOf(fresh.name, n, u) || fresh.words || '')}</small>${signLine(fresh)}${fresh.why ? `<p class="v2-why">\u201c${esc(fresh.why)}\u201d</p>` : ''}</div></section>`;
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

// 4.4.0: open a dial row in place, and the \u2212 / + on it: show the new number at once, save a moment later.
export function toggleDial(button) {
    const r = button.closest('.v2-dlw'), on = r.dataset.open !== 'true';
    r.dataset.open = String(on); button.setAttribute('aria-expanded', String(on));
    ui.v2DialOpen ??= new Set(); on ? ui.v2DialOpen.add(r.dataset.dial) : ui.v2DialOpen.delete(r.dataset.dial);
}
const dialWaits = new Map();
export function stepDial(button) {
    const [who, k, d] = button.dataset.v2Dstep.split('|'), r = button.closest('.v2-dlw'), el = r.querySelector(`[data-dv="${who}"]`);
    const next = Math.max(k === 'x' ? 0 : -10, Math.min(10, Number(el.textContent) + Number(d)));
    el.textContent = String(next);
    const v = r.querySelector(who === 'c' ? '.v2-dl .v:first-child' : '.v2-dl .v:last-child'); if (v) v.textContent = String(next);
    const bar = r.querySelector(who === 'c' ? '.v2-trk.is-l i' : '.v2-trk.is-r i'); if (bar) { bar.style.width = `${Math.abs(next) * 10}%`; bar.classList.toggle('is-neg', next < 0); }
    const ch = target(), key = `${who}|${k}`;
    clearTimeout(dialWaits.get(key));
    dialWaits.set(key, setTimeout(() => { dialWaits.delete(key); setDial(ch, who, k, next * 10).catch(err => console.error('[Moodweaver] could not set the dial', err)); }, 450));
}
export function freeDial(button) { const [who, k] = button.dataset.v2Dfree.split('|'); return setDial(target(), who, k, null); }
