// The Moods, Traits, Body, Turn-ons and Story tabs: the catalogue list, the scene reader card
// and the per-section tools.
import { memoriesOf, voiceIsMemory } from '../engine/memories.js';
import { ORIENTS, cleanOrient, isCloseted } from '../engine/orientation.js';
import { getCast, getKnowledge, getState, getUserState, playerName, profiles, selectedCast, subjectName, turnKnowledgeRows } from '../app/chat.js';
import { FEELINGS_COUNT, lastAct, lastRestraint, lastSnap, listedFeelings, movePace, scenePace } from '../app/note.js';
import { readerProfile, readerRequest, readerSubject, roughTokens, sceneStart } from '../app/reader.js';
import { boardMeta, boardSend, bondData, bondList, chatSigns, genderOfName, knowledgeNow, opinionsNow, pronounsFor, secretsNow } from '../app/replies.js';
import { effectiveChat } from '../engine/ledger.js';
import { LEAD_SPAN, authorTurn } from '../engine/prompt.js';
import { settings } from '../app/settings.js';
import { cardReadBlock } from '../app/card-read.js';
import { KEY, ctx, run, ui } from '../app/state.js';
import { cleanBoardMeta, latestBoard } from '../engine/board.js';
import { computeBond } from '../engine/bond.js';
import { BOND_SPEED, DIALS, DIALS5, DIFF_KEYS, DIFFICULTY, PACE_KEYS, dialEffectText, diffNow, stepOf } from '../engine/dials.js';
import { BY_ID, CATEGORIES, MERGED_SEARCH_NAMES, MOODS, RECIPES, STORY_RECIPES, isAuthor, sectionOf } from '../data/catalogue.js';
import { KNOWLEDGE_MODES, activeMoods, cleanProse, cleanScope, knowledgeEntry } from '../engine/state.js';
import { isV5 } from '../app/v5/engine.js';
import { FACES_MAX, FACE_HOLDS, holdStep } from '../engine/v5/faces.js';
import { NEED_LIST } from '../engine/board.js';
import { person5 } from '../app/v5/view.js';
import { worldFor } from '../app/v5/world.js';
import { CLASSES, SCHOOLING, ageNow, cleanProfile5, dayOfDate } from '../engine/v5/profile.js';
import { escapeHtml as esc, shortName } from '../engine/util.js';
import { secretList } from '../engine/secrets.js';
import { HOLDS, SIZES as AFFAIR_SIZES, STAGES, STAKES, TALKS } from '../engine/affair.js';
import { affairInfo, hiddenRead, linesCrossed } from '../app/note.js';
import { VOICE_MAX, cleanVoice } from '../engine/voice.js';
import MOOD_GROUPS from '../data/catalogue/mood.js';
import { typePairsAll } from '../engine/typepairs.js';
import { level } from '../engine/strength.js';
import { MOOD_PACE } from '../engine/moodpace.js';
import { courseNote, fmtTokens, row, tagLabel, turnRow } from './rows.js';
import { reactiveBlock } from './wants-tab.js';
import { personalityView } from './personality-tab.js';
import { activePersonalities } from '../engine/personality.js';
import { FAMILY_MAX, FAVS, TURN_BY_ID, TURN_CATEGORIES, cleanAge, compareProfiles, familyMembers, isAdult, RELIGIONS, turnGroupKey, wideFav } from '../engine/turns.js';
import { periodEra } from '../engine/period.js';
import { faceSwitch, maskOn, maskView } from './mask.js';

function knowledgePanel(state, ch) {
    const active = activeMoods(state).filter(m => m.kind !== 'story');
    const knowledge = getKnowledge(ch);
    return `<details class="mw-knowledge mw-advanced"><summary>What ${esc(ch.name)} knows <small>${active.length} active tags</small></summary>
        <p class="mw-fine">Scene: only what they can see. Private: they need clues from you. Suspected: a guess they can act on. Known: they know.</p>
        <input type="search" id="mw-knowledge-search" data-filter-list="knowledge" placeholder="Find an active trait or mood\u2026" aria-label="Search persona knowledge">
        ${active.length ? active.map(m => {
            const entry = knowledgeEntry(knowledge[m.id]);
            return `<div class="mw-knowledge-row" data-knowledge-row="${m.id}" data-filter-item="knowledge" data-search="${esc(tagLabel(m) + ' ' + m.cue + ' ' + (MERGED_SEARCH_NAMES[m.id] ?? []).join(' '))}"><label for="mw-knowledge-${m.id}">${esc(tagLabel(m))} <small>${level(state.moods[m.id])} \u00b7 ${state.moods[m.id]}%</small></label>
                <select id="mw-knowledge-${m.id}" data-knowledge="${m.id}" aria-label="What ${esc(ch.name)} knows: ${esc(m.label)}">${KNOWLEDGE_MODES.map((mode, i) => `<option value="${mode}" ${entry.mode === mode ? 'selected' : ''}>${['Scene only', 'Private', 'Suspected', 'Known'][i]}</option>`).join('')}</select>
                ${['known', 'suspected'].includes(entry.mode) ? `<input type="text" maxlength="120" data-knowledge-source="${m.id}" aria-label="Source for ${esc(m.label)}" placeholder="Source (optional)" value="${esc(entry.source)}">` : ''}</div>`;
        }).join('') : '<p class="mw-fine">Nothing on yet.</p>'}
        <p class="mw-fine" data-filter-empty="knowledge" hidden>No matching active traits or moods.</p>
        </details>`;
}
const SECTION_LABEL = { mood: 'feelings', trait: 'traits', psyche: 'mind settings', intimacy: 'intimacy', turn: 'turn-ons', state: 'facts', story: 'story settings' };
// Which catalogue list the open tab shows. Tabs that aren't a list (Needs, Bonds, Items...) fall back to moodlets.
// The catalogue section the open tab shows. Your You tab holds your facts.
export const tabKind = () => ui.who === 'story' ? 'story' : ui.who === 'user' && ui.tab === 'needs' ? 'state' : ['trait', 'psyche', 'intimacy', 'turn', 'state'].includes(ui.tab) ? ui.tab : 'mood';
// While the board is in play, the Body list is redundant: needs and physical state come from the board.
// Body options you'd already switched on still show and still send.
const boardCoversBody = () => boardSend() || Boolean(latestBoard(ctx().chat));
// Each person only shows their own list until you go looking for more.
function catalogueBlock(state, kind, ch, whose) { // kind is the tab's section: mood, trait, intimacy, turn, state or story
    const listed = new Set([...(state.loadout ?? []), ...MOODS.filter(m => state.moods[m.id] > 0).map(m => m.id),
        ...Object.keys(state.prefs ?? {}).filter(id => state.prefs[id]).map(id => `turn:${id}`)]);
    const show = id => ui.browsing || listed.has(id);
    const hideBody = kind === 'state' && boardCoversBody();
    // Story groups hidden in Settings \u203a Panel (old or modern authors, smut style\u2026) don't show here at all.
    const hiddenGroups = new Set(kind === 'story' ? settings().hiddenGroups ?? [] : []);
    // A folded group's rows are only drawn when it's opened (see fillLazy), which keeps a tap quick now that the
    // lists are long (2.0.38: always, not only while browsing everything).
    const body = (key, count, rows) => {
        if (!ui.search && !ui.openGroups?.[`details[data-category="${key}"]`]) { ui.lazyBodies.set(key, rows); return `<div class="mw-category-body" data-lazy="${key}" data-count="${count}"></div>`; }
        return `<div class="mw-category-body">${rows()}</div>`;
    };
    // Facts come in two halves: what's going on with their body right now, and who they are.
    let half = '';
    const halfHead = id => { if (kind !== 'state') return ''; const now = NOW_CATEGORIES.has(id) ? 'now' : 'who'; if (now === half) return ''; half = now; return `<h5 class="mw-fact-head">${now === 'now' ? 'Right now <small>wears off or changes as the story goes</small>' : 'Who they are <small>stays put</small>'}</h5>`; };
    const cats = kind === 'turn' ? '' : CATEGORIES.filter(([id, , , , , k = 'mood']) => sectionOf({ category: id, kind: k }) === kind).map(([id, name, icon, color]) => {
        if (kind === 'story' && hiddenGroups.has(id)) return '';
        const list = MOODS.filter(m => m.category === id && show(m.id) && !m.size && m.id !== 'pattern_breaker' && !(hideBody && id === 'body' && !state.moods[m.id])), n = list.filter(m => state.moods[m.id]).length;
        if (!list.length) return '';
        return `${kind === 'story' && id === 'craft' && !ui.search ? breakerSection(state) : ''}${halfHead(id)}<details data-category="${id}" data-kind="${kind}" style="--mw-accent:${color}"><summary><span class="mw-category-icon">${icon}</span><span>${name}</span><small>${n ? `${n} on` : list.length}</small></summary>${body(id, list.length, () => list.map(m => row(m, state)).join(''))}</details>`;
    }).join('');
    const turns = kind !== 'turn' ? '' : TURN_CATEGORIES.map(([group, icon, color, rows]) => {
        const list = rows.filter(([id]) => show(`turn:${id}`) && TURN_BY_ID[id]), key = turnGroupKey(group);
        if (!list.length) return '';
        const n = list.filter(([id]) => state.prefs?.[id]).length;
        // Long lists get a small heading per sub-group (Face, Build\u2026); a short personal list doesn't need them.
        const rowsHtml = () => list.length <= 8 ? list.map(([id]) => turnRow(TURN_BY_ID[id], state)).join('')
            : Object.entries(Object.groupBy(list, r => r[5])).map(([sub, subRows]) => `<div class="mw-turn-sub"><h5 class="mw-subhead">${esc(sub)}</h5>${subRows.map(([id]) => turnRow(TURN_BY_ID[id], state)).join('')}</div>`).join('');
        return `<details data-category="${key}" data-kind="turn" class="mw-turn-group" style="--mw-accent:${color}"><summary><span class="mw-category-icon">${icon}</span><span>${group}</span><small>${n ? `${n} set` : list.length}</small></summary>${body(key, list.length, rowsHtml)}</details>`;
    }).join('');
    const label = SECTION_LABEL[kind];
    return `<div class="mw-tools"><input id="mw-catalogue-search" class="mw-search" type="search" placeholder="${ui.browsing ? 'Search all\u2026' : 'Search\u2026'}" aria-label="Search ${label}" value="${esc(ui.search)}">${ui.browsing ? `<button data-action="browse-done" class="mw-primary">\u2713 Done</button>`
            : `<button data-action="browse" class="mw-primary" aria-label="Add ${label}">\uff0b Add</button>${kind === 'mood' || kind === 'story' ? `<select data-field="recipe" aria-label="Add a starter blend"><option value="">Starter blend\u2026</option>${Object.keys(kind === 'story' ? STORY_RECIPES : RECIPES).map(r => `<option>${esc(r)}</option>`).join('')}</select>` : ''}`}</div>
    ${ui.browsing ? `<p class="mw-explainer">Tap a moon to add one to ${esc(whose)}\u2019s list.</p>` : ''}
    <datalist id="mw-cast-names">${[ch.name, playerName(), ...getCast(ch).map(p => p.name)].map(name => `<option value="${esc(name)}"></option>`).join('')}</datalist>
    <datalist id="mw-hate-names">${getCast(ch).filter(p => ui.who !== 'cast' || p.id !== selectedCast()?.id).map(p => `<option value="${esc(p.name)}"></option>`).join('')}</datalist>
    <div class="mw-categories ${kind === 'turn' ? 'mw-turn-categories' : ''}">${cats}${turns}</div>${hiddenGroups.size ? `<p class="mw-fine mw-hidden-groups">${hiddenGroups.size} group${hiddenGroups.size > 1 ? 's' : ''} hidden. <button type="button" class="mw-link" data-action="settings-panel">\u2699 Settings \u203a Panel</button></p>` : ''}<p class="mw-no-results" hidden>Nothing matches.</p>`;
}
// ---- Scene reader card (Moodlets tab) ----
export const SCOPES = [['mood', '\u2726', 'Feelings'], ['body', '\u271a', 'Body'], ['trait', '\u2742', 'Traits'], ['wants', '\u2606', 'Wants']];
function readerBlock(state) {
    if (ui.who === 'story') return '';
    const allProfiles = profiles(), profile = readerProfile(), scope = cleanScope(state.readScope), subject = readerSubject();
    const anyScope = SCOPES.some(([k]) => scope[k]);
    const est = subject && anyScope ? roughTokens(readerRequest(subject, scope).messages) : 0;
    const start = sceneStart(), chatLen = ctx().chat?.length ?? 0;
    return `<details class="mw-reader" data-reader ${profile ? 'open' : ''}>
        <summary class="mw-reader-head"><span class="mw-reader-icon">\u2727</span><div><b>Scene reader</b><small>${profile ? `Reads the latest messages and sets ${esc(subjectName())}\u2019s sliders. Pinned \u25c6 ones stay.` : 'Optional. Costs an extra request; the hidden line already does this each reply.'}</small></div></summary>
        <div class="mw-scope" role="group" aria-label="What to read">${SCOPES.map(([k, icon, label]) => `<button type="button" class="mw-scope-chip" data-scope="${k}" aria-pressed="${scope[k]}">${scope[k] ? '\u2713' : icon} ${label}</button>`).join('')}</div>${anyScope ? '' : '<p class="mw-fine mw-scope-none">Nothing ticked, so there\u2019s nothing to read. Tap Moodlets to read feelings.</p>'}
        <div class="mw-reader-go"><button class="mw-primary mw-read" data-action="analyse" ${run.pending || !profile || !state.enabled || !anyScope ? 'disabled' : ''}>${run.pending ? 'Reading\u2026' : '\u2727 Read the scene'}</button>${run.pending ? '<button data-action="cancel">Stop</button>' : `<button data-action="undo" ${!state.history?.length ? 'disabled' : ''} title="Undo the last read">\u21b6 Undo</button>`}</div>
        <p class="mw-reader-meta">Last ${settings().sceneMessages} messages${start ? ' since your scene marker' : ''} \u00b7 about ${fmtTokens(est)} tokens a read${scope.trait ? ' \u00b7 traits roughly double it' : ''}</p>
        ${!profile ? '<p class="mw-fine mw-warn">Pick a connection below. A small, cheap model is fine.</p>' : ''}
        <details class="mw-tuning" data-reader-tuning><summary>Reader settings</summary>
            <label>Connection<select data-reader="profile"><option value="">Choose a connection profile\u2026</option>${profile && !allProfiles.some(p => p.id === profile) ? `<option selected value="${esc(profile)}">Unavailable profile, choose another</option>` : ''}${allProfiles.map(p => `<option value="${esc(p.id)}" ${p.id === profile ? 'selected' : ''}>${esc(p.name)} \u00b7 ${esc(p.model)}</option>`).join('')}</select></label>
            <div class="mw-seg-label">Recent messages it reads</div>
            <div class="mw-seg" role="group" aria-label="Recent messages">${[4, 6, 10, 16].map(n => `<button type="button" data-reader-msgs="${n}" aria-pressed="${settings().sceneMessages === n}">${n}</button>`).join('')}</div>
            <label class="mw-set-num">Most chat text it reads (characters) <input type="number" data-setting="sceneChars" min="2000" max="40000" step="1000" value="${settings().sceneChars}"></label>
            <label class="mw-set-num">Longest answer it may give (tokens) <input type="number" data-setting="outputTokens" min="300" max="16000" step="100" value="${settings().outputTokens}"></label>
            <p class="mw-fine">Raise the answer length if a thinking model runs out before it answers.</p>
            <div class="mw-scene-mark">${start && start < chatLen ? `<span>\u27f2 Scene starts at message ${start + 1} of ${chatLen}</span><button type="button" data-action="scene-clear">Remove</button>`
                : `<button type="button" data-action="scene-mark">\u27f2 New scene starts at the latest message</button>`}</div>
            <p class="mw-fine">Nothing before the mark gets read.</p>
            <label>Follow the read <output data-follow-out>${state.follow}%</output><input type="range" min="10" max="100" data-field="follow" value="${state.follow}" style="--mw-fill:${(state.follow - 10) / .9}%" aria-label="Follow the read"></label>
            <p class="mw-fine">100 copies the reader exactly; lower keeps some of yours.</p>
            <label class="mw-inline">Fade feelings the scene stops showing by <input aria-label="Fade rate" type="number" min="0" max="20" data-field="decay" value="${state.decay}"> a read</label>
            ${ui.who === 'char' ? `<label class="mw-toggle"><input type="checkbox" data-auto-read ${state.mode === 'dynamic' ? 'checked' : ''}> Read automatically before each reply</label>
            ${state.mode === 'dynamic' ? `<label class="mw-inline">Every <input aria-label="Read interval" type="number" min="1" max="10" data-field="interval" value="${state.interval}"> of your messages</label>` : ''}` : ''}
            <p class="mw-fine">Sends recent chat text${ui.who === 'char' ? ' and a short card excerpt' : ''} to that connection. One extra request per read.</p>
        </details>
    </details>`;
}
// What "Clear all" touches: this tab's sliders, pins and because-notes. Nothing else.
export function clearSection(s, kind) {
    if (kind === 'turn') { s.prefs = {}; return; }
    const causes = { ...s.causes };
    for (const m of MOODS) if (sectionOf(m) === kind) { s.moods[m.id] = 0; s.pins[m.id] = false; delete causes[m.id]; }
    s.causes = causes;
    if (kind === 'mood') s.reason = '';
}
const sectionCount = (s, kind) => kind === 'turn' ? Object.values(s.prefs ?? {}).filter(Boolean).length
    : MOODS.filter(m => s.moods[m.id] > 0 && sectionOf(m) === kind).length;
