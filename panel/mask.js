// 2.0.57: Traits \u203a Shows / Is. "Is" is the Traits tab as it was: who they really are. "Shows" is the act: traits
// they show the world on purpose, picked from the same lists, and how well the act holds. A strip under the switch
// sums up both sides, so the contrast reads at a glance from either view.
import { CATEGORIES, MOODS, isAuthor, sectionOf } from '../data/catalogue.js';
import { MASK_MAX, cleanMask } from '../engine/state.js';
import { escapeHtml as esc } from '../engine/util.js';
import { ui } from '../app/state.js';
import { actLimits } from '../engine/act-break.js';
import { fillLazy } from './render.js';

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
        <button type="button" data-face="shows" aria-pressed="${face === 'shows'}">Shows<small>the act</small></button></div>${strip}</div>`;
}

// 2.0.62: laid out like the Is side, so it scrolls and responds the same: the act as chips in the hero card, then
// one folding group per kind of trait, drawn only when opened. Tapping a row puts it on the act or takes it off.
export function maskView(state, act = null) {
    const mask = cleanMask(state.mask), on = new Set(mask.ids), at = holdAt(mask.hold), full = mask.ids.length >= MASK_MAX;
    const chips = mask.ids.map(id => TRAITS.find(m => m.id === id)).filter(Boolean)
        .map(m => `<span class="mw-chip-wrap"><span class="mw-chip" style="--mw-accent:${m.color}">${esc(m.label)}</span><button type="button" class="mw-chip-x" data-mask-toggle="${m.id}" aria-label="Take ${esc(m.label)} off the act" title="Take ${esc(m.label)} off the act">\u2715</button></span>`).join('');
    const hold = `<div class="mw-dial-one"><div class="mw-dial-head"><b>How well the act holds</b><small>${HOLDS[at][2]}</small></div>
        <div class="mw-dial-row" role="radiogroup" aria-label="How well the act holds" style="--mw-steps:3">${HOLDS.map(([v, label], i) => `<button type="button" role="radio" data-mask-hold="${v}" aria-checked="${i === at}" class="${i === at ? 'is-on' : ''}">${label}</button>`).join('')}</div></div>`;
    const row = m => `<button type="button" class="mw-pick-row mw-mask-row" data-mask-toggle="${m.id}" data-mask-words="${esc(low(`${m.label} ${m.cue ?? ''}`))}" aria-pressed="${on.has(m.id)}" ${!on.has(m.id) && full ? 'disabled' : ''}><b>${on.has(m.id) ? '\u2713 ' : ''}${esc(m.label)}</b>${m.cue ? `<small>${esc(m.cue)}</small>` : ''}</button>`;
    const groups = GROUPS.map(([id, name, icon, color]) => {
        const list = TRAITS.filter(m => m.category === id), n = list.filter(m => on.has(m.id)).length, key = `mask-${id}`;
        ui.lazyBodies?.set(key, () => list.map(row).join(''));
        return `<details data-mask-group="${key}" class="mw-mask-group" style="--mw-accent:${color}"><summary><span class="mw-category-icon">${icon}</span><span>${esc(name)}</span><small>${n ? `${n} on` : list.length}</small></summary><div class="mw-category-body" data-lazy="${key}" data-count="${list.length}"></div></details>`;
    }).join('');
    return `<div class="mw-summary mw-hero" data-chapter="trait"><i class="mw-hero-art" aria-hidden="true"></i><div class="mw-section-label">The act<span>${mask.ids.length} of ${MASK_MAX}</span></div>
        <div class="mw-chips">${chips || '<p class="mw-hero-empty">No act yet. Open a group below and tap up to six traits they show the world.</p>'}</div></div>
    ${act?.mode && act.mode !== '' ? `<p class="mw-act-break is-${act.mode}" role="status">${act.mode === 'drop' ? '\u26a1 Act dropped' : act.mode === 'crack' ? '\u2604 Act cracking' : '\u25d0 Act coming back'}<small>${act.mode === 'back' ? 'patchy for a reply or two' : act.feel ? `${esc(String(MOODS.find(m => m.id === act.feel)?.label ?? '').toLowerCase())} is too strong to hide` : 'the stress is too much'}</small></p>` : ''}
    <p class="mw-explainer">What they show the world on purpose. The real traits stay on Is, underneath, and drive what they want and do; the act is how they hide it.</p>
    <section class="mw-mask">${hold}<p class="mw-fine">${(() => { const l = actLimits(mask.hold); return `It cracks when sadness or anger reaches ${l.crack}% or stress runs very high, and drops when one reaches ${l.drop}% or stress breaks. Settings \u203a Feelings and people can turn this off.`; })()}</p></section>
    <div class="mw-tools"><input class="mw-search" type="search" data-mask-find placeholder="Find a trait (warm, humble, calm\u2026)" aria-label="Find a trait for the act" autocomplete="off"></div>
    <div class="mw-categories mw-mask-list">${groups}</div>`;
}

// The search box opens the groups with a match (drawing their rows) and hides the rest; empty, it folds them again.
export function filterMask(panel, query) {
    const q = low(query).trim();
    panel.querySelectorAll('details.mw-mask-group').forEach(g => {
        if (q) fillLazy(g);
        let hits = 0;
        g.querySelectorAll('[data-mask-words]').forEach(r => { const show = !q || r.dataset.maskWords.includes(q); r.hidden = !show; if (show) hits++; });
        g.hidden = Boolean(q) && !hits; if (q) g.open = hits > 0;
    });
}
