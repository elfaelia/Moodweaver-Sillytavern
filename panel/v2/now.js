// 4.0.1 Person \u203a Now (round thirteen). A split card with an irregular seam: what they show (to whom) on pale paper,
// what they feel on deep cobalt. Under it the feelings, each in its own colour, as a short track: the fill is now,
// the small upright mark is where it settles. A tap opens the row (why, and \u2212 / + over the moon steps); a step
// changes only that row on screen and saves in the background, so a tap never waits for the page to be rebuilt.
import { BY_ID } from '../../data/catalogue.js';
import { level } from '../../engine/strength.js';
import { escapeHtml as esc, shortName } from '../../engine/util.js';
import { faces, feelings, setFeeling } from '../../app/model.js';
import { selectedCast, target } from '../../app/chat.js';
import { run, ui } from '../../app/state.js';
import { chev, star4 } from './art.js';

export const STOPS = [0, 5, 15, 30, 50, 70, 85, 95, 100];
const SHOWN = 6;
const LAYER = { unresolved: 'unresolved, stays until resolved', sentiment: 'built up over many replies' };
export const whoKey = () => ui.who === 'cast' ? selectedCast()?.id ?? '' : ui.who;
const cap = s => { const t = String(s ?? ''); return t.charAt(0).toUpperCase() + t.slice(1); };

// 5.1.40: one feeling can be held at two people (possessive at Lamb, possessive at no one in particular). Each row is
// its own: opened, stepped and saved by feeling and who it's aimed at. A row aimed at someone says who, on the row.
const rowKey = f => `${f.id}>${f.about ?? ''}`;
function row(f, open, twice = false) {
    const c = BY_ID[f.id]?.color ?? '#cfc6ff', settle = f.layer === 'reaction' && f.settles !== f.value, fades = settle && !f.settles;
    const detail = [level(f.value), f.about ? `at ${shortName(f.about)}` : '', LAYER[f.layer] ?? ''].filter(Boolean).join(' \u00b7 ');
    return `<div class="v2-fl" data-feel="${esc(f.id)}" data-about="${esc(f.about ?? '')}"${f.folded ? ' data-folded="1"' : ''} data-v="${f.value}" data-open="${open}" style="--c:${c}">
        <button type="button" class="v2-fh" data-v2-open aria-expanded="${open}"><span class="v2-ml">${esc(f.label)}${f.about ? ` <small>at ${esc(shortName(f.about))}</small>` : twice ? ' <small>in general</small>' : ''}</span><span class="v2-tr" aria-hidden="true"><i style="width:${f.value}%"></i>${settle && !fades ? `<b style="left:${f.settles}%"></b>` : ''}</span><span class="v2-mv">${f.value}</span>${chev}</button>
        <div class="v2-fx"><p><span class="v2-lv">${esc(detail)}</span>${f.why ? `<br>${esc(cap(f.why))}` : ''}${fades ? '<br>Fades as the scene changes' : settle ? `<br>Settles at ${f.settles}` : ''}</p>
            <div class="v2-stp" role="group" aria-label="${esc(f.label)}"><button type="button" data-v2-step="-1" aria-label="Less ${esc(f.label.toLowerCase())}">\u2212</button><span>${f.value}</span><button type="button" data-v2-step="1" aria-label="More ${esc(f.label.toLowerCase())}">+</button></div></div></div>`;
}

