// 2.0.57: Traits \u203a Shows / Is. "Is" is the Traits tab as it was: who they really are. "Shows" is the act: traits
// they show the world on purpose, picked from the same lists, and how well the act holds. A strip under the switch
// sums up both sides, so the contrast reads at a glance from either view.
import { CATEGORIES, MOODS, isAuthor, sectionOf } from '../data/catalogue.js';
import { MASK_MAX, cleanMask } from '../engine/state.js';
import { escapeHtml as esc } from '../engine/util.js';
import { ui } from '../app/state.js';

const TRAITS = MOODS.filter(m => sectionOf(m) === 'trait' && !isAuthor(m));
const GROUPS = CATEGORIES.filter(([id]) => TRAITS.some(m => m.category === id));
const HOLDS = [[15, 'Thin', 'tells leak through'], [55, 'Holds in company', 'slips under pressure'], [90, 'Airtight', 'only real pressure cracks it']];
const holdAt = v => v < 30 ? 0 : v < 70 ? 1 : 2;
const low = s => String(s).toLowerCase();

// The real traits, strongest first (core ones lead), for the strip.
const realOf = state => {
    const core = new Set(state.core ?? []);
    return TRAITS.filter(m => (state.moods?.[m.id] ?? 0) > 0).sort((a, b) => (core.has(b.id) - core.has(a.id)) || state.moods[b.id] - state.moods[a.id]);
};
export const maskOn = () => ['char', 'user'].includes(ui.who);

export function faceSwitch(state) {
    const mask = cleanMask(state.mask), shows = mask.ids.map(id => TRAITS.find(m => m.id === id)).filter(Boolean), real = realOf(state).slice(0, 4);
    const face = ui.traitFace === 'shows' ? 'shows' : 'is';
    const strip = shows.length ? `<p class="mw-mask-strip"><span><small>Shows</small>${esc(shows.map(m => low(m.label)).join(', '))}</span><span><small>Is</small>${real.length ? esc(real.map(m => low(m.label)).join(', ')) : '<i>no traits yet</i>'}</span></p>` : '';
    return `<div class="mw-face"><div class="mw-dyn-modes mw-two" role="group" aria-label="Who they are or what they show">
        <button type="button" data-face="is" aria-pressed="${face === 'is'}">Is<small>who they are</small></button>
        <button type="button" data-face="shows" aria-pressed="${face === 'shows'}">\u25d1 Shows<small>the act</small></button></div>${strip}</div>`;
}

export function maskView(state) {
    const mask = cleanMask(state.mask), on = new Set(mask.ids), at = holdAt(mask.hold), full = mask.ids.length >= MASK_MAX;
    const chips = mask.ids.map(id => TRAITS.find(m => m.id === id)).filter(Boolean)
        .map(m => `<button type="button" class="mw-mask-chip" data-mask-toggle="${m.id}" style="--mw-accent:${m.color}" aria-label="Take ${esc(m.label)} off the act">${esc(m.label)}<i aria-hidden="true">\u2715</i></button>`).join('');
    const hold = `<div class="mw-dial-one"><div class="mw-dial-head"><b>How well the act holds</b><small>${HOLDS[at][2]}</small></div>
        <div class="mw-dial-row" role="radiogroup" aria-label="How well the act holds" style="--mw-steps:3">${HOLDS.map(([v, label], i) => `<button type="button" role="radio" data-mask-hold="${v}" aria-checked="${i === at}" class="${i === at ? 'is-on' : ''}">${label}</button>`).join('')}</div></div>`;
    const rows = GROUPS.map(([id, name, icon]) => {
        const list = TRAITS.filter(m => m.category === id);
        return `<div class="mw-mask-group"><h5 class="mw-subhead">${icon} ${esc(name)}</h5>${list.map(m => `<button type="button" class="mw-pick-row mw-mask-row" data-mask-toggle="${m.id}" data-mask-words="${esc(low(`${m.label} ${m.cue ?? ''}`))}" aria-pressed="${on.has(m.id)}" ${!on.has(m.id) && full ? 'disabled' : ''}><b>${on.has(m.id) ? '\u2713 ' : ''}${esc(m.label)}</b>${m.cue ? `<small>${esc(m.cue)}</small>` : ''}</button>`).join('')}</div>`;
    }).join('');
    return `<section class="mw-mask">
        <p class="mw-explainer">What they show the world on purpose. The real traits stay on Is, underneath, and drive what they want and do; the act is how they hide it.</p>
        <div class="mw-mask-chips">${chips || '<p class="mw-dyn-empty">No act yet. Pick up to six traits below.</p>'}</div>
        ${hold}
        <input type="search" data-mask-find placeholder="Find a trait (warm, humble, calm\u2026)" aria-label="Find a trait for the act" autocomplete="off">
        <div class="mw-mask-list">${rows}</div></section>`;
}

// The search box hides rows that don't match, and groups left empty.
export function filterMask(panel, query) {
    const q = low(query).trim();
    panel.querySelectorAll('.mw-mask-group').forEach(g => {
        let hits = 0;
        g.querySelectorAll('[data-mask-words]').forEach(r => { const show = !q || r.dataset.maskWords.includes(q); r.hidden = !show; if (show) hits++; });
        g.hidden = !hits;
    });
}
