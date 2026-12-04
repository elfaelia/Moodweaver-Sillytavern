// The Moods, Traits, Body, Turn-ons and Story tabs: the catalogue list, the scene reader card
// and the per-section tools.
import { ORIENTS, cleanOrient, isCloseted } from '../engine/orientation.js';
import { getCast, getKnowledge, getState, getUserState, playerName, profiles, selectedCast, subjectName, turnKnowledgeRows } from '../app/chat.js';
import { FEELINGS_COUNT, lastRestraint, lastSnap, listedFeelings, movePace, scenePace } from '../app/note.js';
import { readerProfile, readerRequest, readerSubject, roughTokens, sceneStart } from '../app/reader.js';
import { boardMeta, boardSend, bondData, bondList, chatSigns, crimesNow, knowledgeNow, opinionsNow, pronounsFor, secretsNow } from '../app/replies.js';
import { COVERS, CRIME_KINDS, CRIME_STATES, ENDS, HER, LOOKS, VIEWS, crimeLabel, crimeView } from '../engine/crimes.js';
import { effectiveChat } from '../engine/ledger.js';
import { LEAD_SPAN, authorTurn } from '../engine/prompt.js';
import { settings } from '../app/settings.js';
import { cardReadBlock } from '../app/card-read.js';
import { KEY, ctx, run, ui } from '../app/state.js';
import { cleanBoardMeta, latestBoard } from '../engine/board.js';
import { computeBond } from '../engine/bond.js';
import { DIALS, stepOf } from '../engine/dials.js';
import { BY_ID, CATEGORIES, MERGED_SEARCH_NAMES, MOODS, RECIPES, STORY_RECIPES, isAuthor, sectionOf } from '../data/catalogue.js';
import { KNOWLEDGE_MODES, activeMoods, cleanScope, knowledgeEntry } from '../engine/state.js';
import { escapeHtml as esc, shortName } from '../engine/util.js';
import { secretList } from '../engine/secrets.js';
import { typePairsAll } from '../engine/typepairs.js';
import { level } from '../engine/strength.js';
import { MOOD_PACE } from '../engine/moodpace.js';
import { courseNote, fmtTokens, inventoryView, row, tagLabel, turnRow } from './rows.js';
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
                ${['known', 'suspected'].includes(entry.mode) ? `<input type="text" maxlength="120" data-knowledge-source="${m.id}" aria-label="Source for ${esc(m.label)}" placeholder="How they learned it (optional)" value="${esc(entry.source)}">` : ''}</div>`;
        }).join('') : '<p class="mw-fine">Nothing on yet.</p>'}
        <p class="mw-fine" data-filter-empty="knowledge" hidden>No matching active traits or moods.</p>
        </details>`;
}
const SECTION_LABEL = { mood: 'moodlets', trait: 'traits', psyche: 'mind settings', intimacy: 'intimacy', turn: 'turn-ons', state: 'facts', story: 'story settings' };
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
            : Object.entries(Object.groupBy(list, r => r[5])).map(([sub, subRows]) => `<div class="mw-sub"><h5 class="mw-subhead">${esc(sub)}</h5>${subRows.map(([id]) => turnRow(TURN_BY_ID[id], state)).join('')}</div>`).join('');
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
export const SCOPES = [['mood', '\u2726', 'Moodlets'], ['body', '\u271a', 'Body'], ['trait', '\u2742', 'Traits'], ['wants', '\u2606', 'Wants']];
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
function profileCard(state, ch) {
    const vs = ui.who === 'user' ? [getState(ch), shortName(ch.name)] : [getUserState(), shortName(playerName())];
    const gap = vs[0]?.enabled ? compareProfiles(state, vs[0]) : '';
    const core = (state.core ?? []).map(id => BY_ID[id]).filter(m => m && state.moods[m.id] > 0);
    const beliefs = (state.beliefs ?? []).map(id => BY_ID[id]).filter(m => m && state.moods[m.id] > 0);
    return `<section class="mw-profile" data-anchor="profile"><div class="mw-profile-head"><h4>Profile</h4><small>age and height always go; the rest when it fits</small></div>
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
        ${genderRow(ch)}
        ${orientRow(state)}
        ${sizeRow(state, ch)}
        <div class="mw-profile-favs"><span class="mw-profile-sub">Likes and dislikes <small>sent when the scene comes near them</small></span>
            <div class="mw-profile-grid">${FAVS.map(([k, label, hint]) => `<label class="mw-pf${wideFav(k) || k === 'style' ? ' mw-pf-wide' : ''}"><span>${esc(label.replace('Favourite ', ''))}</span><input type="text" data-fav="${k}" maxlength="${wideFav(k) ? 160 : 60}" enterkeyhint="done" placeholder="${esc(hint)}" value="${esc(state.favs?.[k] ?? '')}"></label>`).join('')}</div></div>
        <div class="mw-profile-voice"><span class="mw-profile-sub">Their words <small>sent every reply</small></span>
            <label class="mw-pf mw-pf-wide"><span>Pet names for ${esc(vs[1])}</span><textarea data-words="petNames" rows="2" maxlength="400" placeholder="doll, little lamb, sweetheart">${esc(state.petNames ?? '')}</textarea></label>
            <label class="mw-pf mw-pf-wide"><span>Catchphrases <small>one per line</small></span><textarea data-words="sayings" rows="3" maxlength="400" placeholder="Now, now.&#10;You'll do as you're told, won't you?">${esc(state.sayings ?? '')}</textarea></label>
            ${ui.who === 'char' ? `<label class="mw-pf mw-pf-wide"><span>How ${esc(shortName(subjectName()))} talks <small>sent near the end, so it holds in long chats</small></span><textarea data-words="speech" rows="4" maxlength="1200" placeholder="Short sentences, never raises their voice, art-school words, dry jokes, goes quiet when angry...">${esc(state.speech ?? '')}</textarea></label>
            <label class="mw-pf mw-pf-wide"><span>Example lines <small>one per line, for the sound only, never reused</small></span><textarea data-words="speechLines" rows="5" maxlength="800" placeholder="A few of their real lines from different moods: calm, cold, soft.">${esc(state.speechLines ?? '')}</textarea></label>` : ''}</div>
        ${familyBlock(state)}
        ${secretBlock(state, ch, vs[1])}
        ${crimeBlock(state, ch)}
        ${ui.who === 'char' ? opinionRow(ch) : ''}
        <div class="mw-profile-core"><span>Core</span>${core.length ? core.map(m => `<button type="button" class="mw-core-chip" data-tab="trait" style="--mw-accent:${m.color}">\u2605 ${esc(m.label)}</button>`).join('') : '<button type="button" class="mw-core-chip is-empty" data-tab="trait">\u2605 Star up to three traits</button>'}</div>
        <div class="mw-profile-core"><span>Beliefs</span>${beliefs.length ? beliefs.map(m => `<button type="button" class="mw-core-chip" data-tab="trait" style="--mw-accent:${m.color}">\u2726 ${esc(m.label)}</button>`).join('') : '<button type="button" class="mw-core-chip is-empty" data-tab="trait">\u2726 Star up to three in Morals &amp; views or Alignment</button>'}</div>
        ${gap ? `<p class="mw-profile-vs">${esc(shortName(subjectName()))} is ${esc(gap)} than ${esc(vs[1])}.</p>` : ''}
    </section>`;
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
function crimeBlock(state, ch) {
    if (!['char', 'user'].includes(ui.who) || settings().crimes === false) return '';
    const cr = crimesNow(ch, effectiveChat(ctx().chat ?? [])); if (!cr) return '';
    const you = shortName(playerName()), them = shortName(ch.name);
    if (ui.who === 'user') {
        const mine = cr.crimes.filter(c => c.her !== 'unaware');
        return mine.length ? `<div class="mw-profile-voice mw-crimes"><span class="mw-profile-sub">${esc(them)}\u2019s crimes ${esc(you)} is part of <small>set on ${esc(them)}\u2019s profile</small></span>
            ${mine.map(c => `<p class="mw-crime-mini"><b>${esc(crimeLabel(c.kind))}</b> ${esc(c.what)} <small>${esc(HER.find(h => h[0] === c.her)?.[1] ?? '')} \u00b7 ${esc(CRIME_STATES.find(s => s[0] === c.state)?.[1] ?? '')}</small></p>`).join('')}</div>` : '';
    }
    const h = cr.heat, lit = Math.round(h.value / 10), stars = Array.from({ length: 10 }, (_, i) => `<i class="${i < lit ? 'is-lit' : ''}${i >= 8 ? ' is-edge' : ''}"></i>`).join('');
    const chips = (c, field, list) => `<div class="mw-secret-chips" role="group">${list.map(([k, label]) => `<button type="button" class="mw-chip-btn" data-crime-set="${c.key}" data-crime-field="${field}" data-crime-value="${k}" aria-pressed="${c[field] === k}">${esc(label)}</button>`).join('')}</div>`;
    const rows = cr.crimes.map(c => `<details class="mw-crime"><summary><b>${esc(crimeLabel(c.kind))}</b> ${esc(c.what)}<small>${esc(LOOKS.find(l => l[0] === c.look)?.[1] ?? '')} \u00b7 ${esc(CRIME_STATES.find(s => s[0] === c.state)?.[1] ?? '')}${c.her !== 'unaware' ? ` \u00b7 ${esc(you)} ${esc(c.her)}` : ''}${c.by === 'story' ? ' \u00b7 logged by the story' : ''}</small></summary>
        <span class="mw-crime-q">Who would come looking</span>${chips(c, 'look', LOOKS)}<span class="mw-crime-q">Loose ends</span>${chips(c, 'ends', ENDS)}
        <span class="mw-crime-q">${esc(you)}</span>${chips(c, 'her', HER)}<span class="mw-crime-q">Where it stands</span>${chips(c, 'state', CRIME_STATES)}
        <span class="mw-crime-q">How ${esc(them)} sees this one${c.view === 'auto' ? ` <small>now: ${esc(VIEWS.find(v => v[0] === crimeView(state, c))[1].toLowerCase())}</small>` : ''}</span>${chips(c, 'view', VIEWS)}
        ${c.by === 'story' ? `<button type="button" class="mw-chip-btn" data-crime-set="${c.key}" data-crime-field="gone" data-crime-value="1">\u2715 Not a crime, drop it</button>` : `<button type="button" class="mw-chip-btn" data-crime-remove="${c.line}">\u2715 Remove this crime</button>`}</details>`).join('');
    return `<details class="mw-profile-voice mw-crimes"${cr.crimes.length ? ' open' : ''}><summary><span class="mw-profile-sub">Crimes <small>${cr.crimes.length ? `${cr.crimes.length} \u00b7 heat: ${esc(h.word)}` : 'none yet \u00b7 the story logs them'}</small></span></summary>
        ${cr.crimes.length ? `<div class="mw-stress-stars" role="img" aria-label="Heat ${h.value} of 100">${stars}</div><p class="mw-fine">${h.level ? `Sent as ${h.level >= 2 ? 'real heat: covering tracks, alibis, watching who asks' : 'care: keeping the story straight'}.` : 'Quiet: nothing is sent unless the scene comes near a crime.'} No dice: nobody is caught unless the story writes it or you tap Caught.</p>` : ''}
        <span class="mw-crime-q">Who has ${esc(them)}\u2019s back</span><div class="mw-secret-chips" role="group">${COVERS.map(([k, label]) => `<button type="button" class="mw-chip-btn" data-crime-cover="${k}" aria-pressed="${(state.crimeCover ?? 'none') === k}">${label}</button>`).join('')}</div>
        <span class="mw-crime-q">How ${esc(them)} sees crimes in general${(state.crimeView ?? 'auto') === 'auto' ? ` <small>now: ${esc(VIEWS.find(v => v[0] === crimeView(state))[1].toLowerCase())}</small>` : ''}</span><div class="mw-secret-chips" role="group">${VIEWS.map(([k, label]) => `<button type="button" class="mw-chip-btn" data-crime-view="${k}" aria-pressed="${(state.crimeView ?? 'auto') === k}">${esc(label)}</button>`).join('')}</div>
        <p class="mw-fine">Worth it: a cause, an obsession or their art justifies it, so it barely weighs on them (a third of the stress). Sees nothing wrong: no stress from it at all. Knows it\u2019s wrong: the full weight, more with a conscience. Each crime\u2019s card can differ (drug dealing just business, murder not). Money crimes are business by default for dealers, con artists and the ruthlessly ambitious.</p>
        <p class="mw-fine">Strong: an institution, money or the times protect them, so heat stays low and cools fast. Skills (Lying, Stealth, Covering tracks\u2026) and traits (methodical, cunning, charming; or impulsive, reckless) count too.</p>
        ${rows}
        <details class="mw-crime-add"><summary>\uff0b Add a crime</summary>
            <label class="mw-pf"><span>What kind</span><select data-crime-new="kind">${CRIME_KINDS.map(([k, label]) => `<option value="${k}">${esc(label)}</option>`).join('')}<option value="other">Something else</option></select></label>
            <label class="mw-pf"><span>What happened</span><input type="text" data-crime-new="what" maxlength="80" placeholder="in a few words"></label>
            <label class="mw-pf"><span>Victim, if any</span><input type="text" data-crime-new="victim" maxlength="60" placeholder="name or who they were"></label>
            <div class="mw-pf"><span>Who would come looking</span><div class="mw-secret-chips" role="group" data-crime-new="look">${LOOKS.map(([k, label]) => `<button type="button" class="mw-chip-btn" data-crime-pick="${k}" aria-pressed="${k === 'someone'}">${esc(label)}</button>`).join('')}</div></div>
            <div class="mw-pf"><span>Loose ends</span><div class="mw-secret-chips" role="group" data-crime-new="ends">${ENDS.map(([k, label]) => `<button type="button" class="mw-chip-btn" data-crime-pick="${k}" aria-pressed="${k === 'loose'}">${esc(label)}</button>`).join('')}</div></div>
            <div class="mw-pf"><span>${esc(you)}</span><div class="mw-secret-chips" role="group" data-crime-new="her">${HER.map(([k, label]) => `<button type="button" class="mw-chip-btn" data-crime-pick="${k}" aria-pressed="${k === 'unaware'}">${esc(label)}</button>`).join('')}</div></div>
            <button type="button" class="mw-chip-btn mw-crime-add-btn" data-action="crime-add">Add this crime</button>
        </details></details>`;
}
// 2.4.0: one box per secret with \uff0b for another, a dropdown for whether the other one knows, and a fold for who else
// knows it (cast members, or any name typed in). Whoever's in the scene and isn't listed is who it's kept from.
const SECRET_PICKS = [['hidden', 'No'], ['suspected', 'Suspects'], ['known', 'Knows'], ['out', 'Everyone']];
function secretBlock(state, ch, other) {
    if (!['char', 'user'].includes(ui.who) || settings().secrets === false) return '';
    const sec = secretsNow(ch, effectiveChat(ctx().chat ?? [])), list = (sec ? ui.who === 'char' ? sec.mine : sec.yours : null) ?? secretList(state).map(x => ({ ...x, state: 'hidden', by: '', knows: state.secretWho?.[x.key] ?? [] }));
    const cast = getCast(ch).map(p => p.name).filter(Boolean), them = shortName(other);
    const row = (x, i) => {
        const names = [...new Set([...cast, ...x.knows])];
        const whoChips = names.map(nm => `<button type="button" class="mw-chip-btn" data-secret-who="${x.key}" data-secret-name="${esc(nm)}" aria-pressed="${x.knows.includes(nm)}">${esc(nm)}</button>`).join('');
        return `<div class="mw-secret">
            <div class="mw-secret-top"><textarea data-secret-line="${i}" rows="2" maxlength="160" aria-label="Secret ${i + 1}">${esc(x.text)}</textarea><button type="button" class="mw-fam-del" data-secret-del="${i}" aria-label="Remove this secret">\u2715</button></div>
            <label class="mw-secret-pick"><span>Does ${esc(them)} know?</span><select data-secret-pick="${x.key}">${SECRET_PICKS.map(([k, label]) => `<option value="${k}"${x.state === k || (k === 'known' && x.state === 'used') ? ' selected' : ''}>${label}${k === 'known' && x.state === 'used' ? ' (used)' : ''}</option>`).join('')}</select>${x.by === 'story' ? '<small>moved by the story</small>' : ''}</label>
            <details class="mw-secret-who"><summary>Who else knows <b>${x.knows.length ? esc(x.knows.join(', ')) : 'nobody'}</b></summary>
                <div class="mw-secret-chips" role="group" aria-label="Who else knows">${whoChips}</div>
                <input type="text" data-secret-who-new="${x.key}" maxlength="40" enterkeyhint="done" placeholder="Add someone by name" aria-label="Add someone who knows"></details>
        </div>`;
    };
    const draft = ui.secretDraft || !list.length ? `<div class="mw-secret"><div class="mw-secret-top"><textarea data-secret-line="new" rows="2" maxlength="160" placeholder="${list.length ? 'Another secret' : 'Having an affair with his secretary'}" aria-label="New secret"></textarea></div></div>` : '';
    return `<div class="mw-profile-voice mw-secrets"><span class="mw-profile-sub">Secrets <small>${esc(them)} knowing gives them a hook; anyone in the scene who isn\u2019t listed is who it\u2019s kept from</small></span>
        ${list.map(row).join('')}${draft}${list.length && list.length < 6 && !ui.secretDraft ? '<button type="button" class="mw-fam-add" data-action="secret-add">\uff0b Add a secret</button>' : ''}</div>`;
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
    const g = ch ? pronounsFor(ch, bondData(ch))[ui.who === 'user' ? 'u' : 'n'] : '', which = [...(g === 'he' || g === 'she' ? [g] : ['he', 'she']), 'hands'];
    return `<div class="mw-profile-size"><span class="mw-profile-sub">Sizes <small>penis and bust only in intimate moments; hands only when hands are in play</small></span>${which.map(k => { const [label, rows] = SIZES[k];
        return `<div class="mw-size-row" role="group" aria-label="${label}"><span>${label}</span>${rows.map(m => `<button type="button" class="mw-size-chip" data-size="${m.id}" aria-pressed="${state.moods[m.id] > 0}">${esc(m.label.replace(/ (penis|breasts|hands)$/, ''))}</button>`).join('')}</div>`; }).join('')}</div>`;
}
// The Facts tab (and the bottom of your You tab).
export function factsContent(state, ch, active) {
    const facts = active.filter(m => m.kind === 'state' && sectionOf(m) === 'state'), now = facts.filter(m => NOW_CATEGORIES.has(m.category)), who = facts.filter(m => !NOW_CATEGORIES.has(m.category));
    const chip = m => { const note = courseNote(state, m.id), why = ui.why?.get(m.id) ?? '';
        return `<button data-jump="${m.id}" class="mw-chip mw-fact-chip" style="--mw-accent:${m.color}" title="${esc(why || `Adjust ${m.label}`)}"><span>${state.pins[m.id] ? '\u25c6 ' : ''}${esc(tagLabel(m))}${note ? `<small>${esc(note)}</small>` : ''}</span><b>${state.moods[m.id]}</b><i style="width:${state.moods[m.id]}%"></i></button>`; };
    const onHere = facts.length;
    return `${profileCard(state, ch)}
    <div class="mw-summary mw-facts-summary mw-hero" data-chapter="state"><i class="mw-hero-art" aria-hidden="true"></i><div class="mw-section-label">Facts<span>${onHere} on${onHere ? ` \u00b7 <button class="mw-clear" data-action="clear" title="Turn off the facts, pins too. Other tabs stay as they are">Clear facts</button>` : ''}</span></div>
        ${now.length ? `<div class="mw-fact-row"><small>Right now</small><div class="mw-chips">${now.map(chip).join('')}</div></div>` : ''}
        ${who.length ? `<div class="mw-fact-row"><small>Who they are</small><div class="mw-chips">${who.map(chip).join('')}</div></div>` : ''}
        ${!onHere ? `<p class="mw-fine">Nothing yet. Right now facts wear off or change as the story goes; the rest stay.</p>` : ''}</div>
    ${catalogueBlock(state, 'state', ch, ui.who === 'story' ? 'the story' : subjectName())}
    ${inventoryView(state, ch)}`;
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
    if (face && ui.traitFace === 'shows') return face + maskView(state);
    const shown = kind === 'turn' ? [] : active.filter(m => sectionOf(m) === kind && m.category !== 'relationship');
    const turnsSet = kind === 'turn' ? Object.entries(state.prefs ?? {}).filter(([id, v]) => v && TURN_BY_ID[id]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) : [];
    const whose = ui.who === 'story' ? 'the story' : subjectName();
    const heading = { mood: 'Feeling now', trait: 'Traits', psyche: 'Mind', intimacy: 'Intimacy', turn: 'Turn-ons & turn-offs', state: 'Facts', story: 'Story' }[kind];
    const empty = { mood: `No feelings set. ${ui.who === 'char' ? 'The story moves them as it goes, or add some below.' : 'Add some below.'}`, trait: 'No traits yet. Add who they are underneath, kind or cruel.', psyche: 'Nothing in the mind yet: fears, defences, the way they think.', intimacy: 'Nothing set. These lead only in intimate scenes.', turn: 'No turn-ons or turn-offs yet.', state: 'Nothing yet.', story: 'Nothing set for this chat yet: genre, authors, tone and rules all live here.' }[kind];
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
        : kind === 'turn' ? 'Lit \u2727 means the last reply touched it.'
        : ui.who === 'user' && ['mood', 'trait', 'psyche', 'intimacy'].includes(kind) ? `${esc(ch.name)} reacts to these but never writes for you. Choose what ${esc(ch.name)} knows below.`
        : kind === 'psyche' ? 'Clear and stronger ones go with every reply; fainter ones only when the scene touches them. Star \u2605 one to send it every reply. Some can lean healthier or darker.' : '';
    return `${face}<div class="mw-summary mw-hero" data-chapter="${kind}"><i class="mw-hero-art" aria-hidden="true"></i><div class="mw-section-label">${shown.length || turnsSet.length ? heading : HERO_EMPTY[kind] ?? heading}<span>${shown.length + turnsSet.length} on${onHere ? ` \u00b7 <button class="mw-clear" data-action="clear" title="Turn off this tab\u2019s ${what}, pins too. Other tabs stay as they are">Clear ${what}</button>` : ''}</span></div>
        ${groupedChips(shown, turnsSet, chipOf) ?? `<div class="mw-chips">${chips || `<p class="mw-hero-empty">${empty}</p>`}${undo}</div>`}${undo && shown.length + turnsSet.length > CHIP_FOLD ? `<div class="mw-chips">${undo}</div>` : ''}
        ${kind === 'turn' && ui.who === 'char' ? reactiveBlock(state, ch) : ''}
        ${kind === 'turn' ? signsBlock(ch) : ''}
        ${sparks.length ? `<div class="mw-sparks"><small>Lit lately</small>${sparks.map(x => `<span class="mw-spark ${x.off ? 'is-off' : ''} ${x.fresh ? 'is-fresh' : ''}">${x.off ? '\u2715' : '\u2727'} ${esc(x.text)}</span>`).join('')}</div>` : ''}
        ${kind === 'mood' && state.reason ? `<div class="mw-observation">\u2727 ${esc(state.reason)}<small>Last scene read \u00b7 ${esc(new Date(state.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</small></div>` : ''}</div>
    ${kind === 'mood' && ui.who === 'char' ? storyMoodBlock(state, ch) : ''}
    ${kind === 'mood' ? readerBlock(state) : ''}
    ${explainer ? `<p class="mw-explainer">${explainer}</p>` : ''}
    ${kind === 'trait' ? typesBlock(state, ch) : ''}
    ${kind === 'story' ? dialBlock(state) : ''}
    ${kind === 'story' ? voicesBlock(state) : ''}
    ${kind === 'story' ? blendsBlock(state, ch) : ''}
    ${kind === 'story' ? eraBlock(state) : ''}
    ${['mood', 'trait', 'psyche', 'intimacy'].includes(kind) && ui.who === 'user' ? knowledgePanel(state, ch) : ''}${kind === 'turn' && ui.who === 'user' ? turnKnowledgeRows(state, ch, knowledgeNow(ch)) : ''}
    ${catalogueBlock(state, kind, ch, whose)}`;
}
// The story's dials (2.0): one tap each for how wild it runs, how much can go wrong, who drives it and how it
// ends up, instead of hunting rows to switch on. The last three own their rows (engine/dials.js).
const dialRow = (title, steps, at, attr) => `<div class="mw-dial-one"><div class="mw-dial-head"><b>${title}</b><small>${steps[at][2]}</small></div>
    <div class="mw-dial-row" role="radiogroup" aria-label="${title}" style="--mw-steps:${steps.length}">${steps.map(([icon, label], i) => `<button type="button" role="radio" ${attr}="${i}" aria-checked="${i === at}" class="${i === at ? 'is-on' : ''}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}</div></div>`;
// 2.0.40: folded into one line (what each dial is on now) so the Story tab scrolls quicker; a tap opens it, and it
// stays open or shut as you left it.
function dialBlock(state) {
    const now = DIALS.map(d => d.steps[stepOf(state, d.key)]?.[1]).filter(Boolean).join(' \u00b7 ');
    return `<details class="mw-dial-fold" data-dial-fold${settings().dialsOpen ? ' open' : ''}><summary><b>How the story runs</b><small>${esc(now)}</small></summary>
    <div class="mw-dial">${DIALS.map(d => dialRow(d.title, d.steps, stepOf(state, d.key), d.key === 'turns' ? 'data-story-dial' : `data-story-dials="${d.key}" data-step`)).join('')}</div></details>`;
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
// Who writes what, at a glance, once any author is on: narration, dialogue, or both.
function voicesBlock(state) {
    const on = MOODS.filter(m => m.books && state.moods[m.id] > 0).sort((a, b) => state.moods[b.id] - state.moods[a.id]);
    if (!on.length) return '';
    const of = role => on.filter(m => (state.authorRole?.[m.id] ?? '') === role).map(m => esc(m.label)).join(', ');
    const parts = [['Narration', of('narration')], ['Dialogue', of('dialogue')], ['Both', of('')]].filter(([, names]) => names);
    // 2.0.42: with three or more, one leads at a time; say who, and roughly when it moves on.
    const seed = effectiveChat(ctx().chat ?? []).length, turn = authorTurn(on, state.moods, seed);
    const left = turn ? Math.max(1, Math.ceil((LEAD_SPAN - seed % LEAD_SPAN) / 2)) : 0;
    const lead = turn ? `<span><b>Leading now:</b> ${esc(turn.lead.label)}, with touches of ${turn.touches.map(m => esc(m.label)).join(' and ')} \u00b7 next change in about ${left} ${left === 1 ? 'reply' : 'replies'}</span>` : '';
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
        ${on ? `<div class="mw-storymood-row"><label>Speed<select data-pace aria-label="How fast everything moves: feelings, Bonds meters and desire">${Object.entries(MOOD_PACE).map(([k, v]) => `<option value="${k}" ${MOOD_PACE[k] === pace ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
            <label class="mw-toggle"><input type="checkbox" data-mood-fade ${fade ? 'checked' : ''}> Fade</label></div>
        ${on ? '<p class="mw-fine mw-storymood-link">Speed sets the pace for feelings, relationship meters and desire.</p>' : ''}
        <label class="mw-storymood-which">Which feelings<select data-mood-scope aria-label="Which feelings the story can set">
            <option value="any" ${state.moodScope !== 'list' ? 'selected' : ''}>Any of the ${FEELINGS_COUNT} moods</option>
            <option value="list" ${state.moodScope === 'list' ? 'selected' : ''}>Only ${esc(ch.name)}\u2019s list (${listedFeelings(state).length})</option></select></label>
        ${state.moodScope === 'list' ? `<p class="mw-fine">The story can only move feelings on this list. Add more from the list below.</p>` : ''}
        <p class="mw-fine">${esc(pace.label)}, ${esc(pace.hint)}: up to ${moves.step} a reply.${fade ? ` A feeling nobody mentions for ${moves.after} repl${moves.after === 1 ? 'y' : 'ies'} loses ${moves.fade} a reply after that.` : ' Feelings stay until the story turns them down.'} Pinned \u25c6 ones never move.${moves.temper ? ` ${esc(moves.temper.slice(0, 2).map(id => BY_ID[id].label).join(' and '))} ${moves.temper.length > 1 ? 'shift' : 'shifts'} this: ${moves.swings > 0.2 ? 'feelings swing harder and let go sooner' : moves.swings < -0.2 ? 'feelings move less and hold on longer' : 'feelings hang on longer'}.` : ''}${moves.low?.length ? ` Low ${esc(moves.low.join(' and '))} make${moves.low.length > 1 ? '' : 's'} them quicker to flare.` : ''}</p>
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
    return `<details class="mw-caught mw-breaker" data-caught="lately" open><summary><b>\u2702 Caught lately</b> <small>${n ? `${n} habit${n === 1 ? '' : 's'} in the last replies` : 'nothing caught'}</small></summary>
        <p class="mw-fine">Moodweaver reads the last five replies. A caught habit gets its full rule and these quotes sent with the next reply until it stops.</p>
        ${pb && state?.moods ? `<div class="mw-breaker-row">${row(pb, { ...state, pins: state.pins ?? {}, moods: { ...state.moods, pattern_breaker: state.moods.pattern_breaker ?? 0 } })}</div>` : ''}${list}</details>`;
}
