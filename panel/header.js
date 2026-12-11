// The top of the panel: the people bar, the person card and the tab bar.
import { cardReadBlock } from '../app/card-read.js';
import { playerName, selectedCast, subjectName } from '../app/chat.js';
import { readerProfile } from '../app/reader.js';
import { settings } from '../app/settings.js';
import { run, ui } from '../app/state.js';
import { activeMoods } from '../engine/state.js';
import { callName, escapeHtml as esc, shortName } from '../engine/util.js';
import { level } from '../engine/strength.js';
import { sectionOf } from '../data/catalogue.js';
import { tagLabel } from './rows.js';
import { isFull } from '../engine/cast.js';
import { icon } from './icons.js';
import { art } from './v2/art.js';
import { storyPage } from './v2/story.js';
import { castLoreRow } from './v2/castlore.js';

// Sims plumbob: the top facets in the leading feeling's tone, the lower ones in the next feeling's.
// tone: { lead, shade, strength } from engine/tone.js. Stronger feelings glow brighter and bob faster.
export const PLUMBOB = tone => `<svg class="mw-plumbob" style="--mw-plumbob:${tone.lead};--mw-shade:${tone.shade};--mw-glow:${Math.round(6 + tone.strength / 8)}px;--mw-bob:${(5.5 - tone.strength / 40).toFixed(1)}s" viewBox="0 0 24 40" aria-hidden="true"><path d="M12 1 2 15h9z" opacity=".95"/><path d="M12 1l10 14h-11z" opacity=".7"/><path class="mw-facet-low" d="M2 15h9l1 24z" opacity=".75"/><path class="mw-facet-low" d="M11 15h11L12 39z" opacity=".5"/></svg>`;
// 4.0.1 (new look): every page opens on an editorial header: a small spaced eyebrow, the title in Instrument Serif
// italic, and a short line under a hairline. A person's Now page sets their name large across their own big planet,
// cropped past the edge. The Scene page draws its own header beside the dynamic's arch (panel/v2/scene.js).
const v2Head = (page, eyb, title, col = '', extra = '', cls = '') => `<header class="mw-head v2-head${cls}" data-page="${page}">${extra}${eyb ? `<span class="v2-eyb">${eyb}</span>` : ''}<h1 class="v2-title">${title}</h1>${col ? `<p class="v2-col">${col}</p>` : ''}</header>`;
const nowGroup = tab => ['glance', 'mood', 'needs'].includes(tab);
export function pageHead(ch, state, live) {
    if (ui.settingsOpen) return v2Head('settings', 'Moodweaver', 'Settings', `Most hold for every chat. Clearing and defaults are for ${esc(ui.who === 'user' ? playerName() : ui.who === 'story' ? 'the story' : subjectName())}.`);
    if (ui.tab === 'tonight') return '';
    if (ui.who === 'story') { const sp = storyPage(); return sp === 'know' ? v2Head('story', 'Story', 'Who knows what', '') : sp === 'swipes' ? v2Head('story', 'Story', 'Compare swipes', '') : sp === 'note' ? v2Head('story', 'Sent with the last reply', 'The note', '') : sp === 'writing' ? v2Head('story', 'Story', 'Writing', 'Genre, authors, tone and rules for this chat') : v2Head('story', 'Story', 'The story', ''); }
    if (dockOf(ui.tab) === 'music') return v2Head('music', 'Music', 'Music', 'Songs that follow the scene');
    // 4.1.2: Dynamics draws its own dome (panel/v2/dyn.js).
    if (ui.tab === 'dyn' && ['char', 'user'].includes(ui.who)) return '';
    if (dockOf(ui.tab) === 'us') return v2Head('us', 'Dynamics', `${esc(shortName(ch.name))} <span>and</span> ${esc(shortName(playerName()))}`, '', '', ' is-us');
    const person = ui.who === 'cast' ? selectedCast() : null, name = subjectName();
    const top = activeMoods(state).filter(m => sectionOf(m) === 'mood' && m.category !== 'masks').sort((a, b) => (state.moods[b.id] ?? 0) - (state.moods[a.id] ?? 0))[0];
    const role = ui.who === 'char' ? 'Main character' : ui.who === 'user' ? 'Your character' : person?.inScene ? 'Side character \u00b7 in this scene' : 'Side character \u00b7 off scene';
    const boardState = ui.who === 'char' && live?.state.length ? live.state.slice(0, 2).map(t => t.text).join(', ') : '';
    const feeling = top ? `<b style="--c:${top.color}">${esc(tagLabel(top))}</b>, ${esc(level(state.moods[top.id]).toLowerCase())}${state.about?.[top.id] ? ` <span>at ${esc(shortName(state.about[top.id]))}</span>` : ''}` : boardState ? `<b>${esc(boardState)}</b> <span>from the story</span>` : '';
    const big = nowGroup(ui.tab) && ['char', 'user'].includes(ui.who);
    const planetArt = big ? `<img class="v2-hero-planet is-${ui.who}" src="${art(ui.who === 'char' ? 'gold-xl' : 'rose-xl')}" alt="" decoding="async">` : '';
    const long = name.length > 11 ? ' is-long' : '';
    return v2Head(ui.who, esc(role), `<span class="v2-name${long}">${esc(name)}</span>`, feeling, planetArt, big ? ' is-person has-planet' : ' is-person');
}
// Under a person's header: their switches as one row of pills, and for a side character the cast tools.
export function personCard(ch, state) {
    const person = ui.who === 'cast' ? selectedCast() : null;
    const canRead = ui.who !== 'story' && readerProfile() && state.enabled;
    const pill = (field, checked, label, title = '') => `<label class="mw-switch-pill"${title ? ` title="${title}"` : ''}><input type="checkbox" data-field="${field}" ${checked ? 'checked' : ''}><span>${label}</span></label>`;
    return `<div class="mw-person-switches" role="group" aria-label="Switches">${pill('enabled', state.enabled, ui.who === 'char' ? 'On' : 'Send', ui.who === 'char' ? 'Send this person\u2019s settings to Claude' : 'Send these settings to Claude')}
        ${person?.group ? `<span class="mw-cast-group">${esc(person.group)}</span>` : ''}${person ? `${pill('castInScene', person.inScene, 'In scene')}${pill('castFull', isFull(person), 'Full page', 'A full page gives them everything the main two have')}` : ''}
        ${canRead ? `<button type="button" class="mw-quick-read" data-action="analyse" ${run.pending ? 'disabled' : ''} title="Read the scene now">${icon('read')}<span>${run.pending ? 'Reading\u2026' : 'Read the scene'}</span></button>` : ''}</div>
    ${person ? `<div class="mw-cast-read">${cardReadBlock('cast')}</div>${castLoreRow(person)}` : ''}
    ${person ? `<details class="mw-cast-edit mw-manage"><summary>Manage ${esc(person.name)} and the cast</summary>
        <div class="mw-cast-add"><input type="text" data-field="castName" maxlength="80" aria-label="Supporting character name" value="${esc(person.name)}"><button data-action="cast-remove">Remove</button></div>
        <div class="mw-actions"><button data-action="cast-default">Save cast for ${esc(ch.name)}</button>${settings().castDefaults[`char:${ch.avatar}`]?.length ? '<button data-action="cast-load">Load saved cast</button>' : ''}</div>
        <p class="mw-fine">Saved casts carry over to ${esc(ch.name)}\u2019s new chats.</p></details>` : ''}
    ${ui.castAction && ui.castAction !== 'adding' ? `<div class="mw-cast-confirm" role="group" aria-label="Confirm cast change"><p class="mw-fine">${ui.castAction === 'load' ? 'Replace this chat\u2019s cast and its sliders with the saved version? Everyone will start off scene.' : `Remove ${esc(person?.name ?? '')} from this chat\u2019s cast? The saved default will stay as it is.`}</p><div class="mw-actions"><button data-action="cast-${ui.castAction}-confirm">${ui.castAction === 'load' ? 'Load saved cast' : 'Remove'}</button><button data-action="cast-cancel">Cancel</button></div></div>` : ''}`;
}
// 2.0: the dock holds places and people, not categories. Tonight is the scene at a glance; each person is one
// page with chapters (the chips at the top); Us is the relationship from either side; then Story and Music.
const TABS = [['glance', '\u25ce', 'Overview', '#e8d9b0'], ['mood', '\u263e', 'Feels', '#c9b8f0'], ['needs', '\u25d4', 'Body', '#9fd3b4'], ['profile', '\u2606', 'Profile', '#d8c6e8'], ['trait', '\u2742', 'Traits', '#e3c38f'], ['psyche', '\u262f\ufe0e', 'Mind', '#b8a6e0'], ['skills', '\u272a', 'Skills', '#9fc0e8'], ['memories', '\u2767', 'Memories', '#c9b48f'], ['state', '\u2302', 'Facts', '#9fc6c0'], ['items', '\u25a3', 'Things', '#c8b48f'], ['crime', '\u2696', 'Crime', '#e0909a'], ['period', '\u2766', 'Era', '#d9b98c'], ['wants', '\u2606', 'Wants', '#e5ca7f'],
    ['dyn', '\u25c8', 'Dynamics', '#d6a8f0'], ['rel', '\u2665', 'Bonds', '#ef9fbe'], ['turn', '\u21cb', 'Turn-ons', '#e7a6c4'], ['intimacy', '\u2698', 'Intimacy', '#d49bc9'], ['music', '\u266b', 'Music', '#9fd3c9']];
