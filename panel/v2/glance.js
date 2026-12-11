// 5.1.42 (her ask): one page that shows how someone is doing at a glance, so she doesn't hunt through tabs before
// writing her own message. Each tile is a button that opens the tab it sums up. Read-only: nothing here changes state.
import { feelings, faces, storyWants, WANT_STAGE } from '../../app/model.js';
import { getState, getUserState, playerName } from '../../app/chat.js';
import { liveFor, reactions, stressNow, userNeedsFor, userStressNow } from '../../app/replies.js';
import { panelLit } from '../../app/note.js';
import { settings } from '../../app/settings.js';
import { ctx } from '../../app/state.js';
import { isV5 } from '../../app/v5/engine.js';
import { liveState } from '../../app/v5/view.js';
import { effectiveChat } from '../../engine/ledger.js';
import { activeMoods } from '../../engine/state.js';
import { level } from '../../engine/strength.js';
import { needWord } from '../../engine/board.js';
import { sectionOf } from '../../data/catalogue.js';
import { placeOf } from '../../engine/inventory.js';
import { escapeHtml as esc, shortName } from '../../engine/util.js';
import { dynNowName } from './dyn.js';

const safe = (f, d = null) => { try { return f() ?? d; } catch { return d; } };
const NOW_KINDS = new Set(['body', 'bedroom', 'substances']);
const needColour = v => v <= 15 ? '#e46a6a' : v <= 35 ? '#e79a5c' : v <= 65 ? '#dfc56c' : '#8fd18a';
// The short name as written ("Doctor Easterman", never just "Doctor").
const first = n => shortName(n ?? '') || n || '';
// One name names the other when either holds the other's words ("Easterman" and "Doctor Easterman").
const same = (a, b) => { const x = String(a ?? '').toLowerCase().trim().split(/\s+/), y = String(b ?? '').toLowerCase().trim().split(/\s+/); return Boolean(x[0] && y[0]) && (x.join(' ') === y.join(' ') || x.at(-1) === y.at(-1) || (x.length === 1 && y.includes(x[0])) || (y.length === 1 && x.includes(y[0]))); };
const cap = s => { const t = String(s ?? ''); return t.charAt(0).toUpperCase() + t.slice(1); };

// A tile: a heading, its contents, and where a tap goes. jump is a tab key, or 'dock:<place>' for the dock.
function tile(title, body, jump, extra = '', wide = false) {
    const go = jump.startsWith('dock:') ? `data-dock="${jump.slice(5)}"` : `data-tab="${jump}"`;
    return `<button type="button" class="v2-gl-tile${wide ? ' is-wide' : ''}${extra}" ${go}><span class="v2-gl-h">${title}<i aria-hidden="true">\u203a</i></span>${body}</button>`;
}
const none = text => `<span class="v2-gl-none">${esc(text)}</span>`;

function needsTile(list, empty = 'Not tracked') {
    if (list === null) return '';
    if (!list?.length) return tile('Needs', none(empty), 'needs', '', true);
    const sorted = [...list].sort((a, b) => a.value - b.value);
    const low = sorted.filter(n => n.value <= 35);
    const rows = sorted.slice(0, 8).map(n => `<span class="v2-gl-need${n.value <= 35 ? ' is-low' : ''}" style="--c:${needColour(n.value)};--v:${n.value}%"><b>${esc(n.label)}</b><i aria-hidden="true"></i><small>${needWord(n.value)}</small></span>`).join('');
    const head = low.length ? `<span class="v2-gl-big" style="color:${needColour(low[0].value)}">${low.length} low</span>` : '<span class="v2-gl-big is-ok">All fine</span>';
    return tile('Needs', head + `<span class="v2-gl-needs">${rows}</span>`, 'needs', low.some(n => n.value <= 15) ? ' is-alert' : '', true);
}

function stressTile(s) {
    if (!s) return tile('Stress', none('Off'), 'psyche');
    const lit = Math.round(s.value / 10), word = s.breaking ? 'breaking now' : s.after ? 'coming down from a break' : s.word;
    const stars = Array.from({ length: 10 }, (_, i) => `<i class="${i < lit ? 'is-lit' : ''}"></i>`).join('');
    const weigh = (s.weighing ?? []).slice(0, 2);
    return tile('Stress', `<span class="v2-gl-big">${s.value}<small> / 100</small></span><span class="v2-gl-word">${esc(cap(word))}</span><span class="v2-gl-stars" aria-hidden="true">${stars}</span>${weigh.length ? `<small class="v2-gl-sub">From ${esc(weigh.join(', '))}</small>` : ''}`, 'psyche', s.breaking || s.level >= 3 ? ' is-alert' : '');
}

function feelTile(list, shows) {
    const top = list.slice(0, 3);
    const body = top.length ? top.map(f => `<span class="v2-gl-row"><b>${esc(f.label)}</b><small>${esc(f.about ? `at ${first(f.about)}` : level(f.value).toLowerCase())}</small></span>`).join('') : none('Nothing yet');
    const face = shows ? `<small class="v2-gl-sub">Shows ${esc(shows.shows[0])} to ${esc(first(shows.to))}</small>` : '';
    return tile('Feelings', body + face, 'mood');
}

function bodyTile(facts, condition, jump, title) {
    const chips = [...condition.map(t => cap(t)), ...facts.map(m => m.label)].slice(0, 6);
    return tile(title, chips.length ? `<span class="v2-gl-chips">${chips.map(c => `<span>${esc(c)}</span>`).join('')}</span>` : none('Nothing on them'), jump);
}

