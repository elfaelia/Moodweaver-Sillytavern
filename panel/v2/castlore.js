// 4.0.4 (her ask): a side character can be linked to lorebook entries by hand, for when the entries about them
// aren't titled with their name (a family, a ward, a case file). The links live on the cast person as entry names
// (person.lore). "Read about them" reads every linked entry; the systems side can read person.lore too.
// The row is quiet on purpose: a spaced-caps eyebrow, the linked names as small dotted tags, one "Link" button.
import { ui, run } from '../../app/state.js';
import { loreFor, loreKey } from '../../app/lore.js';
import { escapeHtml as esc } from '../../engine/util.js';

export const castLoreNames = person => Array.isArray(person?.lore) ? person.lore.filter(Boolean) : [];
const entryOf = name => (run.loreBook?.list ?? []).find(e => loreKey(e.name) === loreKey(name));
// Everything the lorebook says about them: each linked entry, then the one that carries their name if not linked.
export function castLoreText(person) {
    const linked = castLoreNames(person).map(n => entryOf(n)?.text ? `${n}:\n${entryOf(n).text}` : '').filter(Boolean);
    const own = castLoreNames(person).some(n => loreKey(n) === loreKey(person?.name)) ? '' : loreFor(person?.name);
    return [...linked, own].filter(Boolean).join('\n\n').slice(0, 4000);
}
const first = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 90);
// An entry "fits" when its title or keys carry the person's name (or the first word of it).
const fits = (e, person) => { const n = loreKey(person?.name), w = n.split(' ').filter(x => x.length > 2);
    return [e.name, ...(e.keys ?? [])].map(loreKey).some(k => k === n || w.some(x => k.split(/[^a-z0-9]+/).includes(x))); };

export function castLoreRow(person) {
    if (!person) return '';
    const names = castLoreNames(person), open = ui.castLoreOpen === person.id;
    const tags = names.map(n => `<span class="v2-lore-tag"><span>${esc(n)}</span><button type="button" data-cast-lore-unlink="${esc(n)}" aria-label="Unlink ${esc(n)}">\u00d7</button></span>`).join('');
    return `<div class="v2-castlore${open ? ' is-open' : ''}" data-anchor="cast-lore"><div class="v2-castlore-head"><span class="v2-eyb">In the lorebook</span>
        <button type="button" class="v2-castlore-btn" data-cast-lore-open aria-expanded="${open}">${open ? 'Done' : names.length ? 'Link more' : 'Link entries'}</button></div>
        ${tags ? `<div class="v2-lore-tags">${tags}</div>` : open ? '' : '<p class="v2-castlore-none">No entries linked</p>'}
        ${open ? picker(person, names) : ''}</div>`;
}
function picker(person, names) {
    const book = run.loreBook?.list;
    if (!book) return '<p class="v2-castlore-none">Loading the lorebook\u2026</p>';
    if (!book.length) return '<p class="v2-castlore-none">This chat has no lorebook entries</p>';
    const taken = new Set(names.map(loreKey)), rows = book.filter(e => !taken.has(loreKey(e.name)));
    const sorted = [...rows.filter(e => fits(e, person)), ...rows.filter(e => !fits(e, person))];
    return `<input type="search" class="v2-castlore-q" data-cast-lore-q placeholder="Search entries" aria-label="Search lorebook entries" enterkeyhint="search">
        <div class="v2-castlore-list">${sorted.map(e => `<button type="button" class="v2-castlore-row" data-cast-lore-link="${esc(e.name)}" data-q="${esc(loreKey([e.name, ...(e.keys ?? []), first(e.text)].join(' ')))}">
            <b>${esc(e.name)}${fits(e, person) ? ' <i>fits</i>' : ''}</b><small>${esc(first(e.text))}</small></button>`).join('') || '<p class="v2-castlore-none">Every entry is linked</p>'}</div>`;
}
// Typing filters the rows in place, with no redraw.
export function filterCastLore(input) {
    const q = loreKey(input.value);
    for (const row of input.parentElement.querySelectorAll('[data-cast-lore-link]')) row.hidden = Boolean(q) && !row.dataset.q.includes(q);
}