// 4.0.4 (her ask): Profile is the first chapter of Who, and Has became Life. A person's chapters sit in four groups,
// named by plain words on a ruled line (Now, Who, Life, Wants); a group
// with more than one chapter shows them as a small squared switch under the words. The order above is the order a
// swipe walks through.
const GROUPS = [['now', 'Now', ['glance', 'mood', 'needs']], ['who', 'Who', ['profile', 'trait', 'psyche', 'skills', 'memories']], ['life', 'Life', ['state', 'items', 'crime', 'period']], ['wants', 'Wants', ['wants']]];
const SUB = { glance: 'Overview', mood: 'Feelings', needs: 'Body', profile: 'Profile', trait: 'Traits', psyche: 'Mind', skills: 'Skills', memories: 'Memories', state: 'Facts', items: 'Things', crime: 'Crime', period: 'Era' };
export const groupOf = tab => GROUPS.find(g => g[2].includes(tab))?.[0] ?? '';
const US = ['dyn', 'rel', 'turn', 'intimacy'];
// Which group of the dock a tab lives in: the scene, a person's page, the two of them, or music.
export const dockOf = tab => tab === 'tonight' ? 'tonight' : tab === 'music' ? 'music' : US.includes(tab) ? 'us' : 'person';
const musicShown = () => settings().musicTab !== false;
const SLIM_TABS = new Set(['mood', 'profile', 'state', 'trait', 'rel']);
export const tabsFor = who => TABS.filter(([k]) => !(k === 'glance' && !['char', 'user'].includes(who)) && !(who === 'cast' && !isFull(selectedCast()) && !SLIM_TABS.has(k)) && !(k === 'memories' && who !== 'char') && !(k === 'wants' && settings().wantsTab === false) && !(k === 'music' && !musicShown()) && !(k === 'state' && who === 'user') && !(k === 'period' && !['char', 'user'].includes(who)) && !(k === 'dyn' && !['char', 'user'].includes(who)) && !(k === 'items' && !['char', 'user'].includes(who)) && !(k === 'crime' && (!['char', 'user'].includes(who) || settings().crimes === false)))
    .map(row => who === 'user' && row[0] === 'needs' ? ['needs', '\u25d0', 'Body', '#9fd3b4'] : row);