function skillsTile(lit) {
    if (!lit?.length) return tile('Skills in play', none('None called for right now'), 'skills');
    return tile('Skills in play', `<span class="v2-gl-chips">${lit.slice(0, 5).map(x => `<span class="${x.level < 0 ? 'is-bad' : 'is-good'}">${esc(x.label)} <b>${x.level > 0 ? '+' : x.level < 0 ? '\u2212' : ''}${Math.abs(x.level)}</b></span>`).join('')}</span>${lit.some(x => x.level < 0) ? '<small class="v2-gl-sub">Red: bad at it, so it can go wrong</small>' : ''}`, 'skills');
}

function socialTile(social, other, otherName, dyn) {
    const parts = [];
    if (social) parts.push(`<span class="v2-gl-row"><b>Company</b><small style="color:${needColour(social.value)}">${needWord(social.value)}</small></span>`);
    if (other) parts.push(`<span class="v2-gl-line"><b>${esc(first(otherName))}</b> feels ${esc(other.label.toLowerCase())} <small class="v2-gl-q">${esc(level(other.value).toLowerCase())}</small></span>`);
    if (dyn) parts.push(`<small class="v2-gl-sub">Between them: ${esc(dyn)}</small>`);
    return tile('Social', parts.length ? parts.join('') : none('Nothing yet'), 'rel');
}

// 5.1.44: hand-set wants first, then what the story says they want (with where it stands), two in all.
function wantsTile(st, ch, who) {
    if (settings().wantsTab === false) return '';
    const hand = (st?.wants ?? []).filter(w => !w.done && w.value > 0 && (!w.kind || ['want', 'goal'].includes(w.kind))).sort((a, b) => b.value - a.value).map(w => ({ text: w.text }));
    const seen = new Set(hand.map(w => String(w.text).toLowerCase())), story = (safe(() => storyWants(ch, who).live) ?? []).filter(w => !seen.has(String(w.text).toLowerCase()));
    const list = [...hand, ...story].slice(0, 2);
    return tile('Wants', list.length ? list.map(w => `<span class="v2-gl-line">${esc(w.text)}${w.stage && w.stage !== 'desire' ? ` <small class="v2-gl-q">${esc(WANT_STAGE[w.stage])}</small>` : ''}</span>`).join('') : none('Nothing yet'), 'wants');
}

// who: 'char' or 'user'. The other side of the pair is the one whose feelings at this person show under Social.
export function glancePage(ch, who) {
    if (!ch || !['char', 'user'].includes(who)) return '';
    const chat = effectiveChat(ctx().chat ?? []), live = safe(() => liveFor(ch)), raw = who === 'user' ? getUserState() : getState(ch);
    if (!raw) return '<p class="v2-empty">Nothing to show yet.</p>';
    const st = safe(() => liveState(who, ch)) ?? raw, me = who === 'user' ? playerName() : ch.name, otherWho = who === 'user' ? 'char' : 'user', otherName = who === 'user' ? ch.name : playerName();
    const feels = safe(() => feelings(ch, who), []).filter(f => f.layer !== 'disposition');
    const shows = who === 'char' ? safe(() => faces(ch, 'char'), []).find(x => x.shows?.length) : null;
    // His needs that haven't come up yet aren't counted (as on Body); hers exist only on Moodweaver 5.
    const needs = who === 'user' ? (isV5(ch) ? safe(() => userNeedsFor(ch), []) : null) : (live?.needs ?? []).filter(n => n.known || n.pinned);
    const stress = safe(() => who === 'user' ? userStressNow(ch, chat) : stressNow(ch, chat));
    const facts = activeMoods(st).filter(m => m.kind === 'state' && sectionOf(m) === 'state' && NOW_KINDS.has(m.category));
    const condition = who === 'user' && settings().youTrack ? safe(() => reactions(ch).condition, []) : [];
    const lit = safe(() => panelLit(ch, st, who), []);
    const other = safe(() => feelings(ch, otherWho), []).find(f => f.layer !== 'disposition' && f.about && same(f.about, me)) ?? null;
    const dyn = safe(() => dynNowName(ch), '');
    const outfit = who === 'user' ? live?.userOutfit : live?.charOutfit;
    const where = live ? [live.location, live.time].filter(Boolean).join(' \u00b7 ') : '';
    const present = String(live?.present ?? '').split(/\s*(?:,|;|&|\band\b)\s*/i).map(x => x.trim()).filter(x => x && !same(x, me) && !/^(none|no one|nobody|alone)$/i.test(x)).join(', ');
    const carried = (st.inventory ?? []).filter(i => i.carried && placeOf(i) === 'on').map(i => i.text).slice(0, 4);
    const scene = where || present ? tile('Scene', `${where ? `<span class="v2-gl-line">${esc(where)}</span>` : ''}${present ? `<small class="v2-gl-sub">With ${esc(present)}</small>` : ''}${live?.activity ? `<small class="v2-gl-sub">${esc(cap(live.activity))}</small>` : ''}`, 'dock:tonight', '', true) : '';
    return `<div class="v2-glance">${scene}
        ${needsTile(needs, who === 'char' && !live?.found ? 'No info board yet' : 'None low or known yet')}
        ${feelTile(feels, shows)}${stressTile(stress)}
        ${bodyTile(facts, condition, who === 'user' ? 'needs' : 'state', who === 'user' ? 'Body' : 'Facts now')}${socialTile((needs ?? []).find(n => n.id === 'social'), other, otherName, dyn)}
        ${skillsTile(lit)}${outfit ? tile('Wearing', `<span class="v2-gl-line">${esc(outfit)}</span>`, 'needs') : ''}
        ${wantsTile(raw, ch, who)}${carried.length ? tile('Carrying', `<span class="v2-gl-chips">${carried.map(c => `<span>${esc(c)}</span>`).join('')}</span>`, 'items') : ''}
        <p class="v2-gl-foot">Tap a tile to open its page.</p></div>`;
}
