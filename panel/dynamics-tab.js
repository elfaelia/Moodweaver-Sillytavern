// 2.0.51: Bond \u203a Dynamics. Everything between the two of them in layers: who they are to each other (fixed, always
// sent), the dynamic right now (the scene's, moved by both people's moods), and two slower ones side by side (the one
// underneath, and their natures from their traits). Each can be left to run or picked by hand from a search. Under
// them, the catalogue: every dynamic with an on/off switch for this chat.
import { computeBond, dynamicRows, DYNAMIC_GROUPS, PACE, TIES, SLOW_ONLY, roleText } from '../engine/bond.js';
import { pronounize } from '../engine/pronouns.js';
import { fill } from '../engine/dynamics.js';
import { NATURE_ROWS } from '../engine/nature.js';
import { ROLES, ROLE_GROUPS, ROLE_BY_ID } from '../data/catalogue/roles.js';
import { driversLine } from './bonds-tab.js';
import { COMBOS } from '../engine/combos.js';
import { ui } from '../app/state.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t;
const slug = s => String(s).toLowerCase().replace(/[^a-z]+/g, '-');
const GROUP = Object.fromEntries(DYNAMIC_GROUPS.map(([id, label, icon]) => [id, { label, icon }]));
const words = s => String(s ?? '').toLowerCase().replace(/[\u2019']/g, '').split(/[^a-z0-9]+/).filter(Boolean);

// What a search can turn up, per picker: [value, title, line, group label, extra words].
function options(kind, n, u, genders) {
    if (kind === 'main' || kind === 'under') return dynamicRows().filter(r => kind === 'under' || !SLOW_ONLY.has(r[0]))
        .map(r => [r[0], fill(r[0], n, u), cap(pronounize(r[2](n, u), n, u)), GROUP[r[3]]?.label ?? '', r[4] ?? '', r[3]]);
    // 2.3.0: only pairings these two actually have (any strength), named with their own traits. "Show all" lists the rest.
    if (kind === 'nature') { const t = ui.dynNames?.traits, has = (who, ids) => ids.find(id => (t?.[who]?.[id] ?? 0) > 0);
        return NATURE_ROWS.flatMap(r => (r[4] ? ['n'] : ['n', 'u']).map(dir => {
            const [a, b] = dir === 'u' ? [u, n] : [n, u], [sa, sb] = dir === 'u' ? ['u', 'n'] : ['n', 'u'], w = id => String(id).replace(/_/g, ' ');
            const x = has(sa, r[1]), y = has(sb, r[2]), fits = Boolean(t && x && y);
            if (t && !fits && !ui.natureAll) return null;
            return [`${r[0]}|${dir}`, r[0], cap(pronounize(r[3](a, b, w(x ?? r[1][0]), w(y ?? r[2][0])), n, u)), fits ? 'Fits them' : '', r[6], r[5]];
        })).filter(Boolean); }
    return ROLES.flatMap(r => (r[3] ? ['n'] : ['n', 'u']).map(dir => [`${r[0]}|${dir}`, cap(roleText({ id: r[0], dir }, n, u, genders)), '', ROLE_GROUPS.find(g => g[0] === r[1])?.[1] ?? '', r[0].replace(/_/g, ' '), r[1]]));
}
// The results for a picker and a query, as big buttons. With nothing typed, dynamics show their groups to browse (tap one
// to scroll every dynamic in it, with what each means); roles and natures list them all.
export function pickResults(kind, query = '', group = '') {
    const { n = 'one', u = 'the other', genders = {} } = ui.dynNames ?? {}, q = words(query);
    const all = options(kind, n, u, genders), dyn = kind === 'main' || kind === 'under';
    if (!q.length && dyn && !group) return `<p class="mw-dyn-empty mw-pick-hint">Type a word or two above, or tap a group to scroll through everything in it.</p>`
        + DYNAMIC_GROUPS.map(([id, label, icon]) => { const count = all.filter(o => o[5] === id).length;
            return count ? `<button type="button" class="mw-pick-group" data-dyn-browse="${kind}" data-group="${id}"><span>${icon}</span><b>${esc(label)}</b><i>${count}</i></button>` : ''; }).join('');
    const browsing = !q.length && dyn && group;
    const hits = browsing ? all.filter(o => o[5] === group) : !q.length ? all : all.map(o => {
        const name = words(o[1]), rest = new Set(words(`${o[2]} ${o[3]} ${o[4]}`));
        const each = q.map(w => name.some(x => x.startsWith(w)) ? 3 : [...rest].some(x => x.startsWith(w)) ? 1 : 0);
        return each.every(Boolean) ? [o, each.reduce((a, b) => a + b, 0)] : null;
    }).filter(Boolean).sort((a, b) => b[1] - a[1]).map(([o]) => o).slice(0, 40);
    const natureAll = kind === 'nature' ? `<button type="button" class="mw-pick-back" data-action="nature-all">${ui.natureAll ? 'Only pairings that fit them' : 'Show every pairing, even ones their traits don\u2019t have'}</button>` : '';
    if (!hits.length) return kind === 'nature' && !q.length ? `<p class="mw-fine mw-pick-hint">None of their traits pair up yet. Add traits to both of them, or show every pairing.</p>${natureAll}` : `<p class="mw-fine mw-pick-hint">Nothing matches \u201c${esc(query)}\u201d. Try another word.</p>`;
    const line = t => browsing || t.length <= 150 ? t : `${t.slice(0, 147).replace(/\s+\S*$/, '')}\u2026`;
    const button = o => `<button type="button" class="mw-pick-row" data-dyn-set="${kind}" data-value="${esc(o[0])}"><b>${esc(o[1])}</b>${o[2] ? `<small>${esc(line(o[2]))}</small>` : ''}${kind === 'under' && SLOW_ONLY.has(o[0]) ? '<i>long history</i>' : ''}</button>`;
    if (browsing) { const g = GROUP[group] ?? { icon: '', label: '' };
        return `<button type="button" class="mw-pick-back" data-dyn-browse="${kind}" data-group="">\u2039 All groups</button><h5 class="mw-subhead">${g.icon} ${esc(g.label)} \u00b7 ${hits.length}</h5>${hits.map(button).join('')}<button type="button" class="mw-pick-back" data-dyn-browse="${kind}" data-group="">\u2039 All groups</button>`; }
    if (kind !== 'role' || q.length) return hits.map(button).join('') + natureAll;
    return ROLE_GROUPS.map(([id, label, icon]) => { const rows = hits.filter(o => o[5] === id); return rows.length ? `<h5 class="mw-subhead">${icon} ${esc(label)}</h5>${rows.map(button).join('')}` : ''; }).join('');
}
const PICK_TITLE = { main: 'Pick the dynamic right now', under: 'Pick the one underneath', nature: 'Pick how their natures fit', role: 'Add who they are to each other' };
function picker(kind) {
    return `<div class="mw-dyn-picker" data-anchor="dyn-picker"><div class="mw-dyn-picker-head"><b>${PICK_TITLE[kind]}</b><button type="button" class="mw-chip-btn" data-action="dyn-pick-close">Done</button></div>
        <input type="search" data-dyn-find="${kind}" placeholder="${kind === 'role' ? 'Find one (teacher, married, doctor\u2026)' : 'Search\u2026'}" aria-label="${PICK_TITLE[kind]}" autocomplete="off">
        <div class="mw-pick-results" data-dyn-results="${kind}">${pickResults(kind, '')}</div></div>`;
}

// 2.3.0: the dynamics that fit best right now, one tap to set (it then stays picked until Auto, Story or Moods).
const fitsRow = (layer, list = [], now = '', k = 6) => { const rows = (list ?? []).filter(x => x.key !== now).slice(0, k);
    return rows.length ? `<div class="mw-dyn-fits"><small>Fits now \u00b7 tap to set</small><div>${rows.map(x => `<button type="button" data-dyn-set="${layer}" data-value="${esc(x.key)}" data-tone="${x.tone}">${esc(x.name)}</button>`).join('')}</div></div>` : ''; };
// The two-button switch on each layer: left to run, or picked by you.
const autoPick = (layer, picked) => `<div class="mw-dyn-modes mw-two" role="group"><button type="button" data-dyn-layer="${layer}" data-to="auto" aria-pressed="${!picked}">Auto</button><button type="button" data-dyn-layer="${layer}" data-to="pick" aria-pressed="${picked}">\u270e I pick</button></div>`;

export function dynamicsView({ bond, traits = null, n, u, genders, chatLength, axes, list, canRead = false, pending = false, savedPool = null, drivers = null }) {
    ui.dynNames = { n, u, genders, traits };
    if (!bond.on || !bond.extra) return `<section class="mw-dyn2"><p class="mw-explainer">Dynamics need the hidden weave line with Trust, Control, Pull and the named dynamic. Both are under Bonds \u203a Weave line settings.</p>
        <label class="mw-toggle"><input type="checkbox" data-bond-extra ${bond.extra ? 'checked' : ''}> Trust, Control, Pull and the named dynamic</label></section>`;
    const d = computeBond(bond, chatLength, n, u, axes, list), picking = ui.dynPicking ?? '';
    const roles = (bond.roles ?? []).filter(x => ROLE_BY_ID[x.id]);
    // Who they are.
    const who = `<div class="mw-dyn-who" data-anchor="dyn-who"><div class="mw-dyn-who-head"><small>Who they are</small><span>always sent \u00b7 never changes by itself</span></div>
        <div class="mw-dyn-chips">${roles.map(x => `<span class="mw-role-chip">${esc(roleText(x, n, u, genders))}<button type="button" data-role-drop="${esc(`${x.id}|${x.dir}`)}" aria-label="Remove">\u00d7</button></span>`).join('')}
            ${roles.length < 3 ? `<button type="button" class="mw-role-add" data-dyn-open="role">\uff0b ${roles.length ? 'Add another' : 'Add who they are'}</button>` : ''}</div>
        <label class="mw-role-own"><span>In your words</span><input type="text" data-role-text maxlength="160" value="${esc(bond.roleText ?? '')}" placeholder="e.g. his late wife\u2019s sister, hired as the nanny"></label>
        ${picking === 'role' ? picker('role') : ''}</div>`;
    // Right now.
    const mode = bond.fixed ? 'pick' : bond.mode, pace = PACE[bond.pace] ? bond.pace : 'steady';
    const ago = d.call ? (d.call.ago === 0 ? 'in the last reply' : `${d.call.ago} repl${d.call.ago === 1 ? 'y' : 'ies'} ago`) : '';
    const why = mode === 'pick' ? 'Picked by you. It stays until you switch back.'
        : d.source === 'reader' ? 'From the scene reader. Replies take over again from here.'
        : d.source === 'story' ? `The story named it ${ago}. It changes when a reply shows something different.`
        : `Read from the meters and both of their moods, leaning on the last ${PACE[pace].window} replies.${d.dynamic.toward ? ` Moving toward ${d.dynamic.toward}.` : ''}`;
    const blocked = new Set(bond.blocked ?? []), total = dynamicRows().length;
    const main = `<div class="mw-dyn-card" data-anchor="bond-dynamic" data-dynamic="${slug(d.dynamic.key)}" data-tone="${d.dynamic.tone}">
        <small>Right now \u00b7 this scene${d.swing ? ' <b class="mw-swing">\u21c4 swinging</b>' : ''}</small><h3>${esc(d.dynamic.name)}</h3><p>${esc(cap(d.dynamic.cue))}</p>
        ${d.moment ? `<div class="mw-dyn-under mw-dyn-moment"><small>Their moods right now</small><b>${esc(d.moment.name)}</b><span>${esc(cap(pronounize(d.moment.line, n, u)))}</span></div>` : ''}
        ${driversLine(drivers, n, u)}
        <div class="mw-dyn-modes" role="group" aria-label="Who names the dynamic">${[['story', '\u2727 Story'], ['meters', '\u224b Moods'], ['pick', '\u270e I pick']].map(([k, label]) => `<button type="button" data-dyn-mode="${k}" aria-pressed="${mode === k}">${label}</button>`).join('')}</div>
        ${mode !== 'pick' && d.dynamic.name !== 'Strangers' ? `<button type="button" class="mw-chip-btn mw-dyn-never" data-action="dyn-never" data-dyn-name="${esc(d.dynamic.key ?? d.dynamic.name)}">\u2715 Never for ${esc(n)}</button>` : ''}
        ${fitsRow('main', d.fits, d.dynamic.key)}
        ${mode === 'pick' && picking !== 'main' ? `<button type="button" class="mw-chip-btn mw-dyn-change" data-dyn-open="main">\u2315 Search all</button>` : ''}
        ${picking === 'main' ? picker('main') : ''}
        <small class="mw-dyn-why">${esc(why)}</small></div>`;
    // Underneath and by nature, side by side.
    const under = d.under, nature = d.nature?.[0];
    const side = (layer, label, item, picked, empty, extra = '') => `<div class="mw-dyn-side" data-layer="${layer}" data-tone="${item?.tone ?? ''}"><small>${label}</small>
        ${item ? `<b>${esc(item.name)}</b><p>${esc(cap(pronounize(item.cue ?? item.line, n, u)))}</p>` : `<p class="mw-dyn-empty">${empty}</p>`}${extra}${autoPick(layer, picked)}</div>`;
    const pair = `<div class="mw-dyn-pair">
        ${bond.under === false ? `<div class="mw-dyn-side is-off"><small>Underneath</small><p class="mw-dyn-empty">Off.</p><button type="button" class="mw-chip-btn" data-action="dyn-under-on">Turn on</button></div>`
            : side('under', 'Underneath \u00b7 slower', under, Boolean(bond.underFixed), 'Same as right now for the moment. It shows here once what\u2019s built up differs from the scene.', fitsRow('under', d.underFits, under?.key, 4))}
        ${side('nature', 'By nature \u00b7 their traits', nature, Boolean(bond.natureFixed), 'Their traits don\u2019t pair up yet. Set strong or core traits on both sides, or pick one.', d.nature?.length > 1 && !bond.natureFixed ? `<em>Also: ${d.nature.slice(1).map(x => esc(x.name)).join(', ')}</em>` : '')}
        </div>${['under', 'nature'].includes(picking) ? picker(picking) : ''}`;
    // Settings for the layers.
    const opts = `<details class="mw-dyn-opts" data-anchor="dyn-opts"><summary>How it moves</summary>
        <div class="mw-dyn-row"><label title="How much the relationship sliders you set between them hold the meters and the dynamic">Your sliders<select data-bond-ties aria-label="How much your relationship sliders weigh">${Object.entries(TIES).map(([k, t]) => `<option value="${k}" ${bond.ties === k ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</select></label>
            <label class="mw-toggle mw-dyn-nudge"><input type="checkbox" data-dyn-nudge ${bond.nudge !== false ? 'checked' : ''}> Feelings push meters</label>
            <label class="mw-toggle mw-dyn-nudge"><input type="checkbox" data-dyn-under ${bond.under !== false ? 'checked' : ''}> Dynamic underneath</label>
            ${canRead ? `<button type="button" class="mw-chip-btn mw-dyn-read" data-action="bond-reread" ${pending ? 'disabled' : ''}>${pending ? 'Reading\u2026' : '\u2727 Re-read the scene'}</button>` : ''}</div>
        <p class="mw-fine">Your sliders: ${esc(TIES[bond.ties]?.hint ?? TIES.balanced.hint)}. Pace (set on the Moods card): ${esc(PACE[pace].label)}. \u201cStory\u201d asks each reply to rename it when it shifts; \u201cMoods\u201d reads it from the meters and both of their feelings.</p></details>`;
    // The catalogue: every dynamic, on or off for this chat. Only drawn while open.
    const browsing = Boolean(ui.dynBrowse);
    const groups = () => DYNAMIC_GROUPS.map(([id, label, icon]) => {
        const rows = dynamicRows().filter(r => r[3] === id && r[0] !== 'Strangers'); if (!rows.length) return '';
        const on = rows.filter(r => !blocked.has(r[0])).length;
        return `<details class="mw-dyn-group" data-anchor="dyn-group-${id}"><summary><span>${icon} ${esc(label)}</span><small>${on === rows.length ? `all ${rows.length} on` : `${on} of ${rows.length} on`}</small></summary>
            <button type="button" class="mw-chip-btn mw-dyn-all" data-dyn-group-all="${id}">${on ? 'Switch all off' : 'Switch all on'}</button>
            ${rows.map(r => `<label class="mw-dyn-opt" data-dyn-row="${esc(`${fill(r[0], n, u)} ${r[4] ?? ''} ${label}`.toLowerCase())}"><input type="checkbox" data-dyn-allow="${esc(r[0])}" ${blocked.has(r[0]) ? '' : 'checked'}>
                <span><b>${esc(fill(r[0], n, u))}</b>${SLOW_ONLY.has(r[0]) ? ' <i class="mw-dyn-only">underneath only</i>' : ''}${r[1] ? '' : ' <i class="mw-dyn-only">story or you</i>'}<small>${esc(cap(pronounize(r[2](n, u), n, u)))}</small></span></label>`).join('')}</details>`;
    }).join('');
    const catalogue = `<details class="mw-dyn-pool" data-anchor="dyn-pool" ${browsing ? 'open' : ''}><summary>Catalogue <small>${blocked.size ? `${total - 1 - blocked.size} of ${total - 1} on` : `all ${total - 1} on`}</small></summary>
        ${browsing ? `<div class="mw-tools"><input type="search" data-dyn-search placeholder="Find a dynamic (captor, crush, toxic\u2026)" aria-label="Find a dynamic"><button type="button" class="mw-primary" data-action="dyn-browse-done">\u2713 Done</button></div>${groups()}`
            : `<p class="mw-fine">Switch off any that don\u2019t fit ${esc(n)} and ${esc(u)}; switched off, they never come up on their own. \u201cUnderneath only\u201d ones need a long history, so they never flip in for one scene.</p>
            <div class="mw-dyn-tools"><button type="button" class="mw-primary" data-action="dyn-browse">\u2315 Open the catalogue</button>${blocked.size ? '<button type="button" class="mw-chip-btn" data-action="dyn-pool-clear">Switch every one on</button>' : ''}<button type="button" class="mw-chip-btn" data-action="dyn-pool-save">Save for ${esc(n)}\u2019s new chats</button>${savedPool ? '<button type="button" class="mw-chip-btn" data-action="dyn-pool-load">Use saved</button>' : ''}</div>`}</details>`;
    // How the layers combine: shown when one is live; the full list folds away for browsing.
    const combos = `<div class="mw-dyn-combos" data-anchor="dyn-combos">${d.combos?.length ? `<small>Together \u00b7 how the layers combine</small>${d.combos.map(c => `<div class="mw-combo"><b>${esc(c.name)}</b><span>${esc(cap(c.line))}</span></div>`).join('')}` : ''}
        <details class="mw-combo-list"><summary>${d.combos?.length ? 'Other combos' : 'Layer combos'} <small>${COMBOS.length}</small></summary><p class="mw-fine">These switch on by themselves when who they are, right now, underneath and by nature line up. Family roles never combine with romance.</p><p class="mw-combo-names">${COMBOS.map(c => esc(c[0])).join(' \u00b7 ')}</p></details></div>`;
    return `<section class="mw-dyn2">${who}${main}${pair}${combos}${opts}${catalogue}</section>`;
}
