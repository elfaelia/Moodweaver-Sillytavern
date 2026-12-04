// The top of the panel: the people bar, the person card and the tab bar.
import { cardReadBlock } from '../app/card-read.js';
import { planet } from './planets.js';
import { playerName, selectedCast, subjectName } from '../app/chat.js';
import { readerProfile } from '../app/reader.js';
import { settings } from '../app/settings.js';
import { run, ui } from '../app/state.js';
import { activeMoods } from '../engine/state.js';
import { escapeHtml as esc, shortName } from '../engine/util.js';
import { level } from '../engine/strength.js';
import { sectionOf } from '../data/catalogue.js';
import { tagLabel } from './rows.js';
import { isFull } from '../engine/cast.js';
import { icon } from './icons.js';

// Sims plumbob: the top facets in the leading feeling's tone, the lower ones in the next feeling's.
// tone: { lead, shade, strength } from engine/tone.js. Stronger feelings glow brighter and bob faster.
export const PLUMBOB = tone => `<svg class="mw-plumbob" style="--mw-plumbob:${tone.lead};--mw-shade:${tone.shade};--mw-glow:${Math.round(6 + tone.strength / 8)}px;--mw-bob:${(5.5 - tone.strength / 40).toFixed(1)}s" viewBox="0 0 24 40" aria-hidden="true"><path d="M12 1 2 15h9z" opacity=".95"/><path d="M12 1l10 14h-11z" opacity=".7"/><path class="mw-facet-low" d="M2 15h9l1 24z" opacity=".75"/><path class="mw-facet-low" d="M11 15h11L12 39z" opacity=".5"/></svg>`;
// 2.2: every page opens on one header: a round gold-rimmed emblem (the person's own planet on their page), the title
// in the heading font, and one line under it. The utility buttons sit above it in the top bar (panel/render.js).
const medalIcon = name => `<span class="mw-medal" aria-hidden="true">${icon(name)}</span>`;
const medalOrb = (who, color) => `<span class="mw-medal is-orb is-${who}" style="--c:${color}" aria-hidden="true"><i></i></span>`;
const headHtml = (page, medal, title, sub) => `<header class="mw-head" data-page="${page}">${medal}<div class="mw-head-text"><h1 class="mw-title">${title}</h1>${sub ? `<p class="mw-sub">${sub}</p>` : ''}</div></header>`;
export function pageHead(ch, state, live) {
    if (ui.settingsOpen) return headHtml('settings', '<span class="mw-medal is-sun" aria-hidden="true"></span>', 'Settings', `Most hold for every chat. Clearing and defaults are for ${esc(ui.who === 'user' ? playerName() : ui.who === 'story' ? 'the story' : subjectName())}.`);
    if (ui.tab === 'tonight') {
        const where = live?.found ? live.location : '', when = live?.found ? live.time : '';
        const place = where.split(',')[0] || 'This scene', rest = where.includes(',') ? where.split(',').slice(1).join(',').trim() : '';
        return headHtml('scene', medalIcon('scene'), esc(rest ? `${place}, ${rest}` : place), esc([when, live?.sky?.time ? { dawn: 'dawn', day: 'daytime', dusk: 'dusk', night: 'night' }[live.sky.time] ?? '' : ''].filter(Boolean).join(' \u00b7 ') || 'The scene'));
    }
    if (ui.who === 'story') return headHtml('story', medalIcon('story'), 'The story', 'Genre, authors, tone and rules for this chat');
    if (dockOf(ui.tab) === 'music') return headHtml('music', medalIcon('music'), 'Music', 'Songs that follow the scene');
    if (dockOf(ui.tab) === 'us') return headHtml('us', medalIcon('bond'), `${esc(shortName(ch.name))} <span>and</span> ${esc(shortName(playerName()))}`, 'How they are together');
    const person = ui.who === 'cast' ? selectedCast() : null, name = subjectName();
    const top = activeMoods(state).find(m => sectionOf(m) === 'mood');
    const role = ui.who === 'char' ? 'Main character' : ui.who === 'user' ? 'Your character' : person?.inScene ? 'Side character \u00b7 in this scene' : 'Side character \u00b7 off scene';
    const boardState = ui.who === 'char' && live?.state.length ? live.state.slice(0, 2).map(t => t.text).join(', ') : '';
    const feeling = top ? `<b style="--c:${top.color}">${esc(tagLabel(top).toLowerCase())}</b>, ${esc(level(state.moods[top.id]).toLowerCase())}` : boardState ? `<b>${esc(boardState)}</b> <em>from the story</em>` : '';
    return headHtml(ui.who, medalOrb(ui.who, top?.color ?? '#9d93c9'), esc(name), `${role}${feeling ? ` \u00b7 ${feeling}` : ''}`);
}
// Under a person's header: their switches as one row of pills, and for a side character the cast tools.
export function personCard(ch, state) {
    const person = ui.who === 'cast' ? selectedCast() : null;
    const canRead = ui.who !== 'story' && readerProfile() && state.enabled;
    const pill = (field, checked, label, title = '') => `<label class="mw-switch-pill"${title ? ` title="${title}"` : ''}><input type="checkbox" data-field="${field}" ${checked ? 'checked' : ''}><span>${label}</span></label>`;
    return `<div class="mw-person-switches" role="group" aria-label="Switches">${pill('enabled', state.enabled, ui.who === 'char' ? 'On' : 'Send', ui.who === 'char' ? 'Send this person\u2019s settings to Claude' : 'Send these settings to Claude')}
        ${person?.group ? `<span class="mw-cast-group">${esc(person.group)}</span>` : ''}${person ? `${pill('castInScene', person.inScene, 'In scene')}${pill('castFull', isFull(person), 'Full page', 'A full page gives them everything the main two have')}` : ''}
        ${canRead ? `<button type="button" class="mw-quick-read" data-action="analyse" ${run.pending ? 'disabled' : ''} title="Read the scene now">${icon('read')}<span>${run.pending ? 'Reading\u2026' : 'Read the scene'}</span></button>` : ''}</div>
    ${person ? `<div class="mw-cast-read">${cardReadBlock('cast')}</div>` : ''}
    ${person ? `<details class="mw-cast-edit mw-manage"><summary>Manage ${esc(person.name)} and the cast</summary>
        <div class="mw-cast-add"><input type="text" data-field="castName" maxlength="80" aria-label="Supporting character name" value="${esc(person.name)}"><button data-action="cast-remove">Remove</button></div>
        <div class="mw-actions"><button data-action="cast-default">Save cast for ${esc(ch.name)}</button>${settings().castDefaults[`char:${ch.avatar}`]?.length ? '<button data-action="cast-load">Load saved cast</button>' : ''}</div>
        <p class="mw-fine">Saved casts carry over to ${esc(ch.name)}\u2019s new chats.</p></details>` : ''}
    ${ui.castAction && ui.castAction !== 'adding' ? `<div class="mw-cast-confirm" role="group" aria-label="Confirm cast change"><p class="mw-fine">${ui.castAction === 'load' ? 'Replace this chat\u2019s cast and its sliders with the saved version? Everyone will start off scene.' : `Remove ${esc(person?.name ?? '')} from this chat\u2019s cast? The saved default will stay as it is.`}</p><div class="mw-actions"><button data-action="cast-${ui.castAction}-confirm">${ui.castAction === 'load' ? 'Load saved cast' : 'Remove'}</button><button data-action="cast-cancel">Cancel</button></div></div>` : ''}`;
}
// 2.0: the dock holds places and people, not categories. Tonight is the scene at a glance; each person is one
// page with chapters (the chips at the top); Us is the relationship from either side; then Story and Music.
const TABS = [['mood', '\u263e', 'Feels', '#c9b8f0'], ['needs', '\u25d4', 'Body', '#9fd3b4'], ['state', '\u2302', 'Facts', '#9fc6c0'], ['trait', '\u2742', 'Traits', '#e3c38f'], ['psyche', '\u262f\ufe0e', 'Mind', '#b8a6e0'], ['skills', '\u272a', 'Skills', '#9fc0e8'], ['period', '\u2766', 'Setting', '#d9b98c'], ['wants', '\u2606', 'Wants', '#e5ca7f'], ['items', '\u2302', 'Things', '#c8b48f'], ['crime', '\u2696', 'Crime', '#e0909a'],
    ['dyn', '\u25c8', 'Dynamics', '#d6a8f0'], ['rel', '\u2665', 'Bonds', '#ef9fbe'], ['turn', '\u21cb', 'Turn-ons', '#e7a6c4'], ['intimacy', '\u2698', 'Intimacy', '#d49bc9'], ['music', '\u266b', 'Music', '#9fd3c9']];
