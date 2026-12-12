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
import { isV5 } from '../../app/v5/engine.js';
import { discoveries5, sendMode5 } from '../../app/v5/discover.js';
import { sendable } from '../../engine/v5/discover.js';
import { us5Parts } from './us5.js';
import { twoSidesNow } from '../../app/note.js';
import { settings } from '../../app/settings.js';

const safe = (f, d = []) => { try { return f() ?? d; } catch { return d; } };
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t;
export const DYN_SUBS = [['us', 'Us'], ['patterns', 'Patterns'], ['history', 'History'], ['choose', 'Choose']];
// 5.1.7 (sorting pass): on 5 the views are Us (how things stand now), Weave (what feeds what), Discoveries and History
// (the slow things). Choose picks a classic dynamic, which 5 never sends, so it isn't offered there.
export const DYN_SUBS5 = [['us', 'Us'], ['weave', 'Weave'], ['patterns', 'Discoveries'], ['history', 'History']];
const subsFor = ch => ch && isV5(ch) ? DYN_SUBS5 : DYN_SUBS;
export const dynSub = (ch = target()) => subsFor(ch).some(([k]) => k === ui.dynSub) ? ui.dynSub : 'us';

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

// 5.1.5: on 5 the header shows what 5 uses, the discoveries that reach Claude, not the classic dynamic (never sent on 5).
function dynHero5(ch) {
    const n = shortName(ch.name), u = shortName(playerName()), list = safe(() => discoveries5(ch)).filter(d => d.state !== 'dismissed');
    const going = safe(() => sendable(list)), off = sendMode5(ch) === 'off', named = list.filter(d => d.state === 'kept' || (d.seen ?? []).length);
    // Nothing sent yet: the library's closest fit shows as a suggestion, so the header and the count agree.
    const hint = !going.length ? list[0] : null, now = going[0]?.shown ?? hint?.shown ?? '', also = going[1]?.shown ?? '';
    const cell = (k, label, v) => `<div class="${k === 'now' ? 'is-on' : ''}"><span>${label}</span><b>${esc(v || '\u2014')}</b></div>`;
    return `<figure class="v2-dome" style="--w:url(${art('half')})"><img class="v2-dome-bond" src="${art('bond')}" alt="" decoding="async">
        <img class="v2-dome-p is-char" src="${art('gold')}" alt="" decoding="async"><img class="v2-dome-p is-user" src="${art('rose')}" alt="" decoding="async">
        <figcaption><span class="v2-eyb">${esc(n)} and ${esc(u)}</span><h1>${esc(now || 'Not yet named')}</h1>${off ? '<small class="v2-rl">not sent</small>' : hint ? '<small class="v2-rl">suggested, not sent yet</small>' : ''}</figcaption></figure>
        <div class="v2-wnu">${cell('was', 'named', named.length ? String(named.length) : '')}${cell('now', 'now', now)}${cell('under', 'also', also)}</div>`;
}
export function dynHero(ch) {
    if (isV5(ch)) return dynHero5(ch);
    const n = shortName(ch.name), u = shortName(playerName()), names = safe(() => dynamicNames(ch), {}), now = names.now;
    const held = heldFor(ch, now), cell = (k, label, v) => `<div class="${k === 'now' ? 'is-on' : ''}"><span>${label}</span><b>${esc(v || '\u2014')}</b></div>`;
    return `<figure class="v2-dome" style="--w:url(${art('half')})"><img class="v2-dome-bond" src="${art('bond')}" alt="" decoding="async">
        <img class="v2-dome-p is-char" src="${art('gold')}" alt="" decoding="async"><img class="v2-dome-p is-user" src="${art('rose')}" alt="" decoding="async">
        <figcaption><span class="v2-eyb">${esc(n)} and ${esc(u)}</span><h1>${esc(now ?? 'Not yet named')}</h1>${held > 1 ? `<small class="v2-rl">${held} replies</small>` : ''}</figcaption></figure>
        <div class="v2-wnu">${cell('was', 'was', names.was)}${cell('now', 'now', now)}${cell('under', 'underneath', names.underneath)}</div>`;
}
// 5.1.42: the dynamic's name as the header shows it, for the at-a-glance page.
export function dynNowName(ch) {
    if (!isV5(ch)) return safe(() => dynamicNames(ch), {}).now ?? '';
    const list = safe(() => discoveries5(ch)).filter(d => d.state !== 'dismissed'), going = safe(() => sendable(list));
    return going[0]?.shown ?? '';
}
export function dynSeg(ch = target()) {
    const at = dynSub(ch), subs = subsFor(ch);
    return `<div class="v2-seg v2-dyn-seg" role="group" aria-label="Views" style="--n:${subs.length}">${subs.map(([k, l]) => `<button type="button" data-dyn-sub="${k}" aria-pressed="${k === at}">${l}</button>`).join('')}</div>`;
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
function usParts(ch, n, u) {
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
    const repBox = rep.length ? `<section class="v2-dash v2-exp v2-rep"><span class="v2-tab is-o">${esc(n)}\u2019s ways</span>${rep.map(r => `<div class="v2-held-row"><p><b>${esc(r.label[0].toUpperCase() + r.label.slice(1))}</b> ${esc(r.ways.slice(0, 3).map(x => x.text).join('; '))}${r.last ? ` <em class="v2-last">last time: ${esc(r.last.did)}</em>` : ''}</p></div>`).join('')}</section>` : '';
    // 4.7.0: what keeps each of them, and which way power runs (circumstances vs sway). Read only: the story moves it.
    const keep = [freedomPart(n, safe(() => freedom(ch, 'char'), null)), freedomPart(u, safe(() => freedom(ch, 'user'), null))].filter(Boolean), pk = safe(() => powerNow(ch), null), pw = pk ? powerPart(n, u, pk) : '';
    const keepBox = keep.length || pw ? `<section class="v2-dash v2-exp v2-rep"><span class="v2-tab is-o">What keeps them</span>${keep.map(t => `<div class="v2-held-row"><p>${esc(t)}</p></div>`).join('')}${pw ? `<div class="v2-held-row"><p><b>Power</b> ${esc(pw)}</p></div>` : ''}</section>` : '';
    // 4.8.0: what keeps happening between them (history; fades when it stops).
    const rec = safe(() => recurring(ch)).slice(0, 6), REC = { active: 'keeps happening', forming: 'twice so far', fading: 'not lately' };
    const recBox = rec.length ? `<section class="v2-dash v2-exp v2-rep"><span class="v2-tab is-o">What keeps happening</span>${rec.map(x => `<div class="v2-held-row"><p>${esc(x.text)} <em class="v2-last">${REC[x.state] ?? ''}</em></p></div>`).join('')}</section>` : '';
    const wantsRow = `<div class="v2-wants">${want('char', n, w.char)}${want('user', u, w.user)}</div>`;
    const dialBox = dialRows(safe(() => dials(ch)), n, u, { c: safe(() => reasons(ch, 'c')), u: safe(() => reasons(ch, 'u')) });
    return { wantsRow, dialBox, power, recBox, keepBox, expBox, repBox };
}
// 5.1.52: two sides of him with her (craving and power), what the moment presses on, and her switches for this character.
const BAND2 = v => v >= 80 ? 'very strong' : v >= 60 ? 'strong' : v >= 45 ? 'clear' : v >= 20 ? 'faint' : 'none yet';
function twoSidesPart(ch, n, u) {
    const key = `char:${ch.avatar}`, on = settings().twoSides?.[key] !== 'off', brat = settings().twoSidesBrat?.[key] ?? 'encourage';
    const t = on ? safe(() => twoSidesNow(ch), null) : null;
    const NOW = { want: `wanting ${u}, indulging and quietly shaping`, brat: `${u} is being bratty, not defying`, withheld: `${u} is holding back from ${n}`, power: `${u} defied ${n}: the harder side is out` };
    const pills = (attr, cur, opts) => `<div class="mw-pills" role="group">${opts.map(([v, l]) => `<button type="button" class="${cur === v ? 'is-on' : ''}" data-${attr}="${v}" aria-pressed="${cur === v}">${esc(l)}</button>`).join('')}</div>`;
    const body = !on ? '<p class="v2-src">Off for this character.</p>'
        : !t ? '' : `<p class="v2-src">Craving ${esc(u)}: <b>${BAND2(t.crave)}</b> &middot; Power over ${esc(u)}: <b>${BAND2(t.hold)}</b></p>
            <p class="v2-src">${t.now ? `Right now: <b>${esc(NOW[t.now.side] ?? '')}</b>${t.now.why ? ` (${esc(t.now.why)})` : ''}` : `Goes to Claude once both are at least clear.`}</p>`;
    return `<section class="v2-dash v2-exp v2-rep"><span class="v2-tab is-o">Two sides of ${esc(n)}</span>${body}
        ${pills('two-sides', on ? 'on' : 'off', [['on', 'On'], ['off', 'Off']])}
        ${on ? `<p class="v2-src">When ${esc(u)} is bratty:</p>${pills('two-brat', brat, [['encourage', 'Eggs it on'], ['tame', 'Puts it in its place'], ['off', 'Neither']])}` : ''}</section>`;
}
function usView(ch, n, u) {
    const p = usParts(ch, n, u);
    if (!isV5(ch)) return p.wantsRow + p.dialBox + p.power + p.recBox + p.keepBox + p.expBox + p.repBox;
    // 5: only how things stand now; the slow cards are on History and the weave has its own view.
    const f = safe(() => us5Parts(ch, n, u, playerName()), {});
    return p.wantsRow + safe(() => twoSidesPart(ch, n, u), '') + p.dialBox + (f.stories ?? '') + p.power + (f.power ?? '') + (f.have ?? '');
}
function weaveView(ch, n, u) {
    const f = safe(() => us5Parts(ch, n, u, playerName()), {});
    return f.weave || '<p class="v2-empty">No links yet.</p>';
}

// ---- Patterns ----
const PHASE = { active: 'full', secondary: 'alongside', emerging: 'forming', fading: 'fading', underlying: 'under' };
const STATE = { active: 'active', secondary: 'alongside', emerging: 'forming', fading: 'fading', underlying: '' };
function patternsView(ch, n, u) {
    const list = safe(() => patterns(ch));
    if (!list.length) return '<p class="v2-empty">Patterns show once the story has a few replies read.</p>';
    const fresh = [...list].filter(p => p.state === 'emerging').sort((a, b) => (b.firstSeen ?? 0) - (a.firstSeen ?? 0))[0] ?? list.find(p => p.state === 'active') ?? list[0];
    // 4.9.0: the signs that matched what's known, and how sure the reading is.
    const READ = { early: 'too early to tell', alongside: 'both at once', 'another reading': 'could be something else', 'not now': 'doesn\u2019t fit what\u2019s known now', ahead: 'the story shows it before the meters do' };
    const signLine = p => (p.signs?.length || READ[p.reading]) ? `<small class="v2-signs">${esc([...(p.signs ?? []).slice(0, 3), READ[p.reading] ?? ''].filter(Boolean).join(' \u00b7 '))}</small>` : '';
    const row = p => `<div class="v2-pr"><img src="${art(`ph-${PHASE[p.state] ?? 'full'}`)}" alt="" decoding="async"><div><b>${esc(p.name)}</b><small>${esc(cueOf(p.name, n, u) || p.words || '')}</small>${signLine(p)}</div><span class="v2-sw">${STATE[p.state] ?? ''}</span></div>`;
    const grp = (cls, tab, rows) => rows.length ? `<section class="${cls} v2-grp"><span class="v2-tab${cls === 'v2-panel' ? '' : ' is-o'}">${tab}</span>${rows.map(row).join('')}</section>` : '';
    const medal = `<section class="v2-sight"><figure class="v2-medal" style="--w:url(${art('medal')})">${star4(54, 'v2-medal-star')}${fresh.state === 'emerging' ? '<span class="v2-new">New</span>' : ''}</figure>
        <div class="v2-stx"><span class="v2-eyb">${fresh.firstSeen != null ? `First seen \u00b7 message ${fresh.firstSeen + 1}` : 'Pattern'}</span><b>${esc(fresh.name)}</b><small>${esc(cueOf(fresh.name, n, u) || fresh.words || '')}</small>${signLine(fresh)}${fresh.why ? `<p class="v2-why">\u201c${esc(fresh.why)}\u201d</p>` : ''}</div></section>`;
    return medal + grp('v2-panel', 'Now', list.filter(p => ['active', 'secondary'].includes(p.state)))
        + grp('v2-dash', 'Changing', list.filter(p => ['emerging', 'fading'].includes(p.state)))
        + grp('v2-well', 'Underneath', list.filter(p => p.state === 'underlying'));
}

// ---- Discoveries (5) ----
// Names for what the story has become: proposed by the story (seen in how many replies), or the library's current fit,
// with what each grew from. Her say: keep, rename, dismiss, pin, "More of this" (her steering, marked as hers), and
// what reaches Claude for this character.
const SEND = [['labels', 'Names only'], ['substance', 'History only'], ['both', 'Both'], ['off', 'Off']];
function discoveriesView(ch) {
    const list = safe(() => discoveries5(ch)), mode = sendMode5(ch), going = new Set(sendable(list.filter(d => d.state !== 'dismissed')).map(d => d.key));
    const pills = `<div class="v2-seg" role="group" aria-label="What Claude sees" style="--n:4">${SEND.map(([k, l]) => `<button type="button" data-disc-send="${k}" aria-pressed="${k === mode}">${l}</button>`).join('')}</div>`;
    const tag = d => d.state === 'kept' ? 'Kept' : d.state === 'dismissed' ? 'Dismissed' : d.src === 'library' ? 'Library fit' : 'Proposed';
    const btn = (d, act, label, on = false) => `<button type="button" data-disc-act="${act}" data-disc-key="${esc(d.key)}" aria-pressed="${on}">${label}</button>`;
    const row = d => `<div class="v2-pr v2-disc"><div><b>${esc(d.shown)}</b><small>${esc(tag(d))}${d.seen.length ? ` \u00b7 named in ${d.seen.length} ${d.seen.length === 1 ? 'reply' : 'replies'}` : ''}${d.grewFrom ? ` \u00b7 grew from ${esc(d.grewFrom)}` : ''}${going.has(d.key) && mode !== 'off' ? ' \u00b7 sent' : ''}</small>
        <div class="v2-ans" role="group" aria-label="${esc(d.shown)}">${d.state === 'dismissed' ? btn(d, 'back', 'Bring back') : `${d.state === 'kept' ? '' : btn(d, 'keep', 'Keep')}${btn(d, d.pinned ? 'unpin' : 'pin', '\u2605 Pin', d.pinned)}${btn(d, d.lean ? 'unlean' : 'lean', 'More of this', d.lean)}${btn(d, 'dismiss', '\u2715')}`}</div>
        ${d.state === 'dismissed' ? '' : `<label class="mw-field"><span>Rename</span><input type="text" data-disc-rename="${esc(d.key)}" value="${esc(d.shown)}" maxlength="60"></label>`}</div></div>`;
    const live = list.filter(d => d.state !== 'dismissed'), gone = list.filter(d => d.state === 'dismissed');
    return `<section class="v2-panel v2-grp"><span class="v2-tab">What Claude sees</span>${pills}<small class="v2-signs">Kept ones, and ones the story has named. \u201cMore of this\u201d is your steering and is sent as yours.</small></section>`
        + (live.length ? `<section class="v2-panel v2-grp"><span class="v2-tab">Discoveries</span>${live.map(row).join('')}</section>` : '<p class="v2-empty">Nothing named yet. The story proposes a name when a pattern is plain, and the library offers its closest fit.</p>')
        + (gone.length ? `<section class="v2-well v2-grp"><span class="v2-tab is-o">Dismissed</span>${gone.map(row).join('')}</section>` : '');
}

// ---- History ----
function historyView(ch, n, u) {
    const big = safe(() => bigChanges(ch)), pc = safe(() => profile(ch, 'char'), null), pu = safe(() => profile(ch, 'user'), null);
    const bigBox = big.length ? `<section class="v2-panel v2-big"><span class="v2-tab">Big changes</span>${big.map(c => `<div class="v2-bigrow"><p>${esc(c.text)}</p>
        <div class="v2-ans" role="group" aria-label="This change"><button type="button" data-v2-change="keep" data-id="${esc(c.id)}">Keep</button><button type="button" data-v2-change="soften" data-id="${esc(c.id)}">Soften</button><button type="button" data-v2-change="undo" data-id="${esc(c.id)}">Undo</button></div></div>`).join('')}</section>` : '';
    const dir = [...(pc?.direction ?? []), ...(pu?.direction ?? [])];
    const dirBox = dir.length ? `<section class="v2-dash v2-dir"><span class="v2-tab is-o">Over the last 30 replies</span>${dir.map(d => `<p><i class="${d.delta > 0 ? 'is-up' : 'is-down'}">${d.delta > 0 ? '\u2197' : '\u2198'}</i>${esc(d.text)}</p>`).join('')}</section>` : '';
    const came = [[pc, n], [pu, u]].flatMap(([p, name]) => p ? [['attachment', 'Attachment'], ['fear', 'Fear']].flatMap(([k, label]) => (p.came?.[k] ?? []).slice(0, 2).map(x => [name, label, x])) : []);
    const cameBox = came.length ? `<section class="v2-well v2-came"><span class="v2-tab is-o">Causes</span>${came.map(([name, label, x]) => `<div class="v2-came-r"><span>${esc(name)} \u00b7 ${label.toLowerCase()}</span><p>${esc(x.text)}</p><small>message ${x.pos + 1}</small></div>`).join('')}</section>` : '';
    // 5: the slow cards from Us (what keeps happening, what keeps them, what they expect, their ways) live here.
    const slow = isV5(ch) ? (p => p.recBox + p.keepBox + p.expBox + p.repBox)(usParts(ch, n, u)) : '';
    return bigBox + slow + dirBox + cameBox || '<p class="v2-empty">Nothing big has moved between them yet.</p>';
}

export function dynBody(ch, choose) {
    const n = shortName(ch.name), u = shortName(playerName()), at = dynSub(ch);
    const body = at === 'patterns' ? (isV5(ch) ? discoveriesView(ch) : patternsView(ch, n, u)) : at === 'history' ? historyView(ch, n, u) : at === 'choose' ? choose() : at === 'weave' ? weaveView(ch, n, u) : usView(ch, n, u);
    return `${dynSeg(ch)}<div class="v2-dyn v2-dyn-${at}">${body}</div>`;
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