export function nowBlock(ch) {
    const who = whoKey(); if (!ch || !who) return '';
    const all = feelings(ch, who).filter(f => f.layer !== 'disposition');
    const open = ui.v2Open?.[who] ?? new Set();
    const masks = faces(ch, who);
    const top = all[0];
    const shows = masks.filter(x => x.shows.length).slice(0, 2);
    const seam = shows.length || top ? `<section class="v2-seam">
        <div class="v2-shows"><span class="v2-eyb">Shows</span>${shows.length ? shows.map((x, i) => `<b${i ? ' class="b2"' : ''}>${esc(cap(x.shows[0]))}</b><small>to ${esc(shortName(x.to))}</small>`).join('') : '<b class="is-none">Nothing hidden</b><small>no mask set</small>'}</div>
        <div class="v2-feels"><span class="v2-eyb">Feels</span>${top ? `<b>${esc(top.label)}</b><small>${esc(top.about ? `at ${shortName(top.about)}` : level(top.value).toLowerCase())}</small>${all[1] ? `<b class="b2">${esc(all[1].label)}</b><small>${esc(all[1].about ? `at ${shortName(all[1].about)}` : level(all[1].value).toLowerCase())}</small>` : ''}` : '<b class="is-none">Nothing yet</b>'}${star4(12, 'v2-fs')}</div></section>` : '';
    const anySettle = all.some(f => f.layer === 'reaction' && f.settles && f.settles !== f.value);
    const seen = new Map(); for (const f of all) seen.set(f.label, (seen.get(f.label) ?? 0) + 1);
    const draw = f => row(f, open.has(rowKey(f)), seen.get(f.label) > 1);
    const rows = all.slice(0, SHOWN).map(draw).join('');
    const rest = all.slice(SHOWN);
    const panel = `<section class="v2-panel v2-feelings"><span class="v2-tab">Feelings</span>
        ${anySettle ? '<div class="v2-mkey"><span><i class="kn"></i>now</span><span><i class="ks"></i>heading to</span></div>' : ''}
        ${all.length ? rows : `<p class="v2-empty">No feelings yet. ${ui.who === 'char' ? 'The story moves them as it goes, or add some below.' : 'Add some below.'}</p>`}
        ${rest.length ? `<details class="v2-allfeel"><summary class="v2-more">All feelings (${all.length})${chev}</summary>${rest.map(draw).join('')}</details>` : ''}
        ${all.length ? '<button type="button" class="v2-more v2-clear" data-action="clear">Clear feelings</button>' : ''}</section>`;
    return `<div class="v2-now">${seam}${panel}</div>`;
}

// A tap on a row: open or close it in place; remembered for the next time the page is built.
export function toggleFeeling(button) {
    const r = button.closest('.v2-fl'), on = r.dataset.open !== 'true', who = whoKey();
    r.dataset.open = String(on); button.setAttribute('aria-expanded', String(on));
    ui.v2Open ??= {}; const set = ui.v2Open[who] ??= new Set(); const k = `${r.dataset.feel}>${r.dataset.about ?? ''}`; on ? set.add(k) : set.delete(k);
}
// \u2212 / +: move to the next moon step, show it at once, save a moment later (quick taps share one save).
const waits = new Map();
export function stepFeeling(button) {
    const r = button.closest('.v2-fl'), cur = Number(r.dataset.v), d = Number(button.dataset.v2Step);
    const next = d > 0 ? STOPS.find(s => s > cur) ?? 100 : [...STOPS].reverse().find(s => s < cur) ?? 0;
    if (next === cur) return;
    r.dataset.v = String(next); r.classList.toggle('is-off', next === 0);
    r.querySelector('.v2-tr i').style.width = `${next}%`;
    for (const el of r.querySelectorAll('.v2-mv, .v2-stp span')) el.textContent = String(next);
    const lv = r.querySelector('.v2-lv'); if (lv) lv.textContent = [level(next), ...lv.textContent.split(' \u00b7 ').slice(1)].join(' \u00b7 ');
    const ch = target(), who = whoKey(), id = r.dataset.feel, about = r.dataset.about ?? '', folded = r.dataset.folded === '1' && Boolean(about), key = `${who}:${id}>${about}`;
    clearTimeout(waits.get(key));
    waits.set(key, setTimeout(() => { waits.delete(key); setFeeling(ch, who, id, next, about).then(() => folded ? setFeeling(ch, who, id, 0, '') : null).then(() => { run.uiRev = (run.uiRev ?? 0) + 1; }).catch(err => console.error('[Moodweaver] could not save the feeling', err)); }, 350));
}