function typesBlock(state, ch) {
    const types = activePersonalities(state);
    return `<details class="mw-types" data-types><summary><span class="mw-category-icon">\u25c8</span><span>Personality type</span><small>${types.length ? types.map(p => p.system === 'enneagram' ? `${p.type}${p.wing ? `w${p.wing}` : ''}` : p.type).join(' \u00b7 ') : 'none'}</small></summary>
        ${personalityView({ state, isPlayer: ui.who === 'user', focus: ch.name, knowledge: getKnowledge(ch) })}${typePairsBlock(ch)}</details>`;
}
// 2.4.0: how their two types get on, always visible here once both have a type (the line itself goes to the story
// about one reply in three, or when the scene touches it).
function typePairsBlock(ch) {
    const mine = getState(ch), yours = getUserState(); if (!mine?.enabled || !yours?.enabled) return '';
    const n = shortName(ch.name), u = shortName(playerName()), pairs = typePairsAll(mine, yours, { n, u });
    if (!pairs.length) return `<p class="mw-fine">Once ${esc(n)} and ${esc(u)} both have a Myers-Briggs or Enneagram type, how the two types get on shows here.</p>`;
    const on = settings().typeFit !== false;
    return `<div class="mw-type-pairs"><span class="mw-profile-sub">${esc(n)} and ${esc(u)} together <small>${on ? 'sent about one reply in three, or when the scene touches it' : 'off in Settings \u203a Type combos'}</small></span>
        ${pairs.map(p => `<p><b>${esc(p.tag)}</b> ${esc(p.text.charAt(0).toUpperCase() + p.text.slice(1))}.</p>`).join('')}</div>`;
}
// Turn-ons and turn-offs that are in play because of who the other one is (engine/turns.js), shown
// under the chips: \u2661 the other shows a turn-on, \u2715 a turn-off, \u2713 the opposite of a turn-off.
function signsBlock(ch) {
    if (!['char', 'user'].includes(ui.who)) return '';
    const signs = chatSigns(ch), map = signs[ui.who], other = ui.who === 'char' ? playerName() : ch.name;
    // 2.4.0: an older/younger turn-on can't light until both ages are known, so say which one is missing.
    const prefs = (ui.who === 'char' ? getState(ch) : getUserState())?.prefs ?? {};
    const ageTurn = Object.keys(prefs).some(id => prefs[id] > 0 && /^(older|younger)_/.test(id));
    const missing = ageTurn ? [['char', ch.name], ['user', playerName()]].filter(([k]) => !signs.ages?.[k]).map(([, nm]) => shortName(nm)) : [];
    // 2.4.1: "younger women" needs the other one read as a woman; say so when Gender reads them otherwise.
    const g = pronounsFor(ch, bondData(ch)), otherG = ui.who === 'char' ? g.u : g.n, otherName = shortName(other);
    const wrongG = Object.keys(prefs).filter(id => prefs[id] > 0 && /_(men|women)$/.test(id) && TURN_BY_ID[id] && (id.endsWith('_women') ? otherG !== 'she' : otherG !== 'he'));
    const gNote = wrongG.length ? `<small class="mw-hint">${esc(wrongG.map(id => TURN_BY_ID[id].label).slice(0, 2).join(' and '))} can\u2019t light: ${esc(otherName)} reads as ${esc(GENDER_WORD[otherG] ?? otherG)}. Set Gender on ${esc(otherName)}\u2019s profile if that\u2019s wrong.</small>` : '';
    const ageNote = gNote + (missing.length ? `<small class="mw-hint">Older/younger turn-ons light once ${esc(missing.join(' and '))} ${missing.length > 1 ? 'have' : 'has'} an age (the Age box on the profile, or an age written in the card).</small>` : '');
    if (!map.size) return ageNote ? `<div class="mw-sparks mw-signs">${ageNote}</div>` : '';
    // Each chip says why, since a phone has no hover: "\u2661 Brattiness bratty", "\u2713 Prudishness opposite: slutty".
    const chip = ([id, x]) => `<span class="mw-spark mw-sign ${x.is.length && x.v < 0 ? 'is-off' : ''}">${x.is.length ? x.v > 0 ? '\u2661' : '\u2715' : '\u2713'} ${esc(TURN_BY_ID[id].label)} <b>${esc(x.is.length ? x.is.join(', ') : `opposite: ${x.not.join(', ')}`)}</b></span>`;
    return `<div class="mw-sparks mw-signs"><small>In play from ${esc(shortName(other))}</small>${[...map].map(chip).join('')}${ageNote}</div>`;
}
// ---- Facts: the profile, what's going on with their body right now, who they are, what they carry ----
const NOW_CATEGORIES = new Set(['body', 'bedroom', 'substances']);
// The profile card: a few facts the extension checks for itself (turn-ons like older men or tall people,
// comparisons in the note), and the up to three core traits that are always sent.
export function profileCard(state, ch) {
    const vs = ui.who === 'user' ? [getState(ch), shortName(ch.name)] : [getUserState(), shortName(playerName())];
    const gap = vs[0]?.enabled ? compareProfiles(state, vs[0]) : '';
    const core = (state.core ?? []).map(id => BY_ID[id]).filter(m => m && state.moods[m.id] > 0);
    const beliefs = (state.beliefs ?? []).map(id => BY_ID[id]).filter(m => m && state.moods[m.id] > 0);
    // 5.1.42: who they are at a glance (core traits, beliefs, the age gap) first; reading the card and the long forms after.
    return `<section class="mw-profile" data-anchor="profile"><div class="mw-profile-head"><h4>Profile</h4><small>age and height always go; the rest when it fits</small></div>
        <div class="mw-profile-core"><span>Core</span>${core.length ? core.map(m => `<button type="button" class="mw-core-chip" data-tab="trait" style="--mw-accent:${m.color}">\u2605 ${esc(m.label)}</button>`).join('') : '<button type="button" class="mw-core-chip is-empty" data-tab="trait">\u2605 Star up to three traits</button>'}</div>
        <div class="mw-profile-core"><span>Beliefs</span>${beliefs.length ? beliefs.map(m => `<button type="button" class="mw-core-chip" data-tab="trait" style="--mw-accent:${m.color}">\u2726 ${esc(m.label)}</button>`).join('') : '<button type="button" class="mw-core-chip is-empty" data-tab="trait">\u2726 Star up to three in Morals &amp; views or Alignment</button>'}</div>
        ${gap ? `<p class="mw-profile-vs">${esc(shortName(subjectName()))} is ${esc(gap)} than ${esc(vs[1])}.</p>` : ''}
        ${ui.who === 'cast' ? '' : cardReadBlock(ui.who === 'user' ? 'user' : 'char')}
        <div class="mw-profile-grid">
            <label class="mw-pf"><span>Age</span><input type="number" data-profile="age" min="1" max="999" inputmode="numeric" enterkeyhint="done" placeholder="\u2014" value="${cleanAge(state.age)}"></label>
            <label class="mw-toggle mw-pf-wide mw-pf-adult"><input type="checkbox" data-profile="adult" ${isAdult(state) ? 'checked' : ''} ${cleanAge(state.age) && cleanAge(state.age) < 18 ? 'disabled' : ''}><span><b>Adult</b> <small>the profile says so plainly, every reply</small></span></label>
            <label class="mw-pf"><span>Height</span><input type="text" data-profile="height" maxlength="14" enterkeyhint="done" placeholder="6'1 or 185 cm" value="${esc(state.height ?? '')}"></label>
            <label class="mw-pf mw-pf-wide"><span>Eyes <small>sent when eyes are in focus</small></span><input type="text" data-profile="eyes" maxlength="30" enterkeyhint="done" placeholder="grey-blue, dark brown" value="${esc(state.eyes ?? '')}"></label>
            <label class="mw-pf mw-pf-wide"><span>Religion <small>sent with their profile</small></span><select data-profile="religion" aria-label="Religion"><option value="">Not set</option>${RELIGIONS.map(r => `<option ${state.religion === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
            <label class="mw-pf mw-pf-wide"><span>Interests <small>things they like and know a bit about</small></span><input type="text" data-profile="interests" maxlength="120" enterkeyhint="done" placeholder="computers, old films, true crime" value="${esc(state.interests ?? '')}"></label>
            <label class="mw-pf mw-pf-wide"><span>Hobbies <small>what they actually spend time doing</small></span><input type="text" data-profile="hobbies" maxlength="120" enterkeyhint="done" placeholder="restores old radios, plays chess on Sundays" value="${esc(state.hobbies ?? '')}"></label>
        </div>
        ${isV5(ch) && ui.who !== 'cast' ? profile5Block(state, ch, vs[1]) : ''}
        ${genderRow(ch)}
        ${orientRow(state)}
        ${sizeRow(state, ch)}
        <div class="mw-profile-favs"><span class="mw-profile-sub">Likes and dislikes <small>sent when the scene comes near them</small></span>
            <div class="mw-profile-grid">${FAVS.map(([k, label, hint]) => `<label class="mw-pf${wideFav(k) || k === 'style' ? ' mw-pf-wide' : ''}"><span>${esc(label.replace('Favourite ', ''))}</span><input type="text" data-fav="${k}" maxlength="${wideFav(k) ? 160 : 60}" enterkeyhint="done" placeholder="${esc(hint)}" value="${esc(state.favs?.[k] ?? '')}"></label>`).join('')}</div></div>
        <div class="mw-profile-voice"><span class="mw-profile-sub">Their words <small>sent every reply</small></span>
            <label class="mw-pf mw-pf-wide"><span>Pet names for ${esc(vs[1])}</span><textarea data-words="petNames" rows="2" maxlength="400" placeholder="doll, little lamb, sweetheart">${esc(state.petNames ?? '')}</textarea></label>
            <label class="mw-pf mw-pf-wide"><span>Catchphrases <small>one per line</small></span><textarea data-words="sayings" rows="3" maxlength="400" placeholder="Now, now.&#10;You'll do as you're told, won't you?">${esc(state.sayings ?? '')}</textarea></label>
            ${ui.who === 'char' ? `<label class="mw-pf mw-pf-wide"><span>How ${esc(shortName(subjectName()))} talks <small>sent near the end, so it holds in long chats</small></span><textarea data-words="speech" rows="4" maxlength="1200" placeholder="Short sentences, never raises their voice, art-school words, dry jokes, goes quiet when angry...">${esc(state.speech ?? '')}</textarea></label>
            ${voiceBlock(state)}
            <button type="button" class="mw-pf mw-pf-wide mw-past-go" data-past-go><span>Memories <small>${memoriesOf(state).length ? `${memoriesOf(state).length} on their own page` : 'things from their past that can come up, never forced: on their own page'} \u203a</small></span></button>` : ''}</div>
        ${familyBlock(state)}
        ${secretBlock(state, ch, vs[1])}
        ${affairBlock(state, ch)}
        ${isV5(ch) && ui.who !== 'cast' && maskOn() ? faces5Block(state, ch) : ''}
        ${['char', 'user'].includes(ui.who) && settings().crimes !== false ? '<button type="button" class="mw-fam-add" data-tab="crime">\u2696 Crimes, heat and evidence are on the Crime page</button>' : ''}
        ${ui.who === 'char' ? opinionRow(ch) : ''}
    </section>`;
}
// Moodweaver 5 profile (her picks, Dec 7): background, what people call them, looks, health, principles, rhythm,
// birthday and hobby-as-coping. Things that happen to them (a birthday passing) update it on their own, with undo.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// 5: Faces for someone in particular, under the everyone face (the act above). Each: who it's for, what it shows, what
// it keeps out of sight, why, and how well it holds. Faces the story has seen them put on can be added in one tap.
// 5: which needs are tracked for each of them (Body). Tap one to switch it off or on.
function needsTune(ch) {
    const row = (who, name, st) => { const off = new Set(st?.profile5?.needsOff ?? []);
        return `<div class="mw-fine">${esc(name)}</div><div class="mw-card-chips">${NEED_LIST.map(([id, label]) => `<button type="button" class="mw-card-chip ${off.has(id) ? '' : 'is-on'}" data-need-off="${who}:${id}" aria-pressed="${!off.has(id)}">${esc(label)}</button>`).join('')}</div>`; };
    return `<div class="mw-dial-one"><div class="mw-dial-head"><b>Needs</b><small>Tap to switch one off</small></div>${row('char', shortName(ch?.name ?? ''), getState(ch))}${row('user', 'Yours', getUserState())}</div>`;
}
export function faces5Block(state, ch) {
    const p = cleanProfile5(state.profile5), other = shortName(ui.who === 'user' ? ch?.name ?? '' : playerName());
    const known = [other, 'Strangers', 'Family', 'Work', 'The police', ...getCast(ch).map(c => shortName(c.name))].filter((x, i, a) => x && a.indexOf(x) === i);
    const row = (f, i) => { const typed = f.to && !known.includes(f.to);
        return `<div class="mw-secret mw-face5"><div class="mw-secret-top">
            <select data-f5-to="${i}" aria-label="Who this face is for">${known.map(k => `<option ${k === f.to ? 'selected' : ''}>${esc(k)}</option>`).join('')}<option value="_type" ${typed || ui.f5Type === i ? 'selected' : ''}>Someone else\u2026</option></select>
            <button type="button" class="mw-fam-del" data-f5-del="${i}" aria-label="Remove this face">\u2715</button></div>
            ${typed || ui.f5Type === i ? `<input type="text" data-f5="${i}.to" maxlength="40" enterkeyhint="done" placeholder="her mother, his patients" value="${esc(typed ? f.to : '')}">` : ''}
            <input type="text" data-f5="${i}.shows" maxlength="140" enterkeyhint="done" placeholder="Shows: a devoted husband, a patient doctor" value="${esc(f.shows)}">
            <input type="text" data-f5="${i}.hides" maxlength="140" enterkeyhint="done" placeholder="Hides (optional): the killings, the affair" value="${esc(f.hides)}">
            <input type="text" data-f5="${i}.why" maxlength="100" enterkeyhint="done" placeholder="Why (optional): to keep her, to stay free" value="${esc(f.why)}">
            <div class="mw-dial-row" role="radiogroup" aria-label="How well it holds" style="--mw-steps:3">${FACE_HOLDS.map(([v, label], k) => `<button type="button" role="radio" data-f5-hold="${i}:${v}" aria-checked="${k === holdStep(f.hold)}" class="${k === holdStep(f.hold) ? 'is-on' : ''}">${label}</button>`).join('')}</div></div>`; };
    const seen = (person5(worldFor(ch), ui.who === 'user' ? 'user' : 'char')?.faces ?? []).filter(x => x.to && x.shows && !p.faces.some(f => f.to.toLowerCase() === String(x.to).toLowerCase()))
        .filter((x, i, a) => a.findIndex(y => String(y.to).toLowerCase() === String(x.to).toLowerCase()) === i).slice(-4);
    // 5.1.7: on Profile (it was under Traits > Shows); the act, the face for everyone, stays on Shows, one tap away.
    return `<section class="mw-faces5" data-anchor="faces5"><div class="mw-section-label">Faces<span>${p.faces.length} of ${FACES_MAX}</span></div>
        <button type="button" class="mw-fam-add" data-face-go="shows">Face is on Traits \u203a Shows</button>
        ${p.faces.map(row).join('')}
        ${p.faces.length < FACES_MAX ? `<button type="button" class="mw-chip-add" data-action="f5-add">\uff0b Add a face</button>` : ''}
        ${seen.length ? `<p class="mw-fine">Seen in the story:</p><div class="mw-card-chips">${seen.map(x => `<button type="button" class="mw-card-chip" data-f5-seen="${esc(String(x.to))}|${esc(String(x.shows))}">\uff0b ${esc(String(x.to))}: ${esc(String(x.shows))}</button>`).join('')}</div>` : ''}</section>`;
}
export function profile5Block(state, ch, other) {
    const p = cleanProfile5(state.profile5), name = esc(shortName(ui.who === 'user' ? playerName() : subjectName()));
    const opt = (list, v) => `<option value="">Not set</option>${list.map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}`;
    const known = ['The narration', 'Strangers', other, ...getCast(ch).map(c => shortName(c.name))].filter((x, i, a) => x && a.indexOf(x) === i);
    const callRow = (c, i) => { const typed = c.who && !known.includes(c.who);
        return `<div class="mw-secret mw-p5-call"><div class="mw-secret-top">
            <select data-p5-call-who="${i}" aria-label="Who calls them this"><option value="">Who\u2026</option>${known.map(k => `<option ${k === c.who ? 'selected' : ''}>${esc(k)}</option>`).join('')}<option value="_type" ${typed ? 'selected' : ''}>Someone else\u2026</option></select>
            ${i === 'new' ? '' : `<button type="button" class="mw-fam-del" data-p5-call-del="${i}" aria-label="Remove this name">\u2715</button>`}</div>
            ${typed || ui.p5Type === i ? `<input type="text" data-p5-call-whotext="${i}" maxlength="40" enterkeyhint="done" placeholder="her mother, the boys at work" value="${esc(typed ? c.who : '')}">` : ''}
            <input type="text" data-p5-call-name="${i}" maxlength="40" enterkeyhint="done" placeholder="the name they use" value="${esc(c.name ?? '')}"></div>`; };
    const today = dayOfDate(latestBoard(ctx().chat)?.board?.date), aged = ageNow(state, today);
    const [bm, bd] = p.birthday ? p.birthday.split('-').map(Number) : [0, 0];
    return `<div class="mw-profile-p5">
        ${aged.up ? `<p class="mw-p5-aged">\u2605 ${name} turned ${aged.age} when the story passed their birthday. <button type="button" class="mw-chip-btn" data-p5-age="keep">Keep</button> <button type="button" class="mw-chip-btn" data-p5-age="undo">Undo</button></p>` : ''}
        <div class="mw-profile-grid">
            <label class="mw-pf"><span>Birthday month</span><select data-p5-bmonth aria-label="Birthday month"><option value="">Not set</option>${MONTHS.map((m, i) => `<option value="${i + 1}" ${bm === i + 1 ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
            <label class="mw-pf"><span>Day</span><input type="number" data-p5-bday min="1" max="31" inputmode="numeric" enterkeyhint="done" placeholder="\u2014" value="${bd || ''}"></label>
        </div>
        <p class="mw-fine">With a birthday set, the age goes up by itself when the story's date passes it.</p>
        <span class="mw-profile-sub">Background <small>always sent, briefly</small></span>
        <div class="mw-profile-grid">
            <label class="mw-pf"><span>Class</span><select data-p5="background.cls" aria-label="Class">${opt(CLASSES, p.background.cls)}</select></label>
            <label class="mw-pf"><span>Schooling</span><select data-p5="background.school" aria-label="Schooling">${opt(SCHOOLING, p.background.school)}</select></label>
            <label class="mw-pf mw-pf-wide"><span>Grew up</span><input type="text" data-p5="background.grewUp" maxlength="80" enterkeyhint="done" placeholder="a mill town in Ohio, army bases, a farm" value="${esc(p.background.grewUp)}"></label>
            <label class="mw-pf mw-pf-wide"><span>Accent or first language</span><input type="text" data-p5="background.accent" maxlength="60" enterkeyhint="done" placeholder="a soft Boston accent, Italian at home" value="${esc(p.background.accent)}"></label>
        </div>
        <span class="mw-profile-sub">What people call ${name} <small>the narration's name is what the story calls them</small></span>
        ${p.calls.map(callRow).join('')}${p.calls.length < 8 ? callRow(ui.p5Draft ?? { who: '', name: '' }, 'new') : ''}
        <span class="mw-profile-sub">Looks <small>sent when looks come up, and now and then</small></span>
        <div class="mw-profile-grid">
            <label class="mw-pf"><span>Hair</span><input type="text" data-p5="looks.hair" maxlength="60" enterkeyhint="done" placeholder="slicked-back black" value="${esc(p.looks.hair)}"></label>
            <label class="mw-pf"><span>Build</span><input type="text" data-p5="looks.build" maxlength="60" enterkeyhint="done" placeholder="broad, heavy hands" value="${esc(p.looks.build)}"></label>
            <label class="mw-pf mw-pf-wide"><span>Marks</span><input type="text" data-p5="looks.marks" maxlength="120" enterkeyhint="done" placeholder="scar through the left eyebrow, a navy tattoo" value="${esc(p.looks.marks)}"></label>
        </div>
        <label class="mw-pf mw-pf-wide"><span>Health notes <small>always sent; one per line</small></span><textarea data-p5="health" rows="2" maxlength="400" placeholder="bad knee from the war&#10;migraines">${esc(p.health)}</textarea></label>
        <label class="mw-pf mw-pf-wide"><span>Principles <small>${ui.who === 'user' ? 'sent when they come up' : 'held, not rigid: they can bend, at a cost'}; one per line</small></span><textarea data-p5="principles" rows="2" maxlength="400" placeholder="never hits a woman&#10;pays his debts">${esc(p.principles)}</textarea></label>
        <details class="mw-p5-more"><summary>Daily rhythm</summary><label class="mw-pf mw-pf-wide"><span>Rhythm <small>sent when mornings, nights or meals come up</small></span><input type="text" data-p5="rhythm" maxlength="120" enterkeyhint="done" placeholder="up at five, coffee black, bed after the late news" value="${esc(p.rhythm)}"></label></details>
        <label class="mw-toggle mw-pf-wide"><input type="checkbox" data-p5="hobbyCopes" ${p.hobbyCopes ? 'checked' : ''}><span><b>Hobbies help them cope</b> <small>when strained they may turn to one</small></span></label>
    </div>`;
}
// Moodweaver 5 dials (her asks, Dec 7): Difficulty sets the dials under it, which open in a Fine-tune fold
// (Difficulty shows Custom once one is moved). Settings that belong to a dial sit in its fold.
const tog = (key, title, note = '') => `<label class="mw-toggle mw-set-row"><input type="checkbox" data-setting-bool="${key}" ${settings()[key] !== false ? 'checked' : ''}><span><b>${title}</b>${note ? `<small>${note}</small>` : ''}</span></label>`;
const pick = (key, title, options) => `<label class="mw-field mw-set-row mw-set-choice"><span><b>${title}</b></span><select data-setting-choice="${key}" aria-label="${title}">${options.map(([v, l]) => `<option value="${v}" ${String(settings()[key]) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
export function dialBlock5(state, ch) {
    const row5 = d => dialRow(d.title, d.steps, stepOf(state, d.key), d.key === 'turns' ? 'data-story-dial' : `data-story-dials="${d.key}" data-step`, dialEffectText(d.key, stepOf(state, d.key)));
    const by = key => [...DIALS, ...DIALS5].find(d => d.key === key);
    const diff = diffNow(state), open = key => settings().dialsTune?.[key] ? ' open' : '';
    const fold = (key, inner) => `<details class="mw-dial-tune" data-dial-tune="${key}"${open(key)}><summary>Fine-tune</summary>${inner}</details>`;
    const diffRow = `<div class="mw-dial-one"><div class="mw-dial-head"><b>Difficulty</b><small>${diff < 0 ? 'Custom: you\u2019ve changed the dials below.' : DIFFICULTY.steps[diff][2]}</small></div>
        <div class="mw-dial-row" role="radiogroup" aria-label="Difficulty" style="--mw-steps:${DIFFICULTY.steps.length}">${DIFFICULTY.steps.map(([icon, label], i) => `<button type="button" role="radio" data-story-difficulty="${i}" aria-checked="${i === diff}" class="${i === diff ? 'is-on' : ''}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}</div></div>`;
    const pace = PACE_KEYS.indexOf(bondData(ch).pace); const paceAt = pace < 0 ? 1 : pace;
    const speedRow = `<div class="mw-dial-one"><div class="mw-dial-head"><b>${BOND_SPEED.title}</b><small>${BOND_SPEED.steps[paceAt][2]}</small></div>
        <div class="mw-dial-row" role="radiogroup" aria-label="${BOND_SPEED.title}" style="--mw-steps:4">${BOND_SPEED.steps.map(([icon, label], i) => `<button type="button" role="radio" data-bond-speed="${PACE_KEYS[i]}" aria-checked="${i === paceAt}" class="${i === paceAt ? 'is-on' : ''}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}</div></div>`;
    const stressTune = settings().stress !== false ? `${pick('stressEase', 'Stress recovery', [['self', 'By itself'], ['slow', 'Slowly'], ['cope', 'Only when they cope']])}${tog('copeSlip', 'Coping can turn unhealthy (test)')}${tog('copeRecover', 'Unhealthy coping can recover')}${tog('copeEscalate', 'Coping tolerance')}${tog('crimeStress', 'Crimes add stress')}` : '';
    const now = [diff < 0 ? 'Custom' : DIFFICULTY.steps[diff][1], ...['turns', 'time', 'drive', 'heart', 'ending', 'talk'].map(k => by(k).steps[stepOf(state, k)]?.[1])].filter(Boolean).join(' \u00b7 ');
    return `<details class="mw-dial-fold" data-dial-fold${settings().dialsOpen ? ' open' : ''}><summary><b>Story dials</b><small>${esc(now)}</small></summary>
    <div class="mw-dial">
        ${diffRow}${fold('difficulty', `${DIFF_KEYS.map(k => row5(by(k))).join('')}${needsTune(ch)}${stressTune}`)}
        ${row5(by('turns'))}
        ${row5(by('time'))}${fold('time', `<div class="mw-fine">Quiet scenes stay quiet unless Time is Fast or Skips ahead. When recent replies keep repeating the same moment, or you ask to move on, it moves on.</div>`)}
        ${speedRow}${fold('pace', row5(by('fade')))}
        ${row5(by('vivid'))}
        ${['drive', 'heart', 'ending', 'talk'].map(k => row5(by(k))).join('')}${fold('talk', row5(by('speech')))}
    </div></details>`;
}
// 3.13.5 (her ask): a search box under Specific moods finds several moods at once; each tap adds one and the
// results stay up, so a handful can go on in a row. Matches the mood's name or its group's.
export function voiceResults(i, q, taken = []) {
    const t = String(q ?? '').toLowerCase().trim(); if (!t) return '';
    const hits = MOOD_GROUPS.flatMap(g => g.rows.filter(r => !taken.includes(r.id) && (r.label.toLowerCase().includes(t) || g.name.toLowerCase().includes(t))).map(r => [r, g])).sort((a, b) => b[0].label.toLowerCase().includes(t) - a[0].label.toLowerCase().includes(t)).slice(0, 14);
    return hits.length ? hits.map(([r, g]) => `<button type="button" class="mw-voice-hit" data-voice-mood-pick="${i}:${r.id}"><b>\uff0b ${esc(r.label)}</b><small>${esc(g.name)}</small></button>`).join('') : '<p class="mw-fine">No mood by that name.</p>';
}
// 3.10.0 voice lines by mood (her idea): one box a line, each tied to any mood, one mood group, or specific moods.
// Up to two that fit how they feel now are sent each reply (engine/voice.js). Pickers are native selects (no drags).
function voiceBlock(state) {
    const list = cleanVoice(state.voice, state.speechLines);
    const groupOpts = MOOD_GROUPS.map(g => `<option value="g:${g.id}">${esc(g.name)}</option>`).join('');
    const moodOpts = (taken) => MOOD_GROUPS.map(g => `<optgroup label="${esc(g.name)}">${g.rows.filter(r => !taken.includes(r.id)).map(r => `<option value="${r.id}">${esc(r.label)}</option>`).join('')}</optgroup>`).join('');
    const row = (x, i) => {
        const specific = x.m.length > 0 || ui.voiceSpecific === i;
        const when = specific ? 'm' : x.g ? `g:${x.g}` : '';
        const chips = x.m.map(id => `<button type="button" class="mw-chip-btn" data-voice-mood-del="${i}:${id}" aria-pressed="true" aria-label="Remove ${esc(BY_ID[id]?.label ?? id)}">${esc(BY_ID[id]?.label ?? id)} \u2715</button>`).join('');
        return `<div class="mw-secret mw-voice">
            <div class="mw-secret-top"><textarea data-voice-line="${i}" rows="2" maxlength="1200" aria-label="Line ${i + 1}">${esc(x.t)}</textarea><button type="button" class="mw-fam-del" data-voice-mem="${i}" aria-pressed="${memoriesOf(state).some(m => voiceIsMemory(x.t, m.t))}" aria-label="${memoriesOf(state).some(m => voiceIsMemory(x.t, m.t)) ? 'In Memories' : 'Copy to Memories, so it can come up when the scene touches it'}" title="${memoriesOf(state).some(m => voiceIsMemory(x.t, m.t)) ? 'In Memories' : 'Copy to Memories, so it can come up when the scene touches it'}">${memoriesOf(state).some(m => voiceIsMemory(x.t, m.t)) ? '\u2605' : '\u2606'}</button><button type="button" class="mw-fam-del" data-voice-del="${i}" aria-label="Remove this line">\u2715</button></div>
            <label class="mw-secret-pick"><span>Used when</span><select data-voice-when="${i}" aria-label="When this line is used">
                <option value=""${when === '' ? ' selected' : ''}>Any mood</option><optgroup label="A mood group">${groupOpts.replace(`value="${when}"`, `value="${when}" selected`)}</optgroup><option value="m"${when === 'm' ? ' selected' : ''}>Specific moods\u2026</option></select></label>
            ${specific ? `<div class="mw-secret-chips" role="group" aria-label="Moods for this line">${chips}</div>${x.m.length < 6 ? `<input type="search" class="mw-voice-search" data-voice-mood-search="${i}" value="${esc(ui.voiceQuery?.i === i ? ui.voiceQuery.q : '')}" placeholder="Search moods: sad, flirty, jealous\u2026" aria-label="Search moods for this line" enterkeyhint="search" autocomplete="off"><div class="mw-voice-results" data-voice-results="${i}">${ui.voiceQuery?.i === i ? voiceResults(i, ui.voiceQuery.q, x.m) : ''}</div><label class="mw-secret-pick"><span>Or browse</span><select data-voice-mood-add="${i}" aria-label="Add a mood"><option value="">Pick a mood</option>${moodOpts(x.m)}</select></label>` : ''}` : ''}
        </div>`;
    };
    const draft = ui.voiceDraft || !list.length ? `<div class="mw-secret mw-voice"><div class="mw-secret-top"><textarea data-voice-line="new" rows="2" maxlength="1200" placeholder="${list.length ? 'Another line' : 'One of their real lines, in one mood'}" aria-label="New line"></textarea></div></div>` : '';
    return `<div class="mw-voice-lines"><span class="mw-profile-sub">Example lines <small>one a box; up to two that fit the mood go each reply, for the sound only, never reused</small></span>
        ${list.map(row).join('')}${draft}${list.length && list.length < VOICE_MAX && !ui.voiceDraft ? '<button type="button" class="mw-fam-add" data-action="voice-add">\uff0b Add a line</button>' : ''}</div>`;
}
// Secrets and leverage (1.79, engine/secrets.js): one secret a line, and where each stands. The story moves
// them; a tap sets one by hand until the story moves it again.
// Family (2.0): folded, one box per person (role, name, about them), \uff0b for another. Each is sent only when the
// latest messages name their role or their name.
function familyBlock(state) {
    const list = familyMembers(state), n = list.filter(m => m.role || m.name || m.info).length;
    const rows = list.map((m, i) => `<div class="mw-fam-row"><input type="text" data-fam-field="${i}:role" maxlength="40" enterkeyhint="next" placeholder="Role (Dad)" aria-label="Role" value="${esc(m.role)}"><input type="text" data-fam-field="${i}:name" maxlength="40" enterkeyhint="next" placeholder="Name" aria-label="Name" value="${esc(m.name)}"><button type="button" class="mw-fam-del" data-fam-del="${i}" aria-label="Remove">\u2715</button><textarea data-fam-field="${i}:info" rows="2" maxlength="300" placeholder="Who they are to them, what they're like" aria-label="About them">${esc(m.info)}</textarea></div>`).join('');
    return `<details class="mw-fam mw-profile-voice"><summary><span class="mw-profile-sub">Family <small>${n ? `${n} \u00b7 ` : ''}each sent only when the chat names their role or name</small></span></summary>
        ${rows}${list.length < FAMILY_MAX ? '<button type="button" class="mw-fam-add" data-action="fam-add">\uff0b Add a family member</button>' : ''}</details>`;
}
// Crimes and heat (2.0.64, engine/crimes.js): folded until there's a crime. The story logs them; one a line here
// adds your own. Each crime folds open to where it stands: who'd look, loose ends, what you know, hidden to caught.
// 2.4.0: one box per secret with \uff0b for another, a dropdown for whether the other one knows, and a fold for who else
// knows it (cast members, or any name typed in). Whoever's in the scene and isn't listed is who it's kept from.
const SECRET_PICKS = [['hidden', 'No'], ['suspected', 'Suspects'], ['known', 'Knows'], ['out', 'Everyone'], ['over', 'Over, not kept now']];
function secretBlock(state, ch, other) {
    if (!['char', 'user'].includes(ui.who) || settings().secrets === false) return '';
    const sec = secretsNow(ch, effectiveChat(ctx().chat ?? [])), list = (sec ? ui.who === 'char' ? sec.mine : sec.yours : null) ?? secretList(state).map(x => ({ ...x, state: 'hidden', by: '', knows: state.secretWho?.[x.key] ?? [] }));
    const cast = getCast(ch).map(p => p.name).filter(Boolean), them = shortName(other);
    const typedKeys = secretList(state).map(x => x.key);
    const row = x => {
        const i = typedKeys.indexOf(x.key), names = [...new Set([...cast, ...x.knows])];
        const whoChips = names.map(nm => `<button type="button" class="mw-chip-btn" data-secret-who="${x.key}" data-secret-name="${esc(nm)}" aria-pressed="${x.knows.includes(nm)}">${esc(nm)}</button>`).join('');
        // 5.1.33: a secret the story added shows as text with where it came from; Keep makes it yours to edit.
        const top = x.added
            ? `<div class="mw-secret-top"><p class="mw-secret-added">${esc(x.text)} <small>added by the story</small></p><button type="button" class="mw-chip-btn" data-secret-keep="${x.key}" data-text="${esc(x.text)}">Keep</button><button type="button" class="mw-fam-del" data-secret-drop="${x.key}" aria-label="Remove this secret">\u2715</button></div>`
            : `<div class="mw-secret-top"><textarea data-secret-line="${i}" rows="2" maxlength="160" aria-label="Secret ${i + 1}">${esc(x.text)}</textarea><button type="button" class="mw-fam-del" data-secret-del="${i}" aria-label="Remove this secret">\u2715</button></div>`;
        return `<div class="mw-secret">
            ${top}
            <label class="mw-secret-pick"><span>Does ${esc(them)} know?</span><select data-secret-pick="${x.key}">${SECRET_PICKS.map(([k, label]) => `<option value="${k}"${x.state === k || (k === 'known' && x.state === 'used') ? ' selected' : ''}>${label}${k === 'known' && x.state === 'used' ? ' (used)' : ''}</option>`).join('')}</select></label>
            <details class="mw-secret-who"><summary>Who else knows <b>${x.knows.length ? esc(x.knows.join(', ')) : 'nobody'}</b></summary>
                <div class="mw-secret-chips" role="group" aria-label="Who else knows">${whoChips}</div>
                <input type="text" data-secret-who-new="${x.key}" maxlength="40" enterkeyhint="done" placeholder="Add someone by name" aria-label="Add someone who knows"></details>
        </div>`;
    };
    const now = list.filter(x => x.state !== 'over'), past = list.filter(x => x.state === 'over');
    const draft = ui.secretDraft || !now.length ? `<div class="mw-secret"><div class="mw-secret-top"><textarea data-secret-line="new" rows="2" maxlength="160" placeholder="${now.length ? 'Another secret' : 'Having an affair with his secretary'}" aria-label="New secret"></textarea></div></div>` : '';
    const pastBlock = past.length ? `<details class="mw-secret-who mw-secret-past"><summary>Past secrets <b>${past.length}</b> <small>no longer kept, not sent</small></summary>
        ${past.map(x => `<div class="mw-secret-top"><p class="mw-secret-added">${esc(x.text)}</p><button type="button" class="mw-chip-btn" data-secret-back="${x.key}">Bring back</button>${x.added ? `<button type="button" class="mw-fam-del" data-secret-drop="${x.key}" aria-label="Remove this secret">\u2715</button>` : `<button type="button" class="mw-fam-del" data-secret-del="${typedKeys.indexOf(x.key)}" aria-label="Remove this secret">\u2715</button>`}</div>`).join('')}</details>` : '';
    return `<div class="mw-profile-voice mw-secrets"><span class="mw-profile-sub">Secrets <small>the story adds new ones and retires old ones; each is sent only when the scene comes near it. ${esc(them)} knowing gives them a hook</small></span>
        ${now.map(row).join('')}${draft}${list.length && list.length < 6 && !ui.secretDraft ? '<button type="button" class="mw-fam-add" data-action="secret-add">\uff0b Add a secret</button>' : ''}${pastBlock}</div>`;
}
// 5.1.33 affairs: shown when the character is married to someone else and this looks like an affair. How they
// hold it (Auto reads it from the story) and whether small traces of the spouse can turn up.
// 5.1.35: a relationship kept secret that isn't an affair (family, work or school, sides, everyone, or no name yet).
const KIND_WORDS = { family: 'kept from their families', work: 'kept from work or school', sides: 'kept from their own sides', plain: 'kept from everyone', unnamed: 'no name for it yet' };
const HIDDEN_HOLDS = ['auto', 'nothing', 'torn', 'guilty', 'falling', 'none', 'thrill', 'quiet', 'reckless'];
function hiddenBlock(state, ch) {
    const chat = effectiveChat(ctx().chat ?? []), hk = hiddenRead(ch, chat); if (!hk) return '';
    const hold = state.affairHold ?? 'auto', chip = (attr, id, text, on) => `<button type="button" class="mw-size-chip" ${attr}="${id}" aria-pressed="${on}">${esc(text)}</button>`;
    const L = linesCrossed(ch, chat).slice(-6).reverse();
    return `<div class="mw-profile-size mw-affair"><span class="mw-profile-sub">Kept secret <small>${esc(KIND_WORDS[hk.kind] ?? '')}; sent now and then, and when your message touches it</small></span>
        <span class="mw-profile-sub"><small>How ${esc(shortName(subjectName()))} holds it</small></span>
        <div class="mw-size-row" role="group" aria-label="How they hold it">${HOLDS.filter(([id]) => HIDDEN_HOLDS.includes(id)).map(([id, text]) => chip('data-affair-hold', id, text, hold === id)).join('')}</div>
        <span class="mw-profile-sub"><small>How far it\u2019s gone</small></span>
        <div class="mw-size-row" role="group" aria-label="How far it has gone">${STAGES.map(([id, text]) => chip('data-affair-stage', id, text, (state.affairStage ?? 'auto') === id)).join('')}</div>
        ${L.length ? `<span class="mw-profile-sub"><small>Lines crossed so far (newest first; \u2715 if one is wrong)</small></span><ul class="mw-affair-lines">${L.map(x => `<li><span>${esc(x.who ? `${shortName(x.who)}: ` : '')}${esc(x.text)}</span><button type="button" class="mw-list" data-affair-line-drop="${esc(x.key)}" aria-label="Not a line crossed">\u00d7</button></li>`).join('')}</ul>` : ''}
        <span class="mw-profile-sub"><small>How big it plays</small></span>
        <div class="mw-size-row" role="group" aria-label="How big it plays">${AFFAIR_SIZES.map(([id, text]) => chip('data-affair-size', id, text, (state.affairSize ?? 'quiet') === id)).join('')}</div>
        <span class="mw-profile-sub"><small>Small moments: a line nearly crossed while it\u2019s on the edge. Rare, and only what fits</small></span>
        <div class="mw-size-row" role="group" aria-label="Small moments">${chip('data-affair-traces', 'off', 'Off', state.affairTraces === 'off')}${chip('data-affair-traces', 'some', 'Now and then', state.affairTraces !== 'off')}</div></div>`;
}
function affairBlock(state, ch) {
    if (ui.who !== 'char' || settings().affairs === false) return '';
    const info = affairInfo(ch, effectiveChat(ctx().chat ?? [])); if (!info) return hiddenBlock(state, ch);
    const sp = info.spouse, pn = state.gender || (() => { try { return pronounsFor(ch, bondData(ch) ?? {}).n; } catch { return ''; } })(), his = { he: 'his', she: 'her' }[pn] ?? 'their', who = sp.name || `${his} ${sp.role}`, hold = state.affairHold ?? 'auto', label = id => HOLDS.find(([k]) => k === id)?.[1] ?? '';
    const chip = (attr, id, text, on) => `<button type="button" class="mw-size-chip" ${attr}="${id}" aria-pressed="${on}">${esc(text)}</button>`;
    return `<div class="mw-profile-size mw-affair"><span class="mw-profile-sub">Affair <small>married to ${esc(who)}${sp.where ? ` (${esc(sp.where)})` : sp.away ? ' (away)' : ''}; sent now and then, also when it\u2019s just the two of them</small></span>
        ${info.herKnows ? `<span class="mw-profile-sub"><small>${esc(shortName(playerName()))} ${{ knows: 'knows', suspects: 'suspects', no: 'doesn\u2019t know' }[info.herKnows]} about the marriage (from Who knows what, secrets, tags or the card)</small></span>` : ''}
        <span class="mw-profile-sub"><small>How ${esc(shortName(subjectName()))} holds it${hold === 'auto' ? `: Auto reads ${esc(info.auto === 'auto' ? 'nothing yet' : label(info.auto))}` : ''}</small></span>
        <div class="mw-size-row" role="group" aria-label="How they hold it">${HOLDS.map(([id, text]) => chip('data-affair-hold', id, text, hold === id)).join('')}</div>
        <span class="mw-profile-sub"><small>How far it\u2019s gone${(state.affairStage ?? 'auto') === 'auto' ? `: Auto reads ${info.stage === 'started' ? 'it\u2019s started' : 'on the edge (nothing has happened yet)'}` : ''}</small></span>
        <div class="mw-size-row" role="group" aria-label="How far it has gone">${STAGES.map(([id, text]) => chip('data-affair-stage', id, text, (state.affairStage ?? 'auto') === id)).join('')}</div>
        ${(() => { const L = linesCrossed(ch, effectiveChat(ctx().chat ?? [])).slice(-6).reverse(); return L.length ? `<span class="mw-profile-sub"><small>Lines crossed so far (newest first; \u2715 if one is wrong)</small></span><ul class="mw-affair-lines">${L.map(x => `<li><span>${esc(x.who ? `${shortName(x.who)}: ` : '')}${esc(x.text)}</span><button type="button" class="mw-list" data-affair-line-drop="${esc(x.key)}" aria-label="Not a line crossed">\u00d7</button></li>`).join('')}</ul>` : ''; })()}
        <span class="mw-profile-sub"><small>How ${esc(who)} comes up between them</small></span>
        <div class="mw-size-row" role="group" aria-label="How the spouse comes up">${TALKS.map(([id, text]) => chip('data-affair-talk', id, text, (state.affairTalk ?? 'subtle') === id)).join('')}</div>
        <span class="mw-profile-sub"><small>How big it plays</small></span>
        <div class="mw-size-row" role="group" aria-label="How big it plays">${AFFAIR_SIZES.map(([id, text]) => chip('data-affair-size', id, text, (state.affairSize ?? 'quiet') === id)).join('')}</div>
        <span class="mw-profile-sub"><small>What it risks if it comes out</small></span>
        <div class="mw-size-row" role="group" aria-label="What it risks">${STAKES.map(([id, text]) => chip('data-affair-stakes', id, text, (state.affairStakes ?? 'auto') === id)).join('')}</div>
        <span class="mw-profile-sub"><small>Small moments: a trace of ${esc(who)} (the ring, a photo, a letter) or, while it\u2019s on the edge, a line nearly crossed. Rare, and only what fits</small></span>
        <div class="mw-size-row" role="group" aria-label="Traces of the spouse">${chip('data-affair-traces', 'off', 'Off', state.affairTraces === 'off')}${chip('data-affair-traces', 'some', 'Now and then', state.affairTraces !== 'off')}</div></div>`;
}
// How they've come to feel about the people the story keeps bringing up (1.79, engine/opinions.js). Tap someone to
// correct it (2.0.26): pick the real feeling, Not at all to drop them, or Story decides to hand it back.
const OPINION_WORDS = [['adores', 'Adores'], ['fond of', 'Fond'], ['warm toward', 'Warm'], ['torn about', 'Torn'], ['cool toward', 'Cool'], ['resents', 'Resents'], ['hates', 'Hates']];
function opinionRow(ch) {
    const list = opinionsNow(ch, effectiveChat(ctx().chat ?? [])); if (!list.length) return '';
    return `<div class="mw-profile-voice mw-opinions"><span class="mw-profile-sub">Feelings about others <small>built from the story, sent when the scene names them; tap someone to correct it</small></span>
        <div class="mw-opinion-list">${list.map(o => `<button type="button" class="mw-opinion ${o.score >= 0 ? 'is-warm' : 'is-cold'}" data-opinion-open="${esc(o.key)}" aria-expanded="${ui.opinionEdit === o.key}"><b>${esc(o.name)}</b> ${esc(o.word)}${o.yours ? ' <small>\u270e yours</small>' : o.feel.length ? ` <small>${esc(o.feel.join(', '))}</small>` : ''}</button>`).join('')}</div>
        ${(() => { const o = list.find(x => x.key === ui.opinionEdit); if (!o) return '';
            return `<div class="mw-opinion-edit"><small>How does ${esc(subjectName())} really feel about ${esc(o.name)}?</small><div class="mw-size-row">${OPINION_WORDS.map(([w, label]) => `<button type="button" class="mw-size-chip" data-opinion-set="${esc(o.key)}" data-opinion-name="${esc(o.name)}" data-v="${w}" aria-pressed="${o.yours && o.word === w}">${label}</button>`).join('')}
                <button type="button" class="mw-size-chip" data-opinion-set="${esc(o.key)}" data-opinion-name="${esc(o.name)}" data-v="off">Not at all</button>${o.yours ? `<button type="button" class="mw-size-chip" data-opinion-set="${esc(o.key)}" data-v="">Story decides</button>` : ''}</div></div>`; })()}</div>`;
}
// Gender (1.89): sets the pronouns every line uses (he/she/they), which period lines apply, the body-size row,
// and the women-only sounds. Auto reads the card or persona; a persona nobody described counts as a woman.
export const GENDERS = [['auto', 'Auto'], ['he', 'Man'], ['she', 'Woman'], ['they', 'Non-binary']];
const GENDER_WORD = { he: 'a man, he/him', she: 'a woman, she/her', they: 'they/them, or names' };
function genderRow(ch) {
    if (!ch || (ui.who !== 'user' && ui.who !== 'char')) return '';
    const k = ui.who === 'user' ? 'u' : 'n', bond = bondData(ch), v = bond[k === 'u' ? 'pu' : 'pn'] ?? 'auto', now = pronounsFor(ch, bond)[k];
    return `<div class="mw-profile-size mw-gender"><span class="mw-profile-sub">Gender <small>${v === 'auto' ? `Auto reads ${k === 'u' ? 'your persona' : 'the card'}: ${GENDER_WORD[now]}` : GENDER_WORD[v]}. Sets pronouns, period lines and body rows</small></span>
        <div class="mw-size-row" role="group" aria-label="Gender">${GENDERS.map(([id, label]) => `<button type="button" class="mw-size-chip" data-gender="${id}" aria-pressed="${v === id}">${label}</button>`).join('')}</div></div>`;
}
// 3.5.0: sexuality, and a side character's own gender (theirs isn't in the pronoun settings). Straight blocks
// attraction toward their own gender, gay toward the other; bisexual and pansexual block nothing. Closeted keeps
// the attraction real and hidden.
function orientRow(state) {
    const v = cleanOrient(state), cast = ui.who === 'cast', g = ['he', 'she'].includes(state?.gender) ? state.gender : '';
    const gRow = cast ? `<div class="mw-profile-size mw-gender"><span class="mw-profile-sub">Gender <small>${g ? GENDER_WORD[g] : 'Auto reads the chat'}. Used for who they're drawn to</small></span>
        <div class="mw-size-row" role="group" aria-label="Gender">${[['', 'Auto'], ['he', 'Man'], ['she', 'Woman']].map(([id, label]) => `<button type="button" class="mw-size-chip" data-cast-gender="${id || 'auto'}" aria-pressed="${g === id}">${label}</button>`).join('')}</div></div>` : '';
    const hint = !v ? 'not set: nothing is blocked' : v === 'straight' ? 'attraction and romance only toward the other gender; warmth toward their own reads as friendship' : v === 'gay' ? 'attraction and romance only toward their own gender; warmth toward the other reads as friendship' : 'drawn to more than one gender';
    return `${gRow}<div class="mw-profile-size mw-orient"><span class="mw-profile-sub">Sexuality <small>${hint}${isCloseted(state) ? '; closeted, so the attraction to their own gender is hidden' : ''}</small></span>
        <div class="mw-size-row" role="group" aria-label="Sexuality">${ORIENTS.map(([id, label]) => `<button type="button" class="mw-size-chip" data-orient="${id || 'none'}" aria-pressed="${v === id}">${label}</button>`).join('')}${v && v !== 'straight' ? `<button type="button" class="mw-size-chip" data-closeted="1" aria-pressed="${isCloseted(state)}">Closeted</button>` : ''}</div></div>`;
}
// Body size on the profile, by gender: penis size for a man, breast size for a woman, both when the pronouns
// don't say. Each is a private fact (sent only in intimate or private moments); tap one to set it, tap it again
// to clear. The story can set them too, by the words on each row.
const SIZES = { he: ['Penis', MOODS.filter(m => m.size === 'he')], she: ['Bust', MOODS.filter(m => m.size === 'she')], hands: ['Hands', MOODS.filter(m => m.size === 'hands')] };
function sizeRow(state, ch) {
    // 3.13.17: a side character's sizes follow their own Gender (or how the chat refers to them), never the main
    // character's: a woman in the cast got Penis because this read Easterman's pronouns.
    const g = !ch ? '' : ui.who === 'cast' ? (['he', 'she'].includes(state?.gender) ? state.gender : genderOfName(ch, selectedCast()?.name ?? ''))
        : pronounsFor(ch, bondData(ch))[ui.who === 'user' ? 'u' : 'n'], which = [...(g === 'he' || g === 'she' ? [g] : ['he', 'she']), 'hands'];
    return `<div class="mw-profile-size"><span class="mw-profile-sub">Sizes <small>${g === 'he' ? 'penis' : g === 'she' ? 'bust' : 'penis and bust'} only in intimate moments; hands only when hands are in play</small></span>${which.map(k => { const [label, rows] = SIZES[k];
        return `<div class="mw-size-row" role="group" aria-label="${label}"><span>${label}</span>${rows.map(m => `<button type="button" class="mw-size-chip" data-size="${m.id}" aria-pressed="${state.moods[m.id] > 0}">${esc(m.label.replace(/ (penis|breasts|hands)$/, ''))}</button>`).join('')}</div>`; }).join('')}</div>`;
}
// The Facts tab (and the bottom of your You tab). 4.0.4: the profile has its own page now (Who \u203a Profile).
export function factsContent(state, ch, active) {
    const facts = active.filter(m => m.kind === 'state' && sectionOf(m) === 'state'), now = facts.filter(m => NOW_CATEGORIES.has(m.category)), who = facts.filter(m => !NOW_CATEGORIES.has(m.category));
    const chip = m => { const note = courseNote(state, m.id), why = ui.why?.get(m.id) ?? '';
        return `<button data-jump="${m.id}" class="mw-chip mw-fact-chip" style="--mw-accent:${m.color}" title="${esc(why || `Adjust ${m.label}`)}"><span>${state.pins[m.id] ? '\u25c6 ' : ''}${esc(tagLabel(m))}${note ? `<small>${esc(note)}</small>` : ''}</span><b>${state.moods[m.id]}</b><i style="width:${state.moods[m.id]}%"></i></button>`; };
    const onHere = facts.length;
    return `<div class="mw-summary mw-facts-summary mw-hero" data-chapter="state"><i class="mw-hero-art" aria-hidden="true"></i><div class="mw-section-label">Facts<span>${onHere} on${onHere ? ` \u00b7 <button class="mw-clear" data-action="clear" title="Turn off the facts, pins too. Other tabs stay as they are">Clear facts</button>` : ''}</span></div>
        ${now.length ? `<div class="mw-fact-row"><small>Right now</small><div class="mw-chips">${now.map(chip).join('')}</div></div>` : ''}
        ${who.length ? `<div class="mw-fact-row"><small>Who they are</small><div class="mw-chips">${who.map(chip).join('')}</div></div>` : ''}
        ${!onHere ? `<p class="mw-fine">Nothing yet. Right now facts wear off or change as the story goes; the rest stay.</p>` : ''}</div>
    ${catalogueBlock(state, 'state', ch, ui.who === 'story' ? 'the story' : subjectName())}
    <button type="button" class="mw-fam-add" data-tab="items">\u2302 Their things are on the Things page</button>`;
}
// More than this many chips (2.0.9) and they fold into one row per group: the group's name, how many, and the first
// few names; a tap opens that group's chips. Open groups stay open across redraws (data-anchor).
const CHIP_FOLD = 8;
const CAT_NAME = new Map(CATEGORIES.map(([id, name, icon, color]) => [id, { name, icon, color }]));
const CAT_ORDER = new Map(CATEGORIES.map(([id], i) => [id, i]));
function groupedChips(shown, turnsSet, chipOf) {
    if (turnsSet.length || shown.length <= CHIP_FOLD) return null;
    const groups = new Map();
    // All the author groups (classic, mid-century, modern) fold into one Authors row.
    for (const m of shown) { const key = isAuthor(m) ? 'authors' : m.category; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(m); }
    return `<div class="mw-chip-groups">${[...groups].sort((a, b) => (CAT_ORDER.get(a[0]) ?? 0) - (CAT_ORDER.get(b[0]) ?? 0)).map(([cat, list]) => {
        const c = cat === 'authors' ? { ...(CAT_NAME.get('authors') ?? { icon: '\u270e', color: list[0].color }), name: 'Authors' } : CAT_NAME.get(cat) ?? { name: cat, icon: '\u2022', color: list[0].color };
        return `<details class="mw-chip-group" data-anchor="chips-${esc(cat)}" style="--mw-accent:${c.color}"><summary><span class="mw-chip-group-icon" aria-hidden="true">${c.icon}</span><span class="mw-chip-group-text"><b>${esc(c.name)} <i>${list.length}</i></b><small>${list.map(m => esc(tagLabel(m))).join(', ')}</small></span></summary><div class="mw-chips">${list.map(chipOf).join('')}</div></details>`;
    }).join('')}</div>`;
}
const HERO_EMPTY = { mood: 'Feelings', trait: 'Traits', psyche: 'Mind', intimacy: 'Intimacy', turn: 'Turn-ons', story: 'The story' };
export function sectionContent(state, kind, ch, active) {
    if (kind === 'state') return factsContent(state, ch, active);
    const face = kind === 'trait' && maskOn() ? faceSwitch(state) : '';
    if (face && ui.traitFace === 'shows') return face + maskView(state, ui.who === 'char' ? lastAct.get(ch?.avatar) : null) + (isV5(ch) && ui.who !== 'cast' ? '<button type="button" class="mw-fam-add" data-tab="profile">Faces for someone are on Profile</button>' : '');
    const shown = kind === 'turn' ? [] : active.filter(m => sectionOf(m) === kind && m.category !== 'relationship');
    const turnsSet = kind === 'turn' ? Object.entries(state.prefs ?? {}).filter(([id, v]) => v && TURN_BY_ID[id]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) : [];
    const whose = ui.who === 'story' ? 'the story' : subjectName();
    const heading = { mood: 'Feeling now', trait: 'Traits', psyche: 'Mind', intimacy: 'Intimacy', turn: 'Turn-ons & turn-offs', state: 'Facts', story: 'Story' }[kind];
    const empty = { mood: `No feelings set. ${ui.who === 'char' ? 'The story moves them as it goes, or add some below.' : 'Add some below.'}`, trait: 'No traits yet. Add some below.', psyche: 'No Mind settings yet.', intimacy: 'Nothing set. These lead only in intimate scenes.', turn: 'No turn-ons or turn-offs yet.', state: 'Nothing yet.', story: 'Nothing set yet. Genre, authors, tone and rules go here.' }[kind];
    const onHere = sectionCount(state, kind), what = SECTION_LABEL[kind];
    const sparks = ['turn', 'intimacy'].includes(kind) && ui.who === 'char' && bondData(ch).on ? computeBond(bondData(ch), Infinity, 'one', 'the other', null, bondList(ch)).sparks.filter(x => kind === 'turn' ? !x.trait : x.trait) : [];
    const lit = new Set(sparks.filter(x => x.fresh && x.id).map(x => x.id)), litTraits = new Set(sparks.filter(x => x.fresh && x.trait).map(x => x.trait));
    // The other person showing one of these turn-ons right now (they're younger, he's in a uniform) glows it softly,
    // steadier than the \u2727 of a reply that just set one off.
    const shows = new Map(kind === 'turn' && ['char', 'user'].includes(ui.who) ? [...chatSigns(ch)[ui.who]].filter(([, x]) => x.is.length && x.v > 0).map(([id, x]) => [id, `Shows now: ${x.is.join(', ')}`]) : []);
    // A small \u2715 beside each chip takes it off; the chip itself still scrolls to its row (Settings \u203a Panel can hide the \u2715).
    const xOn = settings().chipRemove !== false;
    const xWrap = (id, label, chip) => xOn ? `<span class="mw-chip-wrap">${chip}<button type="button" class="mw-chip-x" data-chip-off="${esc(id)}" aria-label="Take ${esc(label)} off" title="Take ${esc(label)} off">\u2715</button></span>` : chip;
    const undo = ui.chipUndo && ui.chipUndo.who === ui.who && ui.chipUndo.kind === kind ? `<button type="button" class="mw-chip-btn mw-chip-undo" data-action="chip-undo">\u21b6 Put ${esc(ui.chipUndo.label)} back</button>` : '';
    // A lit chip pulses once when it first shows; a redraw after a tap leaves it still (2.0.39: it used to pulse again
    // on every tap, which looked like the whole tab reloading).
    ui.litSeen ??= new Set();
    const calm = key => { const k = `${ui.who}:${key}`; if (ui.litSeen.has(k)) return ' is-calm'; ui.litSeen.add(k); return ''; };
    const chipOf = m => xWrap(m.id, m.label, `<button data-jump="${m.id}" class="mw-chip ${litTraits.has(m.id) ? `is-lit${calm(m.id)}` : ''}" style="--mw-accent:${m.color}" title="${litTraits.has(m.id) ? 'Set off in the last reply. ' : ''}Adjust ${esc(m.label)}"><span>${litTraits.has(m.id) ? '\u2727 ' : ''}${state.pins[m.id] ? '\u25c6 ' : ''}${esc(tagLabel(m))}</span><b>${state.moods[m.id]}</b><i style="width:${state.moods[m.id]}%"></i></button>`);
    const chips = turnsSet.map(([id, v]) => xWrap(`turn:${id}`, TURN_BY_ID[id].label, `<button data-jump="turn:${id}" class="mw-chip mw-chip-turn ${v < 0 ? 'is-off' : ''} ${lit.has(id) ? `is-lit${calm(`turn:${id}`)}` : ''} ${shows.has(id) && !lit.has(id) ? 'is-shown' : ''}" style="--mw-accent:${TURN_BY_ID[id].color}" title="${lit.has(id) ? 'Set off in the last reply. ' : shows.has(id) ? `${esc(shows.get(id))}. ` : ''}Adjust ${esc(TURN_BY_ID[id].label)}"><span>${lit.has(id) ? '\u2727' : shows.has(id) ? '\u2665' : v > 0 ? '\u2661' : '\u2715'} ${esc(TURN_BY_ID[id].label)}</span><b>${Math.abs(v)}</b><i style="width:${Math.abs(v)}%"></i></button>`)).join('')
        + shown.map(m => chipOf(m)).join('');
    const explainer = ui.who === 'user' && kind === 'turn' ? `${esc(ch.name)} only learns these from how you react.`
        : kind === 'turn' ? 'Lit \u2727 means the last reply brought it up.'
        : ui.who === 'user' && ['mood', 'trait', 'psyche', 'intimacy'].includes(kind) ? `${esc(ch.name)} reacts to what ${esc(ch.name)} knows of these. Choose what that is below.`
        : kind === 'psyche' ? 'Clear and stronger ones go with every reply; fainter ones only when the scene touches them. Star \u2605 one to send it every reply. Some can lean healthier or darker.' : '';
    // 5.1.42: on Moodweaver 5 the Feelings page's list is the live one above (v2/now.js). The chips here and the
    // classic "story moves moods" block read the saved values (pre-5 numbers) and their controls did nothing.
    const v5mood = kind === 'mood' && isV5(ch) && ui.who !== 'story';
    return `${face}${v5mood ? '' : `<div class="mw-summary mw-hero" data-chapter="${kind}"><i class="mw-hero-art" aria-hidden="true"></i><div class="mw-section-label">${shown.length || turnsSet.length ? heading : HERO_EMPTY[kind] ?? heading}<span>${shown.length + turnsSet.length} on${onHere ? ` \u00b7 <button class="mw-clear" data-action="clear" title="Turn off this tab\u2019s ${what}, pins too. Other tabs stay as they are">Clear ${what}</button>` : ''}</span></div>
        ${groupedChips(shown, turnsSet, chipOf) ?? `<div class="mw-chips">${chips || `<p class="mw-hero-empty">${empty}</p>`}${undo}</div>`}${undo && shown.length + turnsSet.length > CHIP_FOLD ? `<div class="mw-chips">${undo}</div>` : ''}
        ${kind === 'turn' && ui.who === 'char' ? reactiveBlock(state, ch) : ''}
        ${kind === 'turn' ? signsBlock(ch) : ''}
        ${sparks.length ? `<div class="mw-sparks"><small>Lit lately</small>${sparks.map(x => `<span class="mw-spark ${x.off ? 'is-off' : ''} ${x.fresh ? 'is-fresh' : ''}">${x.off ? '\u2715' : '\u2727'} ${esc(x.text)}</span>`).join('')}</div>` : ''}
        ${kind === 'mood' && state.reason ? `<div class="mw-observation">\u2727 ${esc(state.reason)}<small>Last scene read \u00b7 ${esc(new Date(state.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</small></div>` : ''}</div>`}
    ${kind === 'mood' && ui.who === 'char' && !v5mood ? storyMoodBlock(state, ch) : ''}
    ${kind === 'mood' ? readerBlock(state) : ''}
    ${explainer ? `<p class="mw-explainer">${explainer}</p>` : ''}
    ${kind === 'trait' ? typesBlock(state, ch) : ''}
    ${kind === 'story' ? dialBlock(state, ch) : ''}
    ${kind === 'story' ? voicesBlock(state, ch) : ''}
    ${kind === 'story' && isV5(ch) ? proseBlock(state) : ''}
    ${kind === 'story' ? blendsBlock(state, ch) : ''}
    ${kind === 'story' ? eraBlock(state) : ''}
    ${['mood', 'trait', 'psyche', 'intimacy'].includes(kind) && ui.who === 'user' ? knowledgePanel(state, ch) : ''}${kind === 'turn' && ui.who === 'user' ? turnKnowledgeRows(state, ch, knowledgeNow(ch)) : ''}
    ${catalogueBlock(state, kind, ch, whose)}`;
}
// The story's dials (2.0): one tap each for how wild it runs, how much can go wrong, who drives it and how it
// ends up, instead of hunting rows to switch on. The last three own their rows (engine/dials.js).
const dialRow = (title, steps, at, attr, fx = '') => `<div class="mw-dial-one"><div class="mw-dial-head"><b>${title}</b><small>${steps[at][2]}</small>${fx ? `<small class="mw-dial-fx">\u2726 ${esc(fx)}</small>` : ''}</div>
    <div class="mw-dial-row" role="radiogroup" aria-label="${title}" style="--mw-steps:${steps.length}">${steps.map(([icon, label], i) => `<button type="button" role="radio" ${attr}="${i}" aria-checked="${i === at}" class="${i === at ? 'is-on' : ''}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}</div></div>`;
// 2.0.40: folded into one line (what each dial is on now) so the Story tab scrolls quicker; a tap opens it, and it
// stays open or shut as you left it.
function dialBlock(state, ch) {
    const V = isV5(ch);
    if (V) return dialBlock5(state, ch);
    const now = DIALS.map(d => d.steps[stepOf(state, d.key)]?.[1]).filter(Boolean).join(' \u00b7 ');
    return `<details class="mw-dial-fold" data-dial-fold${settings().dialsOpen ? ' open' : ''}><summary><b>Story dials</b><small>${esc(now)}</small></summary>
    <div class="mw-dial">${DIALS.map(d => dialRow(d.title, d.steps, stepOf(state, d.key), d.key === 'turns' ? 'data-story-dial' : `data-story-dials="${d.key}" data-step`, V ? dialEffectText(d.key, stepOf(state, d.key)) : '')).join('')}</div></details>`;
}
// Setting lines live on each person's Setting tab; the Story tab just points there.
function eraBlock(state) {
    const era = MOODS.filter(m => m.category === 'era' && (state.moods?.[m.id] ?? 0) > 0).sort((a, b) => state.moods[b.id] - state.moods[a.id])[0];
    return era && periodEra(era.id) ? '<p class="mw-fine mw-era-note">\u2766 Setting lines for each of you are on their own Setting tab.</p>' : '';
}
// Saved author blends for this character: tap one to put its authors (and who writes narration or dialogue)
// back on, \u2715 to delete it. Folded into one line, and hidden until there's an author on or a blend saved.
function blendsBlock(state, ch) {
    const blends = settings().authorBlends?.[`char:${ch.avatar}`] ?? [], authors = MOODS.filter(m => m.books && state.moods[m.id] > 0);
    if (settings().blendsOn === false || (!blends.length && !authors.length && !ui.blendUndo)) return '';
    const current = blends.find(b => Object.keys(b.authors).length === authors.length && authors.every(m => b.authors[m.id] === state.moods[m.id] && (b.roles?.[m.id] ?? '') === (state.authorRole?.[m.id] ?? '')));
    const chip = (b, i) => `<span class="mw-blend ${b === current ? 'is-on' : ''}"><button type="button" class="mw-blend-use" data-blend-use="${i}" title="${esc(Object.keys(b.authors).map(id => BY_ID[id]?.label).filter(Boolean).join(', '))}">${esc(b.name)}</button><button type="button" class="mw-blend-x" data-blend-del="${i}" aria-label="Delete ${esc(b.name)}">\u2715</button></span>`;
    return `<details class="mw-blends" data-anchor="author-blends"><summary><span>\u2712 Author blends</span><small>${current ? esc(current.name) : blends.length ? `${blends.length} saved` : 'none saved'}</small></summary>
        ${blends.length ? `<div class="mw-blend-list">${blends.map(chip).join('')}</div>` : ''}
        ${ui.blendUndo?.avatar === ch.avatar ? `<button type="button" class="mw-chip-btn" data-action="blend-undo">\u21b6 Bring back ${esc(ui.blendUndo.blend.name)}</button>` : ''}
        ${authors.length ? `<div class="mw-blend-save"><input type="text" data-blend-name maxlength="40" placeholder="Name this blend" aria-label="Name for this author blend"><button type="button" class="mw-chip-btn" data-action="blend-save">Save ${authors.length} author${authors.length === 1 ? '' : 's'}</button></div>` : ''}
        <p class="mw-fine">Saved for ${esc(shortName(ch.name))} only. Using one swaps out the authors that are on now.</p></details>`;
}
// 5: the player's own writing samples, under the authors: up to three pasted passages (narration, dialogue or both)
// that show how the writing should read. Claude takes the feel from them, never their people, names or lines.
function proseBlock(state) {
    const p = cleanProse(state.prose), rows = [...p.list, ...(p.list.length < 3 ? [''] : [])];
    const send = [['always', 'Every reply'], ['first', 'First replies only'], ['every', 'Every few replies']];
    return `<details class="mw-blends mw-prose" data-anchor="prose-samples"${p.list.length ? '' : ''}><summary><span>\u270d Writing samples</span><small>${p.list.length ? `${p.list.length} of 3 \u00b7 ${esc(send.find(x => x[0] === p.send)[1].toLowerCase())}` : 'none yet'}</small></summary>
        <p class="mw-fine">Paste a passage you love from anywhere (a book, a fic, your own writing). Narration, dialogue or both. Claude takes how it reads (how plain, how close, how fast) and never its people, names or lines. About 150 words each works best.</p>
        ${rows.map((t, i) => `<textarea class="mw-prose-box" data-prose-line="${i}" rows="5" maxlength="2400" placeholder="${i ? 'Another sample (optional)' : 'Paste a passage here'}" aria-label="Writing sample ${i + 1}">${esc(t)}</textarea>`).join('')}
        <label class="mw-secret-pick"><span>Sent</span><select data-prose-send aria-label="How often the writing samples go">${send.map(([k, l]) => `<option value="${k}"${p.send === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        ${p.send === 'always' ? '' : `<label class="mw-secret-pick"><span>${p.send === 'first' ? 'For the first' : 'Every'}</span><input type="number" min="2" max="50" inputmode="numeric" data-prose-n value="${p.n}" aria-label="Replies"><span>replies</span></label>`}
        <p class="mw-fine">${p.send === 'always' ? 'Best for most stories: they sit in the cached part of the prompt, so after the first reply they cost very little.' : p.send === 'first' ? 'They set the feel at the start, then step back. The cached part changes once, when they stop.' : 'They go with the note on those replies only, which costs full price each time but leaves the cached part alone.'}</p></details>`;
}
// Who writes what, at a glance, once any author is on: narration, dialogue, or both.
function voicesBlock(state, ch = null) {
    const on = MOODS.filter(m => m.books && state.moods[m.id] > 0).sort((a, b) => state.moods[b.id] - state.moods[a.id]);
    if (!on.length) return '';
    const of = role => on.filter(m => (state.authorRole?.[m.id] ?? '') === role).map(m => esc(m.label)).join(', ');
    const parts = [['Narration', of('narration')], ['Dialogue', of('dialogue')], ['Both', of('')]].filter(([, names]) => names);
    // 2.0.42: with three or more, one leads at a time; say who, and roughly when it moves on.
    const seed = effectiveChat(ctx().chat ?? []).length, turn = authorTurn(on, state.moods, seed);
    const left = turn ? Math.max(1, Math.ceil((LEAD_SPAN - seed % LEAD_SPAN) / 2)) : 0;
    const lead = turn ? `<span><b>Leading now:</b> ${esc(turn.lead.label)}, with touches of ${turn.touches.map(m => esc(m.label)).join(' and ')} \u00b7 ${ch && isV5(ch) ? 'changes with the next scene' : `next change in about ${left} ${left === 1 ? 'reply' : 'replies'}`}</span>` : '';
    return `<div class="mw-voices">${lead}${parts.map(([k, names]) => `<span><b>${k}:</b> ${names}</span>`).join('')}</div>`;
}
export function lastMoodRec(ch) {
    const list = ctx().chatMetadata?.[KEY]?.applied?.[`char:${ch.avatar}`] ?? [];
    return list.at(-1) ?? null;
}
// Snaps (2.0.11): the odds that a strong feeling breaks at once if the next reply's moment is a shock, and why.
function snapNote(ch, odds) {
    if (!odds || settings().snaps === false) return '';
    const label = id => BY_ID[id]?.label.split('/')[0].trim().toLowerCase() ?? id;
    const up = [...odds.gives.slice(0, 2).map(label), ...odds.why.filter(w => w !== 'set against you' && w !== 'snapped a moment ago'), ...(odds.dyn > 0 ? ['the dynamic'] : [])];
    const down = [...odds.holds.slice(0, 2).map(label), ...odds.why.filter(w => w === 'set against you' || w === 'snapped a moment ago'), ...(odds.dyn < 0 ? ['the dynamic'] : [])];
    return `<p class="mw-fine mw-snap-odds">\u26a1 In a shock, ${esc(odds.feel.map(label).join(' and '))} would break at once about ${odds.chance}% of the time${up.length ? `. Likelier: ${esc(up.join(', '))}` : ''}${down.length ? `. Holds on: ${esc(down.join(', '))}` : ''}.</p>`;
}
function storyMoodBlock(state, ch) {
    const bond = bondData(ch), feed = cleanBoardMeta(boardMeta()).feed, on = state.moodAuto !== false, fade = state.moodFade !== false, pace = scenePace(ch), moves = movePace(ch);
    const rec = lastMoodRec(ch), moved = Object.entries(rec?.m ?? {}).filter(([id]) => BY_ID[id]);
    const name = id => BY_ID[id].label;
    const step = ([id, [a, b]]) => `<span class="mw-moodstep ${rec.f?.includes(id) ? 'is-fade' : b > a ? 'is-up' : 'is-down'}">${esc(name(id))} ${b === 0 ? 'off' : `${b > a ? '+' : '\u2212'}${Math.abs(b - a)}`}${rec.f?.includes(id) ? ' \u00b7 fading' : ''}</span>`;
    const blocked = !bond.on ? 'Switch on Bonds for this character first.' : !feed ? 'Replies are set not to update feelings (Board settings), so this is paused.' : '';
    return `<details class="mw-storymood" data-anchor="story-moods" ${on ? 'open' : ''}><summary><span>\u263e The story moves moods</span><small>${on ? `${esc(pace.label)}${fade ? ', fading' : ''}` : 'off'}</small></summary>
        <label class="mw-toggle"><input type="checkbox" data-mood-auto ${on ? 'checked' : ''}> Each reply moves ${esc(ch.name)}\u2019s feelings (free, no extra request)</label>
        ${blocked ? `<p class="mw-fine mw-scope-none">${blocked}</p>` : ''}
        ${on ? `<div class="mw-storymood-row"><label>Speed<select data-pace aria-label="Bond speed (feelings, Bonds meters and desire)">${Object.entries(MOOD_PACE).map(([k, v]) => `<option value="${k}" ${MOOD_PACE[k] === pace ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
            <label class="mw-toggle"><input type="checkbox" data-mood-fade ${fade ? 'checked' : ''}> Fade</label></div>
        ${on ? '<p class="mw-fine mw-storymood-link">Speed sets the pace for feelings, relationship meters and desire.</p>' : ''}
        <label class="mw-storymood-which">Which feelings<select data-mood-scope aria-label="Feelings the story can change">
            <option value="any" ${state.moodScope !== 'list' ? 'selected' : ''}>Any of the ${FEELINGS_COUNT} moods</option>
            <option value="list" ${state.moodScope === 'list' ? 'selected' : ''}>Only ${esc(ch.name)}\u2019s list (${listedFeelings(state).length})</option></select></label>
        ${state.moodScope === 'list' ? `<p class="mw-fine">The story can only move feelings on this list. Add more from the list below.</p>` : ''}
        <p class="mw-fine">${esc(pace.label)}, ${esc(pace.hint)}: up to ${moves.step} a reply.${fade ? ` A feeling nobody mentions for ${moves.after} repl${moves.after === 1 ? 'y' : 'ies'} loses ${moves.fade} a reply after that.` : ' Feelings stay until the story lowers them.'} Pinned \u25c6 ones never move.${moves.temper ? ` ${esc(moves.temper.slice(0, 2).map(id => BY_ID[id].label).join(' and '))} ${moves.temper.length > 1 ? 'shift' : 'shifts'} this: ${moves.swings > 0.2 ? 'feelings swing harder and let go sooner' : moves.swings < -0.2 ? 'feelings move less and hold on longer' : 'feelings hang on longer'}.` : ''}${moves.low?.length ? ` Low ${esc(moves.low.join(' and '))} make${moves.low.length > 1 ? '' : 's'} them quicker to flare.` : ''}</p>
        ${snapNote(ch, lastSnap.get(ch.avatar))}${(r => r && settings().snaps !== false ? `<p class="mw-fine mw-snap-odds">\u26a1 If a moment breaks through, ${esc(ch.name)}\u2019s restraint would give way about ${r.chance}% of the time.</p>` : '')(lastRestraint.get(ch.avatar))}
        ${moved.length ? `<div class="mw-moodlast"><small>Last reply</small><div>${moved.map(step).join('')}</div><button type="button" data-action="mood-undo-last">\u21b6 Undo</button></div>` : rec?.undone ? '<p class="mw-fine">Last reply\u2019s changes were undone.</p>' : ''}` : ''}</details>`;
}
// 3.8.1: the pattern breaker has its own section at the top of Story, apart from Cleaner writing (her ask): what the
// house style's guard and the pattern breaker found in the character's last replies (app/note.js run.caught), the
// Pattern breaker row itself, and the two switches that decide how caught habits are sent. A habit still showing in
// the last three replies is "still showing"; one only in older replies is fading.
function breakerSection(state) {
    const c = run.caught, on = id => (state?.moods?.[id] ?? 0) > 0;
    const pb = BY_ID.pattern_breaker;
    const rows = (c?.rows ?? []).filter(r => on(r.id) && BY_ID[r.id]).sort((a, b) => b.n - a.n);
    const habits = c?.habits ?? [];
    const q = list => list.slice(0, 2).map(x => `<q>${esc(x.replace(/^"+|"+$/g, ''))}</q>`).join(' ');
    const rowHtml = rows.map(r => `<li><b>${esc(BY_ID[r.id].label)}</b> <small>${r.recent ? (r.n >= 3 ? `keeps coming back \u00b7 ${r.n} of 5 replies` : `still showing \u00b7 ${r.n} of 5`) : 'fading'}</small>${r.quotes?.length ? `<br>${q(r.quotes)}` : ''}</li>`).join('');
    const habitHtml = habits.map(h => `<li><b>${esc(h.label.split(';')[0])}</b> <small>repeated</small>${h.examples?.length ? `<br>${q(h.examples)}` : ''}</li>`).join('');
    const n = rows.length + habits.length;
    const list = !c || !state?.enabled ? '<p class="mw-fine">Nothing read yet: this fills in once the character has replied.</p>'
        : n ? `<ul class="mw-caught-list">${rowHtml}${habitHtml}</ul>` : '<p class="mw-fine">\u2713 Nothing caught in the last five replies.</p>';
    return `<details class="mw-caught mw-breaker" data-caught="lately" open><summary><b>\u2702 Habits caught</b> <small>${n ? `${n} habit${n === 1 ? '' : 's'} in the last replies` : 'nothing caught'}</small></summary>
        <p class="mw-fine">Moodweaver reads the last five replies. A caught habit gets its full rule and these quotes sent with the next reply until it stops.</p>
        ${pb && state?.moods ? `<div class="mw-breaker-row">${row(pb, { ...state, pins: state.pins ?? {}, moods: { ...state.moods, pattern_breaker: state.moods.pattern_breaker ?? 0 } })}</div>` : ''}${list}</details>`;
}