const US = ['dyn', 'rel', 'turn', 'intimacy'];
// Which group of the dock a tab lives in: the scene, a person's page, the two of them, or music.
export const dockOf = tab => tab === 'tonight' ? 'tonight' : tab === 'music' ? 'music' : US.includes(tab) ? 'us' : 'person';
const musicShown = () => settings().musicTab !== false;
const SLIM_TABS = new Set(['mood', 'state', 'trait', 'rel']);
export const tabsFor = who => TABS.filter(([k]) => !(who === 'cast' && !isFull(selectedCast()) && !SLIM_TABS.has(k)) && !(k === 'wants' && settings().wantsTab === false) && !(k === 'music' && !musicShown()) && !(k === 'state' && who === 'user') && !(k === 'period' && !['char', 'user'].includes(who)) && !(k === 'dyn' && !['char', 'user'].includes(who)) && !(k === 'items' && !['char', 'user'].includes(who)) && !(k === 'crime' && (!['char', 'user'].includes(who) || settings().crimes === false)))
    .map(row => who === 'user' && row[0] === 'needs' ? ['needs', '\u25d0', 'You', '#9fd3b4'] : row);
// Where the dock's light sits right now.
export const dockHere = () => ui.settingsOpen ? '' : ui.tab === 'tonight' ? 'tonight' : ui.who === 'story' ? 'story' : ui.tab === 'music' ? 'music' : US.includes(ui.tab) ? 'us' : ui.who === 'cast' ? '' : ui.who;
// The chapter chips for the open page (none when it holds a single tab). On a person's page they sit in two even
// rows, so every chapter is one tap and nothing scrolls sideways.
export function tabBar(counts) {
    const tabs = tabsFor(ui.who).filter(([k]) => dockOf(k) === dockOf(ui.tab));
    if (tabs.length < 2) return '';
    const cols = tabs.length > 4 ? Math.ceil(tabs.length / 2) : tabs.length;
    return `<nav class="mw-tabbar mw-chapters" style="--mw-cols:${cols}" role="tablist" aria-label="Chapters">${tabs.map(([k, , label, color]) =>
        `<button type="button" role="tab" data-tab="${k}" aria-selected="${ui.tab === k}" aria-pressed="${ui.tab === k}" style="--mw-tab:${color}">${icon(k === 'needs' && ui.who === 'user' ? 'you' : k)}<span class="mw-tab-label">${label}</span>${counts[k] ? `<i>${counts[k]}</i>` : ''}</button>`).join('')}</nav>`;
}
// On Us: whose side of the relationship you're looking at.
export function usSides(ch) {
    const cast = ui.who === 'cast' ? selectedCast() : null;
    const side = (who, name, extra = '') => `<button type="button" data-us-side="${who}"${extra} aria-pressed="${ui.who === who && (!cast || who !== 'cast' || cast.id === ui.selectedCastId)}">${esc(shortName(name))}</button>`;
    return `<div class="mw-us-sides" role="group" aria-label="Whose side"><span class="mw-lab-inline">Seen from</span>${side('char', ch.name)}${side('user', playerName())}${cast ? side('cast', cast.name, ` data-cast-id="${esc(cast.id)}"`) : ''}</div>`;
}
export function dockBar(ch, badges = {}) {
    const here = dockHere(), first = n => esc(shortName(n ?? '').split(/\s+/)[0] || n || '');
    const places = [['tonight', 'scene', 'Scene', 0], ['char', 'planet', first(ch?.name) || 'Them', badges.char ?? 0], ['user', 'earth', first(playerName()), badges.user ?? 0], ['us', 'bond', 'Bond', 0], ['story', 'story', 'Story', 0], ...(musicShown() ? [['music', 'music', 'Music', 0]] : [])];
    const close = settings().dockClose !== false;
    return `<nav class="mw-dock" aria-label="Places">${places.map(([key, ic, label, n]) =>
        `<button type="button" data-dock="${key}" aria-pressed="${here === key}"><span class="mw-dock-icon${key === 'char' || key === 'user' ? ' is-world' : ''}" aria-hidden="true">${key === 'char' ? planet('gold', 28) : key === 'user' ? planet('rose', 28) : icon(ic)}${n ? `<i>${n}</i>` : ''}</span><span class="mw-dock-label">${label}</span></button>`).join('')}${close ? `<button type="button" class="mw-dock-close" data-action="close" aria-label="Close Moodweaver"><span class="mw-dock-icon" aria-hidden="true">${icon('close')}</span><span class="mw-dock-label">Close</span></button>` : ''}</nav>`;
}
// The tab one swipe away: dir 1 is the next, -1 the one before. Stays put at either end.
export function tabStep(dir) {
    const order = tabsFor(ui.who).map(([k]) => k).filter(k => dockOf(k) === dockOf(ui.tab)), i = order.indexOf(ui.tab);
    return order[Math.max(0, Math.min(order.length - 1, (i < 0 ? 0 : i) + dir))];
}