// Where the dock's light sits right now.
export const dockHere = () => ui.settingsOpen ? '' : ui.tab === 'tonight' ? 'tonight' : ui.who === 'story' ? 'story' : ui.tab === 'music' ? 'music' : US.includes(ui.tab) ? 'us' : ui.who === 'cast' ? '' : ui.who;
// The words along the top of a page: a person's four groups (and the chapters of the open group), or the pages of
// Dynamics. The one you're on is marked by a small drawn star under it.
const word = (k, label, on, extra = '') => `<button type="button" role="tab" data-tab="${k}" aria-selected="${on}" aria-pressed="${on}"${extra}>${label}</button>`;
export function tabBar() {
    const tabs = tabsFor(ui.who).filter(([k]) => dockOf(k) === dockOf(ui.tab)), keys = tabs.map(([k]) => k);
    if (dockOf(ui.tab) === 'person') {
        const groups = GROUPS.map(([g, label, ks]) => [g, label, ks.filter(k => keys.includes(k))]).filter(([, , ks]) => ks.length);
        const here = groupOf(ui.tab); (ui.lastSub ??= {})[here] = ui.tab;
        const words = groups.length > 1 ? `<nav class="v2-tabs" role="tablist" aria-label="Pages">${groups.map(([g, label, ks]) => word(ks.includes(ui.lastSub[g]) ? ui.lastSub[g] : ks[0], label, g === here)).join('')}</nav>` : '';
        const subs = groups.find(g => g[0] === here)?.[2] ?? [];
        const seg = subs.length > 1 ? `<div class="v2-seg" role="group" aria-label="Chapters" style="--n:${subs.length}">${subs.map(k => `<button type="button" data-tab="${k}" aria-pressed="${k === ui.tab}">${SUB[k]}</button>`).join('')}</div>` : '';
        return `<div class="v2-tabbar" data-tabbar>${words + seg}</div>`;
    }
    if (tabs.length < 2) return '';
    return `<div class="v2-tabbar" data-tabbar><nav class="v2-tabs" role="tablist" aria-label="Pages">${tabs.map(([k, , label]) => word(k, label, ui.tab === k)).join('')}</nav></div>`;
}
// 4.0.4: a kept page still shows the tab bar it was built with, so the switch is redrawn on it each time (which
// chapter each word opens, and what's pressed): see render.js.
// On Us: whose side of the relationship you're looking at.
export function usSides(ch) {
    const cast = ui.who === 'cast' ? selectedCast() : null;
    const side = (who, name, extra = '') => `<button type="button" data-us-side="${who}"${extra} aria-pressed="${ui.who === who && (!cast || who !== 'cast' || cast.id === ui.selectedCastId)}">${esc(shortName(name))}</button>`;
    return `<div class="mw-us-sides" role="group" aria-label="Whose side"><span class="mw-lab-inline">Seen from</span>${side('char', ch.name)}${side('user', playerName())}${cast ? side('cast', cast.name, ` data-cast-id="${esc(cast.id)}"`) : ''}</div>`;
}
// The dock: the scene, the two main people as their own small planets, the two of them, the story and music.
export function dockBar(ch) {
    const here = dockHere(), first = n => esc(callName(n ?? '').split(/\s+/)[0] || n || '');
    const places = [['tonight', icon('scene'), 'Scene'], ['char', `<img class="v2-dock-planet is-char" src="${art('gold')}" alt="" decoding="async">`, first(ch?.name) || 'Them'], ['user', `<img class="v2-dock-planet is-user" src="${art('rose')}" alt="" decoding="async">`, first(playerName())], ['us', icon('bond'), 'Dynamics'], ['story', icon('story'), 'Story'], ...(musicShown() ? [['music', icon('music'), 'Music']] : [])];
    const close = settings().dockClose !== false;
    return `<nav class="v2-dock" aria-label="Places" style="--n:${places.length + (close ? 1 : 0)}">${places.map(([key, ic, label]) =>
        `<button type="button" data-dock="${key}" aria-pressed="${here === key}"><span class="v2-dock-ic" aria-hidden="true">${ic}</span><span class="v2-dock-label">${label}</span></button>`).join('')}${close ? `<button type="button" data-action="close" aria-label="Close Moodweaver"><span class="v2-dock-ic" aria-hidden="true">${icon('close')}</span><span class="v2-dock-label">Close</span></button>` : ''}</nav>`;
}
// The tab one swipe away: dir 1 is the next, -1 the one before. Stays put at either end.
export function tabStep(dir) {
    const order = tabsFor(ui.who).map(([k]) => k).filter(k => dockOf(k) === dockOf(ui.tab)), i = order.indexOf(ui.tab);
    return order[Math.max(0, Math.min(order.length - 1, (i < 0 ? 0 : i) + dir))];
}
