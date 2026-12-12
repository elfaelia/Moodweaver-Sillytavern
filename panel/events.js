// What happens when you type, tap or change something in the panel.
import { stepFeeling, toggleFeeling, whoKey } from './v2/now.js';
import { feelings, setFeeling } from '../app/model.js';
import { liveState } from '../app/v5/view.js';
import { setDiscovery, setSendMode5 } from '../app/v5/discover.js';
import { setLinkOff } from '../app/v5/weave.js';
import { keepMoment, refreshStars } from '../app/v5/keep.js';
import { freeDial, stepDial, toggleDial } from './v2/dyn.js';
import { answerReading, confirmPossible } from '../app/model.js';
import { cleanVoice } from '../engine/voice.js';
import { currentPeer, ensureRelation, getCast, getKnowledge, getPair, getState, getStoryState, getUserState, keyForTarget, loadCastDefault, members, pairId, peers, persist, personKeyOfSubject, playerName, relationshipList, resolveRelationName, saveCastDefault, selectedCast, selectedRelation, subjectName, swapTarget, target, validRelationName, viewState } from '../app/chat.js';
import { isV5 } from '../app/v5/engine.js';
import { tapBar5, tagFeel5 } from '../app/v5/meters5.js';
import { setLaunch } from '../app/launcher.js';
import { switchWriter } from '../app/writer.js';
import { syncPrompt } from '../app/note.js';
import { leaveOut } from '../app/storylog.js';
import { analyse, cancelAnalysis, readBond } from '../app/reader.js';
import { arcNow, boardMemoryCount, bondAxes, bondData, bondList, bondOverlaps, editBoard, editBond, feedsMeters, liveChat, liveFor, moodTarget, reconcile, pronounsFor, untouchedMemory, userRelation } from '../app/replies.js';
import { setCharSystem, settings } from '../app/settings.js';
import { applyCard, readCard } from '../app/card-read.js';
import { applyDirect, directScene } from '../app/direct.js';
import { loadLoreBook, loreFeelings, loreFor, loreGroupMembers, loreGroups, setLoreKind, toggleLoreKind } from '../app/lore.js';
import { castLoreNames, castLoreText, filterCastLore } from './v2/castlore.js';
import { forget, holdingNormal, keepChange, pin, setHoldNormal, softenChange, undoChange, unforget, unpin } from '../app/model.js';
import { KEY, ctx, newId, put, run, ui } from '../app/state.js';
import { ageNow, cleanProfile5, dayOfDate } from '../engine/v5/profile.js';
import { EDIT_FIELDS, NO_BOARD, latestBoard, liveBoard, needWord } from '../engine/board.js';
import { cleanDesire, computeBond, dynamicRows, paceOf, setDesire, setMeter } from '../engine/bond.js';
import { groupOf, pickResults } from './dynamics-tab.js';
import { filterMask } from './mask.js';
import { addCastMember, castName, newCastId } from '../engine/cast.js';
import { BY_ID, MOODS, RECIPES, STORY_RECIPES, sectionOf } from '../data/catalogue.js';
import { DIFF_KEYS, DIFF_PRESETS, dialsFromMoods } from '../engine/dials.js';
import { BELIEF_MAX, CORE_MAX, MASK_MAX, WANT_KINDS, cleanProse, clearOpposites, cleanBeliefs, cleanCore, cleanMask, cleanScope, cleanWants, freshState, knowledgeEntry } from '../engine/state.js';
import { clamp, shortName } from '../engine/util.js';
import { level } from '../engine/strength.js';
import { effectiveChat, untrack } from '../engine/ledger.js';
import { MORE_PRESETS, cleanMore, setMore } from '../engine/meters.js';
import { applyStart, applyStartSide, setDial } from '../engine/starts.js';
import { computeSides as sidesNow, stepLevel } from '../engine/sides.js';
import { MOOD_PACE } from '../engine/moodpace.js';
import { droppedIds } from '../engine/overlap.js';
import { clearPanelSearch, rememberGroupChoice } from './scroll-memory.js';
import { musicChange, musicClick, musicInput } from './music-tab.js';
import { findList } from './find.js';
import { changeState, fillLazy, filterLocalLists, filterRelationships, filterRows, render, renderPreview, renderSoon, renderStatus, stepRangeMoon, tapPill, tapRangeMoon, toggleNote } from './render.js';
import { turnFill, turnLevel } from './rows.js';
import { clearSection, lastMoodRec, tabKind, voiceResults } from './sections.js';
import { dockHere, dockOf, tabStep, tabsFor } from './header.js';
import { clearAllPins, clearEverything, pinCounts, pinWords, undoClear } from './settings-sheet.js';
import { filterSkills } from './skills-tab.js';
import { clocksNow } from '../app/story-threads.js';
import { loreOffers, saveOffer, skipOffer } from '../app/lore-save.js';
import { clockKey } from '../engine/clocks.js';
import { stringKey } from '../engine/strings.js';
import { shelfKey } from '../engine/milestones.js';
import { cleanSecrets, secretKey, secretList } from '../engine/secrets.js';
import { cleanCrimeSet, cleanCrimes } from '../engine/crimes.js';
import { cleanEvidence, cleanEvidenceSet } from '../engine/evidence.js';
import { BREAK_MAX, COPE_MAX, copesOf } from '../engine/stress.js';
import { lorePlaces } from '../app/lore.js';
const lorePlacesHas = v => lorePlaces().some(p => p.name === v);
import { settingFor } from '../engine/period.js';
import { browsedSet, periodChoice, periodFor, periodOff, periodWho, storyEra } from './period-tab.js';
import { filterPersonality } from './personality-tab.js';
import { cleanEnneagram, cleanPersonality } from '../engine/personality.js';
import { cleanCombos } from '../engine/reactive.js';
import { RELATIONSHIP_BY_ID, SHARED_BY_ID, cleanCompare, cloneRelationships, relationshipKey } from '../engine/relationships.js';
import { cleanPins, cleanSkillPace, cleanSkills } from '../engine/skills.js';
import { cleanMemories, newMemId, voiceIsMemory } from '../engine/memories.js';
import { clearRequestLog, clearStoppedRequest, stoppedRequestShort, stoppedRequestText } from '../app/request-log.js';
import { TURN_BY_ID, cleanAge, cleanFavs, cleanHeight, cleanInterests, cleanReligion, cleanWords, familyMembers, familyString } from '../engine/turns.js';

// A feeling ended by hand (lit before, 0 now) is remembered with the chat length, so the info board can't bring it
// back and the next replies are told it's gone. Setting it again by hand forgets that.
// Open the tab a row lives on and bring it into view (the chips at the top and Search every tab both use this).
function jumpTo(id) {
    clearPanelSearch(ui.panel, '.mw-search'); ui.search = ''; if (ui.who !== 'story') ui.tab = id.startsWith('turn:') ? 'turn' : sectionOf(BY_ID[id]); render(); fillLazy(ui.panel);
    const row = ui.panel.querySelector(`[data-mood="${CSS.escape(id)}"]`); if (!row) return;
    const category = row.closest('details'); if (category) category.open = true;
    row.scrollIntoView({ block: 'center', behavior: 'smooth' }); row.querySelector('input')?.focus({ preventScroll: true });
}
// 5.1.42: on Moodweaver 5 a feeling's dot in the catalogue sets it in the story's record (the saved value was thrown
// away by the live view, so the tap showed nothing). A fact the story put on can be taken off by hand: the time she
// did it is kept (cut), and the live view leaves that fact off until the story puts it on again later.
const isFeelingId = id => BY_ID[id]?.kind === 'mood' && sectionOf(BY_ID[id]) === 'mood';
async function moon5(button) {
    const ch = target(), id = button.dataset.moon; if (!ch || !isV5(ch) || ui.who === 'story' || !BY_ID[id]) return false;
    const v = Number(button.dataset.v) || 0, who5 = whoKey();
    if (isFeelingId(id)) {
        const now = feelings(ch, who5).find(f => f.id === id && (!f.about || f.folded))?.value ?? 0, next = v && level(now) === level(v) ? 0 : v;
        await setFeeling(ch, who5, id, next); render(); await syncPrompt(); return true;
    }
    if (BY_ID[id].kind !== 'state' || !['char', 'user'].includes(ui.who)) return false;
    const now = liveState(ui.who, ch)?.moods?.[id] ?? 0, next = v && level(now) === level(v) ? 0 : v;
    await changeState(s => { const was = s.moods[id] ?? 0; s.moods[id] = next; if (!s.loadout.includes(id)) s.loadout.push(id); s.cut ??= {}; if (next > 0) delete s.cut[id]; else if (now > 0) s.cut[id] = ctx().chat?.length ?? 0;
        if (next > 0 && !was && settings().factOpposites !== false) clearOpposites(s, id); });
    return true;
}
async function off5(id) {
    const ch = target(); if (!ch || !isV5(ch) || ui.who === 'story' || !BY_ID[id]) return false;
    if (isFeelingId(id)) { const who5 = whoKey(); for (const f of feelings(ch, who5).filter(x => x.id === id)) { await setFeeling(ch, who5, id, 0, f.about ?? ''); if (f.folded) await setFeeling(ch, who5, id, 0, ''); } render(); await syncPrompt(); return true; }
    if (BY_ID[id].kind !== 'state' || !['char', 'user'].includes(ui.who)) return false;
    const now = liveState(ui.who, ch)?.moods?.[id] ?? 0; if (!now) return false;
    await changeState(s => { s.moods[id] = 0; s.pins[id] = false; (s.cut ??= {})[id] = ctx().chat?.length ?? 0; });
    return true;
}
function markCut(s, id, was, next) {
    if (BY_ID[id]?.kind !== 'mood') return;
    s.cut ??= {};
    if (next > 0) delete s.cut[id];
    else if (was > 0) s.cut[id] = ctx().chat?.length ?? 0;
}
// The picker's search box, focused once it's drawn.
const focusPicker = () => requestAnimationFrame(() => { const box = ui.panel?.querySelector('[data-dyn-find]'); box?.focus({ preventScroll: true }); box?.closest('.mw-dyn-picker')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
const storyDay = () => dayOfDate(latestBoard(ctx().chat)?.board?.date);
export function onPanelInput(e) {
    if (musicInput(e, () => render())) return;
    if (e.target.hasAttribute('data-filter-list')) { filterLocalLists(); return; }
    if (e.target.hasAttribute('data-skill-search')) { filterSkills(); return; }
    if (e.target.dataset.voiceMoodSearch !== undefined) { const i = Number(e.target.dataset.voiceMoodSearch), box = ui.panel.querySelector(`[data-voice-results="${i}"]`);
        const taken = [...(e.target.closest('.mw-voice')?.querySelectorAll('[data-voice-mood-del]') ?? [])].map(b => b.dataset.voiceMoodDel.split(':')[1]);
        ui.voiceQuery = { i, q: e.target.value }; if (box) box.innerHTML = voiceResults(i, e.target.value, taken); return; }
    if (e.target.dataset.wantValue !== undefined || e.target.dataset.field === 'follow') {
        const v = Number(e.target.value), row = e.target.closest('.mw-mood');
        if (row) { put(row, 'output', `${v}%`); put(row, '[data-lvl]', level(v)); e.target.style.setProperty('--mw-fill', `${v}%`); }
        else { put(ui.panel, '[data-follow-out]', `${v}%`); e.target.style.setProperty('--mw-fill', `${(v - 10) / .9}%`); }
        return;
    }
    if (e.target.hasAttribute('data-find')) { ui.findText = e.target.value; const list = ui.panel.querySelector('[data-find-list]'); if (list) list.innerHTML = findList(ui.findText); return; }
    if (e.target.hasAttribute('data-mask-find')) { filterMask(ui.panel, e.target.value); return; }
    if (e.target.dataset.dynFind) { const box = ui.panel.querySelector(`[data-dyn-results="${e.target.dataset.dynFind}"]`); if (box) box.innerHTML = pickResults(e.target.dataset.dynFind, e.target.value); return; }
    if (e.target.hasAttribute('data-dyn-search')) {
        const q = e.target.value.trim().toLowerCase();
        ui.panel.querySelectorAll('.mw-dyn-flat [data-dyn-row]').forEach(r => { r.hidden = Boolean(q) && !r.dataset.dynRow.includes(q); });
        ui.panel.querySelectorAll('.mw-dyn-group').forEach(g => {
            let hits = 0;
            g.querySelectorAll('[data-dyn-row]').forEach(r => { const show = !q || r.dataset.dynRow.includes(q); r.hidden = !show; if (show) hits++; });
            g.hidden = Boolean(q) && !hits; if (q && hits) g.open = true;
        });
        return;
    }
    if (e.target.dataset.moreMeter) { const v = Number(e.target.value); e.target.style.setProperty('--mw-fill', `${e.target.dataset.two === '1' ? (v + 100) / 2 : v}%`); return; }
    if (e.target.dataset.desireBar) { e.target.style.setProperty('--mw-fill', `${e.target.value}%`); return; }
    if (e.target.dataset.bondMeter) {
        const key = e.target.dataset.bondMeter, v = Number(e.target.value);
        e.target.style.setProperty('--mw-fill', `${(v + 100) / 2}%`);
        const out = ui.panel.querySelector(`[data-bond-out="${key}"]`); if (out) out.textContent = v;
        return;
    }
    if (e.target.dataset.need) {
        const id = e.target.dataset.need, v = Number(e.target.value), word = id === 'horny' ? level(v) : needWord(v);
        const label = ui.panel.querySelector(`[data-need-word="${id}"]`); if (label) label.textContent = word;
        e.target.style.setProperty('--mw-fill', `${v}%`); e.target.setAttribute('aria-valuetext', word);
        e.target.closest('.mw-need')?.style.setProperty('--mw-need', v <= 15 ? '#e46a6a' : v <= 35 ? '#e79a5c' : v <= 65 ? '#dfc56c' : '#8fd18a');
        return;
    }
    if (['mw-type-search', 'mw-enneagram-search'].includes(e.target.id)) { filterPersonality(ui.panel); return; }
    if (e.target.dataset.personality === 'strength') {
        const v = Number(e.target.value), row = e.target.closest('.mw-mood');
        put(row, 'output', `${v}%`); put(row, '[data-lvl]', level(v));
        e.target.style.setProperty('--mw-fill', `${v}%`); e.target.setAttribute('aria-valuetext', `${v} percent, ${level(v)}`); return;
    }
    if (e.target.hasAttribute('data-cast-lore-q')) { filterCastLore(e.target); return; }
    if (e.target.hasAttribute('data-relation-search')) {
        filterRelationships(e.target.value); return;
    }
    if (e.target.dataset.turn !== undefined) {
        const v = Number(e.target.value), row = e.target.closest('.mw-mood');
        put(row, '[data-lvl]', turnLevel(v)); e.target.setAttribute('style', turnFill(v)); return;
    }
    if (e.target.dataset.pairSlider || e.target.dataset.compareSlider || e.target.dataset.mem !== undefined) {
        const value = Number(e.target.value), row = e.target.closest('.mw-mood');
        put(row, 'output', `${value}%`); put(row, '[data-lvl]', level(value));
        e.target.style.setProperty('--mw-fill', `${value}%`); return;
    }
    if (e.target.dataset.relSlider) {
        const value = Number(e.target.value);
        const row = e.target.closest('.mw-mood');
        put(row, 'output', `${value}%`); put(row, '[data-lvl]', level(value));
        e.target.style.setProperty('--mw-fill', `${value}%`); e.target.setAttribute('aria-valuetext', `${value} percent, ${level(value)}`); return;
    }
    if (e.target.matches('.mw-search')) { ui.search = e.target.value; filterRows(); return; }
    if (e.target.dataset.target === 'year') {
        const state = viewState(); if (!state) return;
        state.targets ??= {};
        state.targets.year = e.target.value.replace(/\s+/g, ' ').trim().slice(0, 20);
        void persist(state); void syncPrompt(); return;
    }
    if (['hate', 'compareA', 'compareB'].includes(e.target.dataset.target)) {
        const state = viewState(); if (!state) return;
        state.targets ??= {};
        state.targets[e.target.dataset.target] = castName(e.target.value);
        void persist(state); void syncPrompt(); return;
    }
    const sourceId = e.target.dataset.knowledgeSource;
    if (sourceId && ui.who === 'user' && (BY_ID[sourceId] || sourceId.startsWith('turn:') && TURN_BY_ID[sourceId.slice(5)] || ['personality', 'enneagram'].includes(sourceId))) {
        const knowledge = getKnowledge(target(), true);
        knowledge[sourceId] = knowledgeEntry({ ...knowledgeEntry(knowledge[sourceId]), source: e.target.value });
        // Keep the draft in metadata before any other control can redraw the panel.
        void persist(); void syncPrompt(); return;
    }
}
export function onPanelKeydown(e) {
    for (const [box, act] of [['data-clock-new', 'clock-add'], ['data-string-new', 'string-add'], ['data-shelf-new', 'shelf-add']]) if (e.key === 'Enter' && e.target.hasAttribute(box)) { e.preventDefault(); ui.panel.querySelector(`[data-action="${act}"]`)?.click(); }
    if (e.key === 'Enter' && !e.shiftKey && e.target.hasAttribute('data-past-new')) { e.preventDefault(); ui.panel.querySelector('[data-action="past-add"]')?.click(); }
    if (e.key === 'Enter' && e.target.hasAttribute('data-inv-new')) { e.preventDefault(); ui.panel.querySelector('[data-action="inv-add"]')?.click(); }
    if (e.key === 'Enter' && e.target.dataset.wantNew) { e.preventDefault(); ui.panel.querySelector(`[data-action="want-add"][data-kind="${e.target.dataset.wantNew}"]`)?.click(); }
    if (e.key === 'Enter' && (e.target.dataset.boardAdd || e.target.dataset.boardField)) { e.preventDefault(); e.target.blur(); }
}
export async function onPanelChange(e) {
    if (await musicChange(e, () => render())) return;
    const input = e.target;
    // The profile card on Facts (and your You tab).
    if (input.dataset.fav) { const k = input.dataset.fav, v = input.value; await changeState(s => { s.favs = cleanFavs({ ...s.favs, [k]: v }); }); return; }
    if (input.hasAttribute('data-crimes')) { const v = input.value; await changeState(s => { s.crimes = cleanCrimes(v); }); return; }
    // 3.13.0: chained crimes. "\uff0b then\u2026" on a crime adds what followed; on the new-crime form it adds a step to file with it.
    if (input.dataset.crimeChainAdd && input.value) { const k = input.dataset.crimeChainAdd, chain = [...(input.dataset.chain ? input.dataset.chain.split(',') : []), input.value];
        await changeState(s => { const set = cleanCrimeSet(s.crimeSet); set[k] = { ...(set[k] ?? {}), chain }; s.crimeSet = cleanCrimeSet(set); }); return; }
    if (input.hasAttribute('data-crime-then') && input.value) { const box = input.closest('[data-crime-new-chain]'), label = input.closest('.mw-doc-then');
        if (box && label && box.querySelectorAll('[data-new-step]').length < 5) { const b = document.createElement('button'); b.type = 'button'; b.className = 'mw-doc-step'; b.dataset.newStep = input.value;
            b.setAttribute('aria-label', `Take ${input.selectedOptions[0]?.textContent ?? ''} off`); b.textContent = `\u2192 ${input.selectedOptions[0]?.textContent ?? input.value} `; const x = document.createElement('i'); x.textContent = '\u2715'; x.setAttribute('aria-hidden', 'true'); b.append(x); box.insertBefore(b, label); }
        input.value = ''; return; }
    if (input.hasAttribute('data-secrets')) { const v = input.value; await changeState(s => { s.secrets = cleanSecrets(v); }); return; }
    // 2.4.0: one box per secret. Editing one moves its state and who-knows to the new wording.
    if (input.dataset.secretLine) { const i = input.dataset.secretLine, v = input.value.replace(/\s+/g, ' ').trim();
        if (i === 'new') ui.secretDraft = false;
        await changeState(s => { const lines = secretList(s).map(x => x.text);
            if (i === 'new') { if (v) lines.push(v); }
            else { const old = lines[Number(i)]; if (old == null) return; if (v) lines[Number(i)] = v; else lines.splice(Number(i), 1);
                const ok = secretKey(old), nk = v ? secretKey(v) : null;
                for (const f of ['secretSet', 'secretWho']) if (s[f]?.[ok] && ok !== nk) { const m = { ...s[f] }; if (nk) m[nk] = m[ok]; delete m[ok]; s[f] = m; } }
            s.secrets = cleanSecrets(lines.join('\n')); }); return; }
    if (input.dataset.secretPick) { const k = input.dataset.secretPick, state = input.value, at = Math.max(-1, (ctx().chat?.length ?? 0) - 1); await changeState(s => { s.secretSet = { ...(s.secretSet ?? {}), [k]: { state, pos: at } }; }); return; }
    if (input.dataset.secretWhoNew) { const k = input.dataset.secretWhoNew, v = input.value.replace(/[<>\n]/g, '').trim().slice(0, 40); if (!v) return;
        await changeState(s => { const list = s.secretWho?.[k] ?? []; if (!list.includes(v)) s.secretWho = { ...(s.secretWho ?? {}), [k]: [...list, v].slice(0, 6) }; }); return; }
    if (input.dataset.famField) { const [i, part] = input.dataset.famField.split(':'), v = input.value;
        await changeState(s => { const list = familyMembers(s); if (!list[i]) return; list[i][part] = v; s.family = familyString(list); }); return; }
    if (input.hasAttribute('data-place-new')) { const v = input.value.replace(/[<>\n:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); if (!v) return;
        await changeState(s => { s.places = [...new Set([...(s.places ?? []), v])].slice(0, 12); }); return; }
    if (input.dataset.evLine) { const i = input.dataset.evLine, v = input.value.replace(/\s+/g, ' ').trim();
        if (i === 'new') ui.evDraft = false;
        await changeState(s => { const list = cleanEvidence(s.evidence);
            if (i === 'new') { if (v) list.push({ t: v }); } else if (list[Number(i)]) { if (v) list[Number(i)].t = v; else list.splice(Number(i), 1); }
            s.evidence = cleanEvidence(list); }); return; }
    if (input.dataset.evPlaceNew) { const k = input.dataset.evPlaceNew, v = input.value.replace(/[<>\n:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); if (!v) return;
        await changeState(s => { s.places = [...new Set([...(s.places ?? []), v])].slice(0, 12); const set = cleanEvidenceSet(s.evidenceSet); set[k] = { ...(set[k] ?? {}), where: v }; s.evidenceSet = cleanEvidenceSet(set); }); return; }
    if (input.dataset.evField) { const [k, f] = input.dataset.evField.split(':'), v = input.value;
        await changeState(s => { const set = cleanEvidenceSet(s.evidenceSet); set[k] = { ...(set[k] ?? {}), [f]: v }; s.evidenceSet = cleanEvidenceSet(set); }); return; }
    if (input.dataset.crimeAccNew) { const k = input.dataset.crimeAccNew, nm = input.value.replace(/[<>\n]/g, '').trim().slice(0, 40); if (!nm) return;
        await changeState(s => { const set = cleanCrimeSet(s.crimeSet); set[k] = { ...(set[k] ?? {}), acc: { ...(set[k]?.acc ?? {}), [nm]: 'loyal' } }; s.crimeSet = cleanCrimeSet(set); }); return; }
    if (input.dataset.proseLine !== undefined) { const i = Number(input.dataset.proseLine), v = input.value.trim();
        await changeState(s => { const p = cleanProse(s.prose), list = [...p.list]; if (i < list.length) { if (v) list[i] = v; else list.splice(i, 1); } else if (v) list.push(v); s.prose = cleanProse({ ...p, list }); }); return; }
    if (input.dataset.proseSend !== undefined) { const v = input.value; await changeState(s => { s.prose = cleanProse({ ...cleanProse(s.prose), send: v }); }); return; }
    if (input.dataset.proseN !== undefined) { const v = Number(input.value); await changeState(s => { s.prose = cleanProse({ ...cleanProse(s.prose), n: v }); }); return; }
    if (input.dataset.voiceLine) { const i = input.dataset.voiceLine, v = input.value.replace(/\s+/g, ' ').trim();
        if (i === 'new') ui.voiceDraft = false;
        await changeState(s => { const list = cleanVoice(s.voice, s.speechLines);
            if (i === 'new') { if (v) list.push({ t: v, g: '', m: [] }); } else if (list[Number(i)]) { if (v) list[Number(i)].t = v; else list.splice(Number(i), 1); }
            s.voice = cleanVoice(list); }); return; }
    if (input.dataset.voiceWhen) { const i = Number(input.dataset.voiceWhen), v = input.value;
        ui.voiceSpecific = v === 'm' ? i : null;
        await changeState(s => { const list = cleanVoice(s.voice, s.speechLines); const x = list[i]; if (!x) return;
            if (v === 'm') x.g = ''; else { x.m = []; x.g = v.startsWith('g:') ? v.slice(2) : ''; } s.voice = cleanVoice(list); }); return; }
    if (input.dataset.voiceMoodAdd) { const i = Number(input.dataset.voiceMoodAdd), id = input.value; if (!id) return;
        await changeState(s => { const list = cleanVoice(s.voice, s.speechLines); const x = list[i]; if (!x || x.m.includes(id)) return; x.m.push(id); x.g = ''; s.voice = cleanVoice(list); }); return; }
    // 5.1.16 Memories page (panel/memories-tab.js).
    if (input.dataset.pastText || input.dataset.pastWords) { const id = input.dataset.pastText || input.dataset.pastWords, field = input.dataset.pastText ? 't' : 'w', v = input.value;
        await changeState(s => { const list = cleanMemories(s.memoryList, s.memories), m = list.find(x => x.id === id); if (!m) return; m[field] = v; if (field === 't' && !v.trim()) return; s.memoryList = cleanMemories(list); delete s.memories; }); return; }
    if (input.dataset.words) { const k = input.dataset.words, v = input.value; await changeState(s => { s[k] = cleanWords(v, k === 'speech' ? 1200 : k === 'speechLines' ? 800 : 400); }); return; }
    // 5: Faces for someone (panel/sections.js faces5Block).
    if (input.dataset.discRename !== undefined) { const name = String(input.value ?? '').trim().slice(0, 60); setDiscovery(target(), input.dataset.discRename, { name, state: 'kept' }).then(() => { syncPrompt(); render(); }); return; }
    if (input.dataset.f5To !== undefined || input.dataset.f5 !== undefined) {
        const [i, field] = input.dataset.f5To !== undefined ? [Number(input.dataset.f5To), 'to'] : [Number(input.dataset.f5.split('.')[0]), input.dataset.f5.split('.')[1]];
        if (input.dataset.f5To !== undefined && input.value === '_type') { ui.f5Type = i; render(); return; }
        if (field === 'to' && input.dataset.f5 !== undefined && !input.value.trim()) return;
        ui.f5Type = null;
        await changeState(s => { const p = cleanProfile5(s.profile5); if (!p.faces[i]) return; p.faces[i] = { ...p.faces[i], [field]: input.value }; s.profile5 = cleanProfile5(p); }); return; }
    if (input.dataset.p5 !== undefined || input.dataset.p5Bmonth !== undefined || input.dataset.p5Bday !== undefined || input.dataset.p5CallWho !== undefined || input.dataset.p5CallWhotext !== undefined || input.dataset.p5CallName !== undefined) {
        const today = storyDay(), key = input.dataset.p5CallWho ?? input.dataset.p5CallWhotext ?? input.dataset.p5CallName;
        if (input.dataset.p5CallWho !== undefined && input.value === '_type') { ui.p5Type = key; render(); return; }
        // A new name row is a draft until it has both who and the name, so a half-filled row isn't lost on redraw.
        if (key === 'new') { const d = { ...(ui.p5Draft ?? { who: '', name: '' }) };
            if (input.dataset.p5CallName !== undefined) d.name = input.value.trim(); else d.who = input.value.trim();
            if (!(d.who && d.name)) { ui.p5Draft = d; if (input.dataset.p5CallWho !== undefined) ui.p5Type = null; return; }
            ui.p5Draft = null; ui.p5Type = null;
            await changeState(s => { const p = cleanProfile5(s.profile5); p.calls.push(d); s.profile5 = cleanProfile5(p); }); return; }
        await changeState(s => { const p = cleanProfile5(s.profile5);
            if (input.dataset.p5 !== undefined) { const [a, b] = input.dataset.p5.split('.'); const v = input.type === 'checkbox' ? input.checked : input.value; if (b) p[a] = { ...p[a], [b]: v }; else p[a] = v; }
            if (input.dataset.p5Bmonth !== undefined || input.dataset.p5Bday !== undefined) {
                const m = Number(ui.panel?.querySelector('[data-p5-bmonth]')?.value || 0), d = Math.min(31, Math.max(0, Number(ui.panel?.querySelector('[data-p5-bday]')?.value || 0)));
                // Fold any birthdays already passed into the age, then count from the story's today.
                const { age } = ageNow(s, today); if (age != null) s.age = age;
                p.birthday = m && d ? `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : ''; p.ageDay = today;
            }
            if (key !== undefined) { const i = Number(key), row = { ...p.calls[i] };
                if (input.dataset.p5CallName !== undefined) row.name = input.value; else row.who = input.value;
                p.calls[i] = row; }
            s.profile5 = cleanProfile5(p); });
        if (input.dataset.p5CallWhotext !== undefined) ui.p5Type = null;
        return; }
    if (input.dataset.profile) { const k = input.dataset.profile, v = input.value; await changeState(s => { if (k === 'age') s.profile5 = { ...cleanProfile5(s.profile5), ageDay: storyDay() }; s[k] = k === 'adult' ? input.checked : k === 'age' ? cleanAge(v) : k === 'height' ? cleanHeight(v) : k === 'religion' ? cleanReligion(v) : k === 'eyes' ? String(v ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30) : cleanInterests(v); }); return; }
    if (input.hasAttribute('data-skill-pace')) { await changeState(s => { s.skillPace = cleanSkillPace(input.value); }); return; }
    if (input.hasAttribute('data-skill-lookback')) { const c = ctx(); settings(); c.extensionSettings[KEY].skillLookback = Number(input.value) || 1; c.saveSettingsDebounced(); await syncPrompt(); render(); return; }
    if (input.dataset.launch === 'show') { setLaunch({ show: input.checked }); return; }
    if (input.dataset.launch === 'small') { setLaunch({ small: input.checked }); return; }
    if (input.dataset.need) { const id = input.dataset.need, v = Number(input.value); await editBoard(b => { b.needs[id] = v; }); return; }
    if (input.hasAttribute('data-board-send')) { await editBoard(b => { b.send = input.checked; }); return; }
    if (input.hasAttribute('data-board-horny')) { await editBoard(b => { b.includeHorny = input.checked; }); return; }
    if (input.dataset.bondMeter) { const key = input.dataset.bondMeter, v = Number(input.value); await editBond((b, list) => setMeter(b, key, v, list)); if (isV5(target())) await tapBar5(target(), key, v); return; }
    if (input.hasAttribute('data-bond-on')) { await editBond(b => { b.on = input.checked; }); return; }
    // The desire card.
    if (input.hasAttribute('data-mood-auto')) { await changeState(s => { s.moodAuto = input.checked; }); return; }
    if (input.hasAttribute('data-mood-fade')) { await changeState(s => { s.moodFade = input.checked; }); return; }
    if (input.hasAttribute('data-mood-scope')) { await changeState(s => { s.moodScope = input.value === 'list' ? 'list' : 'any'; }); return; }
    // One pace per character (Moods card or Bonds tab): feelings, meters and desire all follow it.
    if (input.dataset.clockMode) { const mode = ['ask', 'auto', 'off'].includes(input.value) ? input.value : 'ask'; await editClock(input.dataset.clockMode, c => { c.mode = mode; }); return; }
    if (input.hasAttribute('data-sides-mode')) { await editBond(b => { b.sides = { ...(b.sides ?? {}), user: input.value === 'steer' ? 'steer' : 'auto' }; }); return; }
    if (input.dataset.sidePin) {
        const [who, k] = input.dataset.sidePin.split(':'), val = input.value === '' ? null : Number(input.value);
        await editBond(b => { const sd = b.sides ?? {}, pins = { c: { ...(sd.pins?.c ?? {}) }, u: { ...(sd.pins?.u ?? {}) } }; if (pins[who]) pins[who][k] = val; b.sides = { ...sd, pins }; }); return;
    }
    if (input.hasAttribute('data-pace')) { await editBond(b => { b.pace = MOOD_PACE[input.value] ? input.value : 'steady'; }); return; }
    if (input.hasAttribute('data-desire-on')) { await editBond(b => { b.desire = { ...cleanDesire(b.desire), on: input.checked }; }); return; }
    if (input.hasAttribute('data-desire-cap')) { await editBond(b => { b.desire = { ...cleanDesire(b.desire), cap: Number(input.value) }; }); return; }
    if (input.dataset.moreOn) { const key = input.dataset.moreOn; await editBond(b => { const d = cleanMore(b.more); d.on = input.checked ? [...d.on, key] : d.on.filter(k => k !== key); b.more = d; }); return; }
    if (input.dataset.moreMeter) { const key = input.dataset.moreMeter, v = Number(input.value); await editBond((b, list) => setMore(b, key, v, list)); if (isV5(target())) await tapBar5(target(), key, v, true); return; }
    if (input.dataset.desireScale) { const key = input.dataset.desireScale; await editBond(b => { const d = cleanDesire(b.desire); d.scales[key] = input.checked; b.desire = d; }); return; }
    if (input.dataset.desireBar) { const key = input.dataset.desireBar, v = Number(input.value); await editBond((b, list) => setDesire(b, key, v, list)); return; }
    if (input.hasAttribute('data-bond-extra')) { await editBond(b => { b.extra = input.checked; }); return; }
    if (input.hasAttribute('data-bond-dynamic')) { await editBond(b => { b.fixed = input.value; }); return; }
    if (input.hasAttribute('data-dyn-nudge')) { await editBond(b => { b.nudge = input.checked; }); return; }
    if (input.hasAttribute('data-dyn-opposites')) { const ch = target(), pair = ch ? getPair(`char:${ch.avatar}`, 'user') : null; if (pair?.moods) delete pair.moods.opposites_attract;
        await editBond(b => { b.opposites = input.checked; }); return; }
    if (input.hasAttribute('data-dyn-under')) { await editBond(b => { b.under = input.checked; }); return; }
    if (input.hasAttribute('data-bond-ties')) { await editBond(b => { b.ties = input.value; }); return; }
    if (input.dataset.dynAllow) { const name = input.dataset.dynAllow; await editBond(b => { b.blocked = input.checked ? (b.blocked ?? []).filter(x => x !== name) : [...new Set([...(b.blocked ?? []), name])]; }); return; }
    if (input.hasAttribute('data-role-text')) { await editBond(b => { b.roleText = input.value.replace(/\s+/g, ' ').trim().slice(0, 160); }); return; }
    if (input.hasAttribute('data-board-feed')) { await editBoard(b => { b.feed = input.checked; }); return; }
    if (input.hasAttribute('data-board-toward')) { await editBoard(b => { b.includeToward = input.checked; }); return; }
    if (input.hasAttribute('data-board-sync')) { settings().boardPresent = input.checked; ctx().saveSettingsDebounced(); render(); return; }
    if (input.dataset.boardAdd) {
        const kind = input.dataset.boardAdd, t = input.value.replace(/\s+/g, ' ').trim().slice(0, 60); if (!t || !['state', 'physical'].includes(kind)) return;
        await editBoard(b => { b.keep[kind] = [...b.keep[kind], t]; b.mute[kind] = b.mute[kind].filter(x => x.toLowerCase() !== t.toLowerCase()); }); return;
    }
    if (input.dataset.boardField && EDIT_FIELDS.includes(input.dataset.boardField)) {
        // A correction to the newest board: the next reply uses it and carries it on.
        const key = input.dataset.boardField, value = input.value.replace(/\s+/g, ' ').trim().slice(0, 200);
        const found = latestBoard(liveChat()), raw = liveBoard(found, {}, { char: target()?.name ?? '', user: playerName() });
        const own = key === 'date' ? raw.day : raw[key] ?? '';
        await editBoard(b => { if (!value || value === own) delete b.fix[key]; else b.fix[key] = { text: value, on: found?.key ?? NO_BOARD, pos: found?.index ?? liveChat().length }; }); return;
    }
    if (input.dataset.charSys) { setCharSystem(target(), input.dataset.charSys, input.value === 'on' ? true : input.value === 'off' ? false : undefined); await syncPrompt(); render(); return; }
    if (input.dataset.settingBool) { settings()[input.dataset.settingBool] = input.checked; ctx().saveSettingsDebounced(); await syncPrompt(); render(); return; }
    if (input.dataset.habitFam) { const off = { ...(settings().habitOff ?? {}) }; if (input.checked) delete off[input.dataset.habitFam]; else off[input.dataset.habitFam] = true; settings().habitOff = off; ctx().saveSettingsDebounced(); await syncPrompt(); render(); return; }
    if (input.dataset.webShape) { const off = { ...(settings().webShapesOff ?? {}) }; if (input.checked) delete off[input.dataset.webShape]; else off[input.dataset.webShape] = true; settings().webShapesOff = off; ctx().saveSettingsDebounced(); await syncPrompt(); render(); return; }
    if (input.dataset.settingChoice) { settings()[input.dataset.settingChoice] = input.value; ctx().saveSettingsDebounced(); await syncPrompt(); render(); return; }
    if (input.dataset.wantText !== undefined || input.dataset.wantValue !== undefined) {
        const id = input.dataset.wantText ?? input.dataset.wantValue;
        await changeState(s => { const w = s.wants.find(x => x.id === id); if (!w) return;
            if (input.dataset.wantValue !== undefined) w.value = Number(input.value);
            else { const t = input.value.replace(/\s+/g, ' ').trim().slice(0, 120); if (t) { w.text = t; w.read = false; } } }); return;
    }
    if (input.dataset.reader === 'profile') {
        settings().readerProfile = input.value; const main = getState(); if (main) main.profile = input.value;
        ctx().saveSettingsDebounced(); render(); await persist(main); return;
    }
    if (input.hasAttribute('data-auto-read')) { await changeState(s => { s.mode = input.checked ? 'dynamic' : 'manual'; s.lastFingerprint = ''; s.lastUserCount = -1; }); return; }
    if (input.dataset.personality) {
        const field = input.dataset.personality;
        const system = input.dataset.personalitySystem === 'enneagram' ? 'enneagram' : 'personality';
        const clean = system === 'enneagram' ? cleanEnneagram : cleanPersonality;
        if (!['enabled', 'type', 'expression', 'strength'].includes(field)) return;
        await changeState(s => {
            const p = clean(s[system]);
            p[field] = field === 'enabled' ? input.checked : field === 'strength' ? Number(input.value) : input.value;
            s[system] = clean(p);
        }); return;
    }
    if (input.hasAttribute('data-relation-enabled')) { const relation = selectedRelation(); if (relation) await changeState(() => { relation.enabled = input.checked; }); return; }
    if (input.dataset.pairSlider && SHARED_BY_ID[input.dataset.pairSlider]) {
        const peer = currentPeer(); if (!peer) return;
        const other = keyForTarget(peer.key);
        const pair = getPair(personKeyOfSubject(), other, true, other.startsWith('name:') ? { [other]: peer.name } : {});
        pair.moods[input.dataset.pairSlider] = Number(input.value); render(); await persist(); await syncPrompt(); return;
    }
    if (input.hasAttribute('data-pair-enabled')) { const pair = currentPeer()?.pair; if (pair) { pair.enabled = input.checked; render(); await persist(); await syncPrompt(); } return; }
    if (input.hasAttribute('data-compare-with') || input.hasAttribute('data-compare-favours') || input.dataset.compareSlider) {
        const peer = currentPeer(); if (!peer) return;
        await changeState(() => {
            const relation = ensureRelation(peer), compare = cleanCompare(relation.compare);
            if (input.hasAttribute('data-compare-with')) { compare.with = input.value; if (input.value && !compare.value) compare.value = 50; }
            else if (input.hasAttribute('data-compare-favours')) compare.favours = input.value;
            else compare.value = Number(input.value);
            relation.compare = compare;
        }); return;
    }
    if (input.hasAttribute('data-relation-note')) {
        const peer = currentPeer(); if (!peer) return;
        await changeState(() => { ensureRelation(peer).note = String(input.value).replace(/\s+/g, ' ').trim().slice(0, 160); }); return;
    }
    if (input.dataset.relSlider && RELATIONSHIP_BY_ID[input.dataset.relSlider]) {
        const peer = currentPeer(); if (!peer) return;
        await changeState(() => { ensureRelation(peer).moods[input.dataset.relSlider] = Number(input.value); });
        // 5.1.40: on 5, a tag that is really a feeling (Trusts, Hates...) also sets that feeling between the two of them.
        const ch = target(), toHer = ui.who === 'char' && peer.key === '{{user}}', toHim = ui.who === 'user' && (peer.key === '{{char}}' || String(peer.name ?? '').toLowerCase() === String(ch?.name ?? '').toLowerCase());
        if (toHer || toHim) await tagFeel5(ch, toHer ? 'char' : 'user', input.dataset.relSlider, Number(input.value));
        return;
    }
    if (input.dataset.relKnowledge && ui.who === 'user' && RELATIONSHIP_BY_ID[input.dataset.relKnowledge]) {
        const relation = selectedRelation(); if (!relation) return;
        const knowledge = getKnowledge(target(), true), key = relationshipKey(relation, input.dataset.relKnowledge);
        if (input.value === 'scene') delete knowledge[key]; else knowledge[key] = knowledgeEntry({ ...knowledge[key], mode: input.value });
        render(); await persist(); await syncPrompt(); return;
    }
    if (input.dataset.target) return;
    const knowledgeId = input.dataset.knowledge || input.dataset.knowledgeSource;
    if (knowledgeId && ui.who === 'user' && (['personality', 'enneagram'].includes(knowledgeId) || TURN_BY_ID[knowledgeId.replace(/^turn:/, '')] && knowledgeId.startsWith('turn:') || BY_ID[knowledgeId] && BY_ID[knowledgeId].kind !== 'story')) {
        const knowledge = getKnowledge(target(), true);
        const previous = knowledgeEntry(knowledge[knowledgeId]);
        const next = knowledgeEntry(input.dataset.knowledge ? { ...previous, mode: input.value } : { ...previous, source: input.value });
        // A turn-on set by hand starts fresh: only what the story notices from here on can raise it again.
        if (knowledgeId.startsWith('turn:') && input.dataset.knowledge) next.from = (ctx().chat ?? []).length;
        if (next.mode === 'scene' && next.from === undefined) delete knowledge[knowledgeId]; else knowledge[knowledgeId] = next;
        render(); await persist(); await syncPrompt(); return;
    }
    if (input.dataset.invCarried !== undefined || input.dataset.invText !== undefined || input.dataset.invNote !== undefined) {
        const id = input.dataset.invCarried ?? input.dataset.invText ?? input.dataset.invNote;
        await changeState(s => { const item = (s.inventory ??= []).find(i => i.id === id); if (!item) return;
            if (input.dataset.invCarried !== undefined) item.carried = input.checked;
            else if (input.dataset.invText !== undefined) { const t = input.value.replace(/\s+/g, ' ').trim().slice(0, 60); if (t) item.text = t; }
            else item.note = input.value.replace(/\s+/g, ' ').trim().slice(0, 80); }); return;
    }
    if (input.dataset.shows !== undefined) { const id = input.dataset.shows; await changeState(s => { s.shows = { ...s.shows, [id]: input.value.trim().slice(0, 120) }; }); return; }
    if (input.dataset.cause !== undefined) { await changeState(s => { s.causes = { ...s.causes, [input.dataset.cause]: input.value.trim().slice(0, 100) }; }); return; }
    if (input.dataset.turn !== undefined && TURN_BY_ID[input.dataset.turn]) {
        const id = input.dataset.turn, v = Number(input.value);
        await changeState(s => { s.prefs = { ...s.prefs, [id]: v }; if (!s.loadout.includes(`turn:${id}`)) s.loadout.push(`turn:${id}`); }); return;
    }
    if (input.dataset.mem !== undefined || input.dataset.memText !== undefined || input.dataset.memWho !== undefined) {
        const pair = currentPeer()?.pair, id = input.dataset.mem ?? input.dataset.memText ?? input.dataset.memWho;
        const memory = pair?.memories?.find(m => m.id === id); if (!memory) return;
        if (input.dataset.mem !== undefined) memory.value = Number(input.value);
        else if (input.dataset.memText !== undefined) { const t = input.value.replace(/\s+/g, ' ').trim().slice(0, 160); if (t) memory.text = t; }
        else memory.who = input.value;
        render(); await persist(); await syncPrompt(); return;
    }
    if (input.dataset.setting) { settings()[input.dataset.setting] = Number(input.value); settings(); ctx().saveSettingsDebounced(); await syncPrompt(); render(); return; }
    const field = input.dataset.field;
    if (field === 'character') { ui.selectedAvatar = input.value; ui.selectedCastId = ''; ui.selectedPeer = ''; ui.removingRelation = ''; ui.castAction = ''; run.status = ''; render(); await syncPrompt(); return; }
    if (field === 'cast') { ui.selectedCastId = input.value; ui.selectedPeer = ''; ui.removingRelation = ''; ui.castAction = ''; run.status = ''; render(); return; }
    if (field === 'castInScene') {
        const person = selectedCast(); if (!person) return;
        person.inScene = input.checked; render(); await persist(); await syncPrompt(); return;
    }
    if (field === 'castFull') {
        const person = selectedCast(); if (!person) return;
        if (input.checked) person.tier = 'full'; else delete person.tier;
        if (!tabsFor('cast').some(([k]) => k === ui.tab)) ui.tab = 'mood';
        render(); await persist(); await syncPrompt(); return;
    }
    if (field === 'castName') {
        const person = selectedCast(), name = castName(input.value);
        if (!person) return;
        if (!name || [playerName(), ...members().map(ch => ch.name), ...getCast().filter(p => p.id !== person.id).map(p => p.name)]
            .some(n => n.toLowerCase() === name.toLowerCase())) {
            run.status = 'Use a unique supporting-character name.'; render(); return;
        }
        const old = person.name; person.name = name;
        for (const s of [getState(), getUserState(), ...getCast().map(p => p.state)]) {
            for (const key of ['hate', 'compareA', 'compareB']) if (s?.targets?.[key] === old) s.targets[key] = name;
            for (const relation of s?.relationships ?? []) if (relation.target.toLowerCase() === old.toLowerCase()) relation.target = name;
        }
        render(); await persist(); await syncPrompt(); return;
    }
    if (field === 'recipe') { const recipe = (ui.who === 'story' ? STORY_RECIPES : RECIPES)[input.value]; if (recipe) await changeState(s => { for (const [k, v] of Object.entries(recipe)) if (!s.pins[k] && BY_ID[k]) { s.moods[k] = v; if (!s.loadout.includes(k)) s.loadout.push(k); }
        // A blend's rows that a dial owns move that dial instead, never back down.
        const want = dialsFromMoods(recipe); if (ui.who === 'story') for (const [k, v] of Object.entries(want)) { if (v === 1) continue;
            if (k === 'turns') s.dial = Math.max(v, s.dial ?? 1); else s.dials = { ...s.dials, [k]: Math.max(v, s.dials?.[k] ?? 1) }; } }); return; }
    if (field) await changeState(s => {
        s[field] = ['enabled', 'sceneBreathing'].includes(field) ? input.checked : field === 'profile' ? input.value : Number(input.value);
        if (['profile', 'interval'].includes(field)) { s.lastFingerprint = ''; s.lastUserCount = -1; }
        if (field === 'inertia') s[field] = clamp(s[field], 0, 95);
        if (field === 'sensitivity') s[field] = clamp(s[field], 10, 100);
        if (field === 'decay') s[field] = clamp(s[field], 0, 20);
        if (field === 'interval') s[field] = clamp(s[field], 1, 10);
        if (field === 'follow') s[field] = clamp(s[field], 10, 100);
    });
}
const pressNow = (button, sel) => { for (const b of ui.panel.querySelectorAll(sel)) b.setAttribute('aria-pressed', String(b === button)); };
function openTab(tab) {
    if (!tab) return;
    ui.tab = tab; ui.lastTab = { ...(ui.lastTab ?? {}), [dockOf(tab)]: tab }; ui.search = ''; ui.browsing = false; ui.skillSheet = ''; ui.removingRelation = ''; ui.nav = true; renderSoon();
}
// Swiping sideways on the panel walks through the tabs (not on sliders, text or lists that scroll sideways).
// Only a clear, quick, flat swipe counts: across at least a third of the panel (and 90px), within 0.7 s, never
// drifting up or down more than a third of the way across, and with no scrolling during it. \u2699 Settings \u203a Panel
// can turn swiping off.
export function onPanelSwipe(start, end) {
    const dx = end.x - start.x, far = Math.max(90, (start.width || 360) / 3);
    if (settings().swipeTabs === false || Math.abs(dx) < far || (start.maxDy ?? Math.abs(end.y - start.y)) > Math.abs(dx) * 0.35 || start.scrolled
        || (end.at && start.at && end.at - start.at > 700) || ui.settingsOpen || ui.who === 'story') return;
    if (start.target?.closest?.('input, textarea, select, .mw-tabbar, .v2-tabs, .v2-seg, .v2-dock, .mw-people, .mw-cast-row, .mw-moons, [data-noswipe]')) return;
    const next = tabStep(dx < 0 ? 1 : -1); if (next && next !== ui.tab) openTab(next);
}
export async function onPanelClick(e) {
    // 5.1.9: (i) after a short help line shows the rest; it sits inside a switch's label, so it must not tick the switch.
    const more = e.target.closest?.('[data-more]');
    if (more) { e.preventDefault(); e.stopPropagation(); const t = more.nextElementSibling; if (t?.classList.contains('mw-more-text')) { t.hidden = !t.hidden; more.setAttribute('aria-expanded', String(!t.hidden)); } return; }
    if (await musicClick(e, () => render())) return;
    const summary = e.target.closest('summary');
    if (summary?.parentElement.matches('details')) rememberGroupChoice(ui.panel, summary.parentElement);
    // Tapping a row's level word or number sets its slider to 0 (the middle of a two-way one): far easier
    // than dragging to an exact spot on a phone. The slider's own handlers then save it as usual.
    const readout = e.target.closest('.mw-row-head > span, .mw-row-head > output, .mw-bond-head > span, .mw-bond-scale > output');
    const newMoon = readout?.closest('.mw-mood')?.querySelector('.mw-moon.is-new');
    if (newMoon) { newMoon.click(); return; }
    const range = readout?.closest('.mw-mood, .mw-bond-meter, .mw-desire-row')?.querySelector('input[type="range"]');
    if (range && !range.disabled) {
        range.value = String(Math.max(Number(range.min), Math.min(Number(range.max), 0)));
        range.dispatchEvent(new Event('input', { bubbles: true })); range.dispatchEvent(new Event('change', { bubbles: true })); return;
    }
    const note = e.target.closest('[data-fold]'); if (note && !e.target.closest('a')) { toggleNote(note); return; }
    const button = e.target.closest('button'); if (!button) return;
    if (button.dataset.rangeMoon !== undefined) { tapRangeMoon(button); return; }
    if (button.dataset.rangeStep !== undefined) { stepRangeMoon(button); return; }
    if (button.dataset.pill !== undefined) { tapPill(button); return; }
    if (button.dataset.v2Dial !== undefined) { toggleDial(button); return; }
    if (button.dataset.v2Dstep) { stepDial(button); return; }
    if (button.dataset.v2Dfree) { await freeDial(button); render(); return; }
    if (button.dataset.v2Open !== undefined) { toggleFeeling(button); return; }
    // 4.0.8: stop sending one kept item, or bring it back (panel/v2/held.js; app/model.js forget/unforget bump uiRev).
    if (button.dataset.v2Forget) { forget(target(), button.dataset.v2Forget, button.dataset.label ?? '').then(() => render()); return; }
    if (button.dataset.v2Unforget) { unforget(target(), button.dataset.v2Unforget).then(() => render()); return; }
    if (button.dataset.v2HeldAll) { (ui.v2HeldAll ??= {})[button.dataset.v2HeldAll] = true; render(); return; }
    // 4.1.2: the Dynamics views, and big changes kept, softened or undone.
    // 4.2.3: the Story dock's pages, the tension kind on its graph, the claim on the Who knows what plate.
    if (button.dataset.storyPage) { ui.storyPage = button.dataset.storyPage; ui.nav = true; render(); return; }
    if (button.dataset.storyKind) { ui.storyKind = button.dataset.storyKind; ui.nav = true; render(); return; }
    if (button.dataset.knowSel) { ui.knowSel = button.dataset.knowSel; ui.nav = true; render(); return; }
    if (button.dataset.swipeSel) { ui.swipeSel = Number(button.dataset.swipeSel); ui.nav = true; render(); return; }
    // 4.3.3: the Note page: send a left-out item anyway (a pin, same token as its x), or stop.
    if (button.dataset.v2Pin) { pin(target(), button.dataset.v2Pin, button.dataset.label ?? '').then(() => render()); return; }
    if (button.dataset.v2Unpin) { unpin(target(), button.dataset.v2Unpin).then(() => render()); return; }
    if (button.dataset.v2AllTps !== undefined) { ui.v2AllTps = true; ui.nav = true; render(); return; }
    // 4.3.0: Hold normal life (Scene, under the beat): no new pressures from outside until it's lifted.
    if (button.dataset.v2Hold !== undefined) { setHoldNormal(target(), !holdingNormal()).then(() => render()); return; }
    if (button.dataset.dynGo) { ui.dynSub = button.dataset.dynGo; openTab('dyn'); return; }
    if (button.dataset.dynSub) { ui.dynSub = button.dataset.dynSub; ui.nav = true; render(); return; }
    // 5: Discoveries (panel/v2/dyn.js): her say on each one, and what Claude sees.
    if (button.dataset.keepOff !== undefined) { keepMoment(Number(button.dataset.keepOff), false).then(() => { refreshStars(); syncPrompt(); render(); }); return; }
    if (button.dataset.linkOff) { setLinkOff(button.dataset.linkOff).then(() => { syncPrompt(); render(); }); return; }
    if (button.dataset.discSend) { setSendMode5(target(), button.dataset.discSend).then(() => { syncPrompt(); render(); }); return; }
    if (button.dataset.discAct && button.dataset.discKey) {
        const c = { keep: { state: 'kept' }, dismiss: { state: 'dismissed', pinned: false, lean: false }, back: { state: '' }, pin: { pinned: true, state: 'kept' }, unpin: { pinned: false }, lean: { lean: true }, unlean: { lean: false } }[button.dataset.discAct];
        if (c) setDiscovery(target(), button.dataset.discKey, c).then(() => { syncPrompt(); render(); }); return;
    }
    if (button.dataset.v2Change) { const f = { keep: keepChange, soften: softenChange, undo: undoChange }[button.dataset.v2Change]; if (f) f(target(), button.dataset.id).then(() => render()); return; }
    // 4.0.4: link a side character to lorebook entries (panel/v2/castlore.js).
    if (button.dataset.castLoreOpen !== undefined) { const person = selectedCast(); if (!person) return;
        ui.castLoreOpen = ui.castLoreOpen === person.id ? '' : person.id; render();
        if (ui.castLoreOpen) loadLoreBook(target()).then(() => render()).catch(() => null); return; }
    if (button.dataset.castLoreLink !== undefined || button.dataset.castLoreUnlink !== undefined) { const person = selectedCast(); if (!person) return;
        const name = button.dataset.castLoreLink ?? button.dataset.castLoreUnlink, names = castLoreNames(person).filter(n => n !== name);
        person.lore = button.dataset.castLoreLink !== undefined ? [...names, name].slice(0, 12) : names; if (!person.lore.length) delete person.lore;
        render(); const q = ui.panel.querySelector('[data-cast-lore-q]'); if (q?.value) filterCastLore(q); await persist(); return; }
    if (button.dataset.v2Step) { stepFeeling(button); return; }
    if (button.dataset.v2Answer) { const was = button.getAttribute('aria-pressed') === 'true'; answerReading(target(), button.dataset.reading, was ? null : button.dataset.v2Answer).then(() => render()); return; }
    if (button.dataset.v2Readings !== undefined) { ui.v2AllReadings = button.dataset.v2Readings; render(); return; }
    if (button.dataset.v2Confirm) { confirmPossible(target(), button.dataset.v2Confirm).then(() => render()); return; }
    if (button.dataset.who) {
        if (button.closest('.mw-board')) ui.tab = 'mood';
        if (ui.tab === 'tonight' || ui.who === 'story') { const tabs = tabsFor(button.dataset.who).map(([k]) => k).filter(k => dockOf(k) === 'person'); ui.tab = tabs.includes(ui.lastTab?.person) ? ui.lastTab.person : tabs[0] ?? 'mood'; }
        ui.who = button.dataset.who; ui.browsing = false; ui.skillSheet = ''; ui.settingsOpen = false; ui.boardFocus = ''; if (button.dataset.castId) ui.selectedCastId = button.dataset.castId;
        ui.selectedPeer = ''; ui.removingRelation = ''; ui.castAction = ''; run.status = ''; ui.nav = true; render(); return;
    }
    if (button.dataset.boardTile) { ui.boardFocus = ui.boardFocus === button.dataset.boardTile ? '' : button.dataset.boardTile; render(); return; }
    if (button.dataset.boardKeep || button.dataset.boardCut) {
        const kind = button.dataset.boardKeep || button.dataset.boardCut, text = ui.boardFocus.slice(ui.boardFocus.indexOf(':') + 1), same = x => x.toLowerCase() === text.toLowerCase();
        if (!text || !['state', 'physical'].includes(kind)) return;
        const keep = Boolean(button.dataset.boardKeep);
        if (!keep) ui.boardFocus = '';
        await editBoard(b => {
            const kept = b.keep[kind].some(same);
            if (keep) b.keep[kind] = kept ? b.keep[kind].filter(x => !same(x)) : [...b.keep[kind], text];
            else { b.keep[kind] = b.keep[kind].filter(x => !same(x)); if (String(liveFor().board?.[kind] ?? '').toLowerCase().includes(text.toLowerCase())) b.mute[kind] = [...b.mute[kind], text]; }
        }); return;
    }
    if (button.dataset.boardUnpin) { const key = button.dataset.boardUnpin; await editBoard(b => { delete b.fix[key]; }); return; }
    if (button.dataset.dynMode) {
        const mode = button.dataset.dynMode, ch = target();
        const now = computeBond(bondData(ch), Infinity, shortName(ch.name), shortName(playerName()), bondAxes(ch), bondList(ch)).dynamic.key;
        if (mode === 'pick') ui.dynPicking = 'main';
        await editBond(b => { if (mode === 'pick') b.fixed = b.fixed || now; else { b.fixed = ''; b.mode = mode; } }); focusPicker(); return;
    }
    // 2.0.51: the layer pickers (right now, underneath, by nature, who they are) and their search.
    if (button.dataset.face) { ui.traitFace = button.dataset.face; render(); return; }
    if (button.dataset.faceGo) { ui.traitFace = button.dataset.faceGo; openTab('trait'); return; }
    if (button.dataset.maskToggle) { const id = button.dataset.maskToggle;
        await changeState(s => { const m = cleanMask(s.mask); m.ids = m.ids.includes(id) ? m.ids.filter(x => x !== id) : m.ids.length < MASK_MAX ? [...m.ids, id] : m.ids; s.mask = m; }); return; }
    if (button.dataset.maskHold) { const v = Number(button.dataset.maskHold); await changeState(s => { s.mask = { ...cleanMask(s.mask), hold: v }; }); return; }
    if (button.dataset.dynSort) { ui.dynSort = button.dataset.dynSort; const box = button.closest('[data-dyn-results]');
        if (box) { box.innerHTML = pickResults(box.dataset.dynResults, '', ''); return; } render(); return; }
    if (button.dataset.dynBrowse) { const box = ui.panel.querySelector(`[data-dyn-results="${button.dataset.dynBrowse}"]`), find = ui.panel.querySelector('[data-dyn-find]');
        if (find) find.value = ''; if (box) { box.innerHTML = pickResults(button.dataset.dynBrowse, '', button.dataset.group ?? ''); box.scrollTop = 0; } return; }
    if (button.dataset.dynOpen) { ui.dynPicking = button.dataset.dynOpen; render(); focusPicker(); return; }
    // 3.1 Bond threads: clocks, strings and the shelf.
    if (button.dataset.bondPage) { ui.bondPage = button.dataset.bondPage; ui.webStar = ''; render(); return; }
    // 3.13.15: Where they stand (Bond \u203a Us): a start for both sides, or one side's dial a level up or down.
    if (button.dataset.startSide) { const [who, id] = button.dataset.startSide.split(':'); await editBond((b, list) => applyStartSide(b, who, id, list)); return; }
    if (button.dataset.start) { const id = button.dataset.start; await editBond((b, list) => applyStart(b, id, list, { setMeter, setMore })); return; }
    if (button.dataset.sideStep) {
        const [who, k, d] = button.dataset.sideStep.split(':');
        await editBond((b, list) => { const now = sidesNow(b, list, paceOf(b).cap)[who]?.[k] ?? 0; setDial(b, who, k, stepLevel(k, now, Number(d)), list); }); return;
    }
    if (button.dataset.webStar) { ui.webStar = ui.webStar === button.dataset.webStar ? '' : button.dataset.webStar; render(); return; }
    if (button.dataset.webFocus) { ui.webFocus = button.dataset.webFocus; render(); return; }
    if (button.dataset.loreSave) { const offer = loreOffers(target()).find(o => o.key === button.dataset.loreSave); if (!offer) return; button.disabled = true; try { run.status = await saveOffer(target(), offer); } catch (err) { run.status = `Couldn\u2019t save: ${err?.message ?? err}`; } renderStatus(); render(); return; }
    if (button.dataset.loreSkip) { await skipOffer(button.dataset.loreSkip); return; }
    if (button.dataset.clockLand) { await editClock(button.dataset.clockLand, c => { c.approved = liveChat().length - 1; }); return; }
    // 4.0: Story log.
    if (button.dataset.logOut !== undefined) { const m = ctx().chat?.[Number(button.dataset.logOut)]; if (!m) return; const off = button.dataset.logOn !== '1'; leaveOut(m, off); reconcile(); run.status = off ? 'Left out of the story: what that reply changed is taken back. It stays in the chat.' : 'Back in the story: that reply counts again.'; await persist(); void syncPrompt(); render(); return; }
    if (button.dataset.action === 'log-more') { ui.logMore = !ui.logMore; render(); return; }
    if (button.dataset.clockGone) { const key = button.dataset.clockGone; await editBond(b => { b.clocks = (b.clocks ?? []).filter(c => clockKey(c.key ?? c.label) !== key); b.clocksGone = [...new Set([...(b.clocksGone ?? []), key])].slice(-40); }); return; }
    if (button.dataset.action === 'clock-add') {
        const box = ui.panel.querySelector('[data-clock-new]'), label = box?.value.trim(); if (!label) return; const key = clockKey(label);
        await editBond(b => { b.clocks = [...(b.clocks ?? []).filter(c => clockKey(c.key ?? c.label) !== key), { label, size: 6, mode: settings().clockMode ?? 'ask', made: liveChat().length - 1, who: [] }].slice(-8); b.clocksGone = (b.clocksGone ?? []).filter(k => k !== key); }); return;
    }
    if (button.dataset.stringSpend) { const key = button.dataset.stringSpend; await editBond(b => { b.stringsSpent = { ...(b.stringsSpent ?? {}), [key]: liveChat().length - 1 }; }); return; }
    if (button.dataset.stringGone) { const key = button.dataset.stringGone; await editBond(b => { b.strings = (b.strings ?? []).filter(x => x.key !== key); b.stringsGone = [...new Set([...(b.stringsGone ?? []), key])].slice(-60); }); return; }
    if (button.dataset.action === 'string-add') {
        const box = ui.panel.querySelector('[data-string-new]'), text = box?.value.trim(), holder = ui.panel.querySelector('[data-string-holder]')?.value === 'n' ? 'n' : 'u'; if (!text) return;
        await editBond(b => { const key = stringKey(`${holder}:${text}`); b.strings = [...(b.strings ?? []).filter(x => x.key !== key), { key, holder, text, at: liveChat().length - 1 }].slice(-20); b.stringsGone = (b.stringsGone ?? []).filter(k => k !== key); }); return;
    }
    if (button.dataset.shelfPay) { const key = button.dataset.shelfPay; await editBond(b => { b.payoff = { key, pos: liveChat().length - 1 }; }); run.status = 'Asked for this reply: it comes back now.'; renderStatus(); return; }
    if (button.dataset.shelfGone) { const key = button.dataset.shelfGone; await editBond(b => { b.shelf = (b.shelf ?? []).filter(x => x.key !== key); b.shelfGone = [...new Set([...(b.shelfGone ?? []), key])].slice(-60); }); return; }
    if (button.dataset.action === 'shelf-add') {
        const box = ui.panel.querySelector('[data-shelf-new]'), text = box?.value.trim(); if (!text) return; const key = shelfKey(text);
        await editBond(b => { b.shelf = [...(b.shelf ?? []).filter(x => x.key !== key), { key, text, at: liveChat().length - 1 }].slice(-20); b.shelfGone = (b.shelfGone ?? []).filter(k => k !== key); }); return;
    }
    if (button.dataset.action === 'dyn-pick-close') { ui.dynPicking = ''; render(); return; }
    if (button.dataset.action === 'nature-all') { ui.natureAll = !ui.natureAll; render(); return; }
    if (button.dataset.dynLayer) {
        const layer = button.dataset.dynLayer;
        if (button.dataset.to === 'pick') { ui.dynPicking = layer; render(); focusPicker(); return; }
        ui.dynPicking = ''; await editBond(b => { if (layer === 'under') b.underFixed = ''; else b.natureFixed = null; }); return;
    }
    if (button.dataset.action === 'dyn-under-on') { await editBond(b => { b.under = true; }); return; }
    if (button.dataset.dynSet) {
        const kind = button.dataset.dynSet, value = button.dataset.value ?? '', [id, dir] = value.split('|');
        ui.dynPicking = '';
        await editBond(b => {
            if (kind === 'main') b.fixed = value;
            else if (kind === 'under') { b.underFixed = value; b.under = true; }
            else if (kind === 'nature') b.natureFixed = { name: id, dir: dir === 'u' ? 'u' : 'n' };
            else if (kind === 'role') b.roles = [...(b.roles ?? []).filter(x => !(x.id === id && x.dir === dir)), { id, dir }].slice(-3);
        }); return;
    }
    if (button.dataset.roleDrop) { const [id, dir] = button.dataset.roleDrop.split('|'); await editBond(b => { b.roles = (b.roles ?? []).filter(x => !(x.id === id && x.dir === dir)); }); return;
    }
    if (button.dataset.dynGroupAll) {
        const names = dynamicRows().filter(r => groupOf(r) === button.dataset.dynGroupAll).map(r => r[0]);
        await editBond(b => { const blocked = new Set(b.blocked ?? []), anyOn = names.some(x => !blocked.has(x)); for (const x of names) if (x !== 'Strangers') { if (anyOn) blocked.add(x); else blocked.delete(x); } b.blocked = [...blocked]; }); return;
    }
    // Turn off the extra copies of a doubled-up idea (or all of them). Meters, the dynamic and
    // moodlets stay as they are; only the sliders, both-ways tags and story tropes the note was skipping go to 0.
    if (button.dataset.overlapTidy !== undefined) {
        const ch = target(), only = button.dataset.overlapTidy, st = getState(ch), story = getStoryState(ch);
        const list = bondOverlaps(ch, effectiveChat(ctx().chat ?? [])).filter(o => !only || o.key === only).map(o => ({ ...o, drop: o.drop.filter(x => !feedsMeters(x)) }));
        const ids = droppedIds(list), rel = st ? userRelation(st) : null, pair = ctx().chatMetadata?.[KEY]?.pairs?.[pairId(`char:${ch.avatar}`, 'user')];
        for (const id of ids.rel) if (rel?.moods) rel.moods[id] = 0;
        for (const id of ids.shared) if (pair?.moods) pair.moods[id] = 0;
        for (const id of ids.story) if (story?.moods) story.moods[id] = 0;
        const count = ids.rel.size + ids.shared.size + ids.story.size;
        run.status = count ? `Turned off ${count} extra cop${count === 1 ? 'y' : 'ies'}. Each idea now lives in one place.` : 'Nothing doubled up to tidy.';
        if (ids.story.size && story) story.revision = (story.revision || 0) + 1;
        render(); await persist(ids.rel.size ? st : null); await syncPrompt(); renderStatus(); return;
    }
    // A tie the dynamic suggests: take it (set at 50 on his side toward you) or let it go. Either way it isn't offered again.
    if (button.dataset.tieOffer || button.dataset.tieSkip) {
        const ch = target(), id = button.dataset.tieOffer || button.dataset.tieSkip, st = getState(ch); if (!ch || !RELATIONSHIP_BY_ID[id]) return;
        if (button.dataset.tieOffer && st) { const rel = userRelation(st, true); rel.moods ??= {}; rel.moods[id] = 50; await persist(st); }
        await editBond(b => { b.offered = [...(b.offered ?? []), id]; }); return;
    }
    // The dynamic catalogue: browse every dynamic, or back to just your picks; "I pick" can show all of them.
    if (['dyn-browse', 'dyn-browse-done', 'dyn-pick-all'].includes(button.dataset.action)) {
        if (button.dataset.action === 'dyn-pick-all') ui.dynPickAll = !ui.dynPickAll;
        else { ui.dynBrowse = button.dataset.action === 'dyn-browse'; const pool = ui.panel.querySelector('[data-anchor="dyn-pool"]'); if (pool) pool.open = ui.dynBrowse; ui.openGroups = { ...(ui.openGroups ?? {}), 'details[data-anchor="dyn-pool"]': true }; }
        render(); if (button.dataset.action === 'dyn-browse-done') ui.panel.querySelector('[data-anchor="dyn-pool"]')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return;
    }
    // 2.0.69: \u2715 Never for them: switched off in this chat and in what's saved for this character's new chats. Nothing
    // about it is sent; it's simply never picked. Switch it back on in the Catalogue.
    if (button.dataset.action === 'dyn-never') {
        const ch = target(), key = `char:${ch?.avatar}`, name = button.dataset.dynName; if (!name) return;
        const saved = settings().dynamicPools?.[key] ?? [];
        (settings().dynamicPools ??= {})[key] = (saved.length ? saved : dynamicRows().map(r => r[0])).filter(x => x !== name);
        ctx().saveSettingsDebounced();
        await editBond(b => { b.blocked = [...new Set([...(b.blocked ?? []), name])]; }); return;
    }
    if (['dyn-pool-save', 'dyn-pool-load', 'dyn-pool-clear', 'bond-reread'].includes(button.dataset.action)) {
        const ch = target(), key = `char:${ch?.avatar}`, act = button.dataset.action;
        if (act === 'bond-reread') { await readBond(ch); return; }
        // Saved for new chats: the ones switched on (a new chat turns the rest off), and who they are.
        if (act === 'dyn-pool-save') {
            const b = bondData(ch), blocked = new Set(b.blocked ?? []);
            settings().dynamicPools[key] = blocked.size ? dynamicRows().map(r => r[0]).filter(x => !blocked.has(x)) : [];
            (settings().dynamicRoles ??= {})[key] = { roles: b.roles ?? [], roleText: b.roleText ?? '' };
            ctx().saveSettingsDebounced(); run.status = `Saved for ${ch.name}\u2019s new chats.`; renderStatus(); return;
        }
        if (act === 'dyn-pool-load') {
            const saved = settings().dynamicPools?.[key] ?? [], roles = settings().dynamicRoles?.[key];
            await editBond(b => { b.blocked = saved.length ? dynamicRows().map(r => r[0]).filter(x => x !== 'Strangers' && !saved.includes(x)) : []; if (roles) { b.roles = roles.roles ?? []; b.roleText = roles.roleText ?? ''; } }); return;
        }
        await editBond(b => { b.pool = []; b.blocked = []; }); return;
    }
    if (button.dataset.morePreset !== undefined) {
        const pick = MORE_PRESETS.find(([name]) => name === button.dataset.morePreset)?.[1] ?? [];
        await editBond(b => { const d = cleanMore(b.more); d.on = [...pick]; b.more = d; }); return;
    }
    if (button.dataset.morePin) {
        const key = button.dataset.morePin;
        await editBond((b, list) => {
            const d = b.more = cleanMore(b.more);
            if (d.pins[key] === null) d.pins[key] = Number(ui.panel.querySelector(`[data-more-meter="${key}"]`)?.value ?? 0);
            else { const v = d.pins[key]; d.pins[key] = null; setMore(b, key, v, list); }
        });
        if (isV5(target())) await tapBar5(target(), key, Number(ui.panel.querySelector(`[data-more-meter="${key}"]`)?.value ?? 0), true);
        return;
    }
    if (button.dataset.comboRemove) { const id = button.dataset.comboRemove; await changeState(s => { s.combos = cleanCombos(s.combos).filter(c => c.id !== id); }); return; }
    if (button.dataset.desirePin) {
        const key = button.dataset.desirePin;
        await editBond((b, list) => {
            const d = b.desire = cleanDesire(b.desire);
            if (d.pins[key] === null) d.pins[key] = Number(ui.panel.querySelector(`[data-desire-bar="${key}"]`)?.value ?? 0);
            else { const v = d.pins[key]; d.pins[key] = null; setDesire(b, key, v, list); }
        });
        return;
    }
    if (button.dataset.bondPin) {
        const key = button.dataset.bondPin;
        // Unpinning leaves the meter where it was pinned; later replies move it from there.
        await editBond((b, list) => {
            if (b.pins[key] === null) b.pins[key] = Number(ui.panel.querySelector(`[data-bond-meter="${key}"]`)?.value ?? 0);
            else { const v = b.pins[key]; b.pins[key] = null; setMeter(b, key, v, list); }
        });
        if (isV5(target())) await tapBar5(target(), key, Number(ui.panel.querySelector(`[data-bond-meter="${key}"]`)?.value ?? 0));
        return;
    }
    if (button.dataset.invEdit !== undefined) { ui.invEdit = ui.invEdit === button.dataset.invEdit ? '' : button.dataset.invEdit; render(); return; }
    if (button.dataset.invSet !== undefined) { const [id, field, v] = button.dataset.invSet.split(':');
        await changeState(s => { const item = (s.inventory ?? []).find(i => i.id === id); if (!item) return;
            if (field === 'where' && v.startsWith('spot=')) { item.where = 'spot'; item.place = v.slice(5); } else { item[field] = v; if (field === 'where') item.place = ''; }
            if (field === 'where') item.at = ''; }); return; }
    if (button.dataset.placeDel !== undefined) { const n = Number(button.dataset.placeDel); await changeState(s => { const gone = (s.places ?? [])[n]; s.places = (s.places ?? []).filter((_, k) => k !== n);
        for (const i of s.inventory ?? []) if (i.where === 'spot' && i.place === gone) { i.where = ''; i.place = ''; } }); return; }
    if (button.dataset.itemCycle) { const v = button.dataset.itemCycle; await changeState(s => { s.itemCycle = v; }); return; }
    if (button.dataset.opinionOpen !== undefined) { ui.opinionEdit = ui.opinionEdit === button.dataset.opinionOpen ? '' : button.dataset.opinionOpen; render(); return; }
    if (button.dataset.opinionSet !== undefined) {
        const key = button.dataset.opinionSet, v = button.dataset.v ?? '', name = button.dataset.opinionName ?? '';
        await changeState(st => { st.opinionSet = { ...(st.opinionSet ?? {}) }; st.opinionNames = { ...(st.opinionNames ?? {}) };
            if (v) { st.opinionSet[key] = v; if (name) st.opinionNames[key] = name; } else { delete st.opinionSet[key]; delete st.opinionNames[key]; } });
        ui.opinionEdit = ''; return;
    }
    if (button.dataset.orient) { const v = button.dataset.orient === 'none' ? '' : button.dataset.orient; await changeState(s => { s.orient = v; if (!v || v === 'straight') s.closeted = false; }); return; }
    if (button.dataset.closeted) { await changeState(s => { s.closeted = s.closeted !== true; }); return; }
    if (button.dataset.castGender) { const v = button.dataset.castGender; await changeState(s => { s.gender = v === 'auto' ? '' : v; }); return; }
    if (button.dataset.gender) { const key = ui.who === 'user' ? 'pu' : 'pn', v = button.dataset.gender; await editBond(b => { b[key] = v; }); return; }
    if (button.dataset.size) {
        // One size per group: tapping one clears the others in its group; tapping the one that's on clears it.
        const id = button.dataset.size, group = MOODS.filter(m => m.size === BY_ID[id]?.size).map(m => m.id);
        await changeState(s => { const was = s.moods[id] > 0; for (const g of group) { delete s.moods[g]; if (s.pins) delete s.pins[g]; } if (!was) { s.moods[id] = 70; s.pins = { ...s.pins, [id]: true }; } }); return;
    }
    if (button.dataset.skillTo) {
        // The sheet sets a level exactly (0 takes the skill off them). A level set by hand starts fresh progress toward the next.
        const id = button.dataset.skillTo, v = Math.max(-10, Math.min(10, Number(button.dataset.v) || 0));
        await changeState(s => { s.skills = cleanSkills(s.skills); s.skillXp = { ...s.skillXp }; delete s.skillXp[id]; s.skillFloor = { ...s.skillFloor };
            if (v) { s.skills[id] = v; s.skillFloor[id] = v; } else { delete s.skills[id]; delete s.skillFloor[id]; s.skillPins = { ...s.skillPins }; delete s.skillPins[id]; } }); return;
    }
    if (button.dataset.skillPin) { const id = button.dataset.skillPin; await changeState(s => { const p = cleanPins(s.skillPins); if (p[id]) delete p[id]; else p[id] = true; s.skillPins = p; }); return; }
    if (button.dataset.skillOpen) { ui.skillSheetFresh = ui.skillSheet !== button.dataset.skillOpen; ui.skillSheet = button.dataset.skillOpen; render(); return; }
    if (button.hasAttribute('data-skill-close')) { ui.skillSheet = ''; render(); return; }
    if (button.dataset.bondMute) {
        const text = button.dataset.bondMute;
        await editBond(b => { b.own = b.own.filter(t => t.toLowerCase() !== text.toLowerCase()); b.muted.push(text.toLowerCase()); }); return;
    }
    if (button.dataset.action === 'bond-add') {
        const text = String(ui.panel.querySelector('[data-bond-new]')?.value ?? '').trim(); if (!text) return;
        await editBond(b => { b.own.push(text); b.muted = b.muted.filter(t => t !== text.toLowerCase()); }); return;
    }
    if (button.dataset.needUnpin) { const id = button.dataset.needUnpin; await editBoard(b => { delete b.needs[id]; }); return; }
    // 3.13.16: Scene's two pages, and the Lorebook page's filter and kind buttons (more than one kind can be on).
    if (button.dataset.scenePage) { ui.scenePage = button.dataset.scenePage === 'lore' ? 'lore' : 'scene'; if (ui.tab !== 'tonight') { ui.tab = 'tonight'; ui.who = 'char'; } render(); ui.panel.querySelector('.mw-scene-pager')?.scrollIntoView?.({ block: 'nearest' }); return; }
    if (button.dataset.loreFilter) { ui.loreFilter = button.dataset.loreFilter; render(); return; }
    if (button.dataset.loreToggle) { const name = button.dataset.loreName, kinds = toggleLoreKind(name, button.dataset.loreToggle);
        if (!kinds.includes('person')) { const cast = getCast(), i = cast.findIndex(p => String(p.name).toLowerCase() === name.toLowerCase() && !p.group); if (i >= 0) { cast.splice(i, 1); await persist(); await syncPrompt(); } }
        render(); return; }
    // 2.5.0: say what a lorebook entry is. A Place that was taken for a person leaves the cast.
    if (button.dataset.loreKind) { const name = button.dataset.loreName, kind = button.dataset.loreKind; setLoreKind(name, kind);
        if (kind !== 'person') { const cast = getCast(), i = cast.findIndex(p => String(p.name).toLowerCase() === name.toLowerCase()); if (i >= 0) { cast.splice(i, 1); await persist(); await syncPrompt(); } }
        render(); return; }
    // 2.5.3: lorebook groups and secrets.
    if (button.dataset.loreMember) { const k = `${button.dataset.loreGroup}|${button.dataset.loreMember}`; ui.loreGroupOff ??= new Set();
        if (ui.loreGroupOff.has(k)) ui.loreGroupOff.delete(k); else ui.loreGroupOff.add(k); render(); return; }
    if (button.dataset.loreGroupAdd) { const g = button.dataset.loreGroupAdd, cast = getCast(), off = ui.loreGroupOff ?? new Set(), added = [];
        for (const m of loreGroupMembers(g)) {
            if (off.has(`${g}|${m.name}`) || cast.some(p => p.name.toLowerCase() === m.name.toLowerCase())) continue;
            try { const person = addCastMember(cast, m.name, newCastId(), [playerName(), ...members().map(ch => ch.name)]); person.group = g; added.push(person.name);
                run.lorePeople = [...new Map([...(run.lorePeople ?? []), [person.name, m.about]])].slice(-12);
                const felt = loreFeelings(m.about, target()?.name, playerName());
                for (const to of ['{{char}}', '{{user}}']) { const mine = felt.filter(f => f.to === to); if (mine.length) (person.state.relationships ??= []).push(cloneRelationships([{ id: newCastId(), target: to, enabled: true, moods: Object.fromEntries(mine.map(f => [f.id, f.value])) }])[0]); }
            } catch { /* a name already taken */ }
        }
        run.status = added.length ? `${added.join(', ')} joined the cast as ${g}.` : 'Everyone in that group is already in the cast.'; render(); await persist(); await syncPrompt(); return; }
    if (button.dataset.castGroup) { const g = button.dataset.castGroup, all = getCast().filter(p => p.group === g), inn = all.every(p => p.inScene);
        for (const p of all) p.inScene = !inn; render(); await persist(); await syncPrompt(); return; }
    if (button.dataset.loreSecret) { const key = button.dataset.loreSecret, text = button.dataset.text ?? '', ch = target();
        const st = key === 'char' ? getState(ch) : key === 'user' ? getUserState() : getCast().find(p => p.id === key)?.state;
        if (st) { st.secrets = cleanSecrets([st.secrets, text].filter(Boolean).join('\n')); await persist(st); await syncPrompt(); run.status = 'Secret added, kept hidden.'; }
        render(); return; }
    if (button.dataset.boardAddcast) {
        try {
            const person = addCastMember(getCast(), button.dataset.boardAddcast, newCastId(), [playerName(), ...members().map(ch => ch.name)]);
            // 2.5.2: the feelings their lorebook entry names toward the main two come with them, as a starting point.
            const felt = loreFeelings(loreFor(person.name), target()?.name, playerName());
            for (const to of ['{{char}}', '{{user}}']) { const mine = felt.filter(f => f.to === to); if (!mine.length) continue;
                const rel = cloneRelationships([{ id: newCastId(), target: to, enabled: true, moods: Object.fromEntries(mine.map(f => [f.id, f.value])) }])[0]; (person.state.relationships ??= []).push(rel); }
            const said = felt.map(f => `${RELATIONSHIP_BY_ID[f.id]?.label.replace(/\s*\{other\}\s*/g, ' ').trim().toLowerCase() ?? f.id} ${f.to === '{{char}}' ? shortName(target()?.name ?? '') : shortName(playerName())}`);
            run.status = `${person.name} added to the cast, in this scene.${said.length ? ` From their lorebook entry: ${said.join(', ')} (change it on their Bonds).` : ''}`; render(); await persist(); await syncPrompt();
        } catch (error) { run.status = error.message; renderStatus(); }
        return;
    }
    if (button.dataset.peer !== undefined) { ui.selectedPeer = button.dataset.peer; ui.removingRelation = ''; render(); return; }
    if (button.dataset.pairTab) { ui.pairView = button.dataset.pairTab; ui.removingRelation = ''; render(); return; }
    if (button.dataset.loadout) {
        const id = button.dataset.loadout;
        await changeState(s => { if (s.loadout.includes(id)) s.loadout = s.loadout.filter(x => x !== id); else s.loadout.push(id); }); return;
    }
    if (button.dataset.unlist) {
        const id = button.dataset.unlist;
        await changeState(s => { s.loadout = s.loadout.filter(x => x !== id);
            if (id.startsWith('turn:')) { const { [id.slice(5)]: _, ...rest } = s.prefs; s.prefs = rest; }
            else { markCut(s, id, s.moods[id] ?? 0, 0); s.moods[id] = 0; s.pins[id] = false; if (BY_ID[id] && sectionOf(BY_ID[id]) === 'intimacy') s.bedDrop = [...new Set([...(s.bedDrop ?? []), id])].slice(-60); const { [id]: __, ...causes } = s.causes; s.causes = causes; } }); return;
    }
    if (button.dataset.invRemove) { const id = button.dataset.invRemove; await changeState(s => { s.inventory = (s.inventory ?? []).filter(i => i.id !== id); }); return; }
    if (button.dataset.memRemove) {
        const pair = currentPeer()?.pair; if (!pair) return;
        pair.memories = (pair.memories ?? []).filter(m => m.id !== button.dataset.memRemove); render(); await persist(); await syncPrompt(); return;
    }
    if (button.dataset.mode) { await changeState(s => { s.mode = button.dataset.mode; }); return; }
    if (button.dataset.wing !== undefined) { await changeState(s => { s.enneagram = cleanEnneagram({ ...cleanEnneagram(s.enneagram), wing: button.dataset.wing }); }); return; }
    if (button.dataset.action === 'mood-undo-last') {
        const ch = target(), st = getState(ch), rec = lastMoodRec(ch); if (!st || !rec) return;
        const back = untrack(moodTarget(st), rec.m);
        if (rec.q) st.moodQuiet = structuredClone(rec.q);
        // Kept in the record (so the reply isn't applied again), with nothing left to apply.
        rec.m = {}; rec.f = []; rec.undone = true; st.revision = (st.revision || 0) + 1;
        run.status = back.length ? `Undid what the last reply did to ${back.length} feeling${back.length === 1 ? '' : 's'}.` : 'Nothing to undo: those feelings were changed by hand since.';
        render(); await persist(st); await syncPrompt(); renderStatus(); return;
    }
    if (button.dataset.scope) { const k = button.dataset.scope; await changeState(s => { s.readScope = cleanScope({ ...s.readScope, [k]: !cleanScope(s.readScope)[k] }); }); return; }
    if (button.dataset.readerMsgs) { settings().sceneMessages = Number(button.dataset.readerMsgs); ctx().saveSettingsDebounced(); render(); return; }
    if (button.dataset.wantDone || button.dataset.wantRestore) {
        const id = button.dataset.wantDone || button.dataset.wantRestore;
        await changeState(s => { const w = s.wants.find(x => x.id === id); if (w) w.done = Boolean(button.dataset.wantDone); }); return;
    }
    if (button.dataset.wantRemove) { const id = button.dataset.wantRemove; await changeState(s => { s.wants = s.wants.filter(w => w.id !== id); }); return; }
    // The story's suggestions and its "came true" calls.
    if (button.dataset.wantSuggest) { const t = button.dataset.wantSuggest; await changeState(s => { s.wants = cleanWants([...s.wants, { id: newId(), kind: 'want', text: t, value: 55 }]); }); return; }
    // 2.0.62: take a want from the meters away for good in this chat, or bring them all back.
    if (button.dataset.autoOff) { const k = button.dataset.autoOff; await changeState(s => { s.autoOff = [...new Set([...(s.autoOff ?? []), k])].slice(0, 40); }); return; }
    if (button.dataset.autoOffClear) { await changeState(s => { s.autoOff = []; }); return; }
    if (button.dataset.wantDismiss) { const t = button.dataset.wantDismiss; await changeState(s => { s.wantsDismissed = [...new Set([...(s.wantsDismissed ?? []), t.toLowerCase()])].slice(-40); }); return; }
    if (button.dataset.wantNotyet) { const id = button.dataset.wantNotyet, at = Number(button.dataset.at); await changeState(s => { const w = s.wants.find(x => x.id === id); if (w) w.after = at; }); return; }
    // Tapping the tab or dock section you're already on scrolls back to the top.
    const toTop = () => { ui.panel?.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    // 2.0.39: the tapped tab or dock button lights at once; the page it opens is drawn on the next frame.
    if (button.dataset.tab) { if (button.dataset.tab === ui.tab && ui.who !== 'story') { toTop(); return; } pressNow(button, '[data-tab]'); openTab(button.dataset.tab); return; }
    // The dock (2.0): Tonight, each person's page, Us, Story and Music. A person's page opens on the chapter last used.
    if (button.dataset.dock) {
        const key = button.dataset.dock; if (dockHere() === key) { if (['char', 'user'].includes(key) && ui.tab !== 'glance' && !ui.settingsOpen) { openTab('glance'); return; } toTop(); return; }
        ui.settingsOpen = false; ui.browsing = false; ui.skillSheet = ''; pressNow(button, '[data-dock]');
        if (key === 'story') { if (ui.who !== 'story') ui.lastWho = ui.who; ui.who = 'story'; ui.nav = true; renderSoon(); return; }
        if (ui.who === 'story') ui.who = ui.lastWho && ui.lastWho !== 'story' ? ui.lastWho : 'char';
        if (key === 'tonight' || key === 'music') { ui.tab = key; ui.nav = true; renderSoon(); return; }
        if (key === 'us') { if (!['char', 'user', 'cast'].includes(ui.who)) ui.who = 'char'; const t = ui.lastTab?.us; openTab(['dyn', 'rel', 'turn', 'intimacy'].includes(t) && !(t === 'dyn' && ui.who === 'cast') ? t : ui.who === 'cast' ? 'rel' : 'dyn'); return; }
        ui.who = key; ui.selectedPeer = ''; ui.removingRelation = ''; ui.castAction = '';
        const tabs = tabsFor(ui.who).map(([k]) => k).filter(k => dockOf(k) === 'person');
        openTab(tabs.includes(ui.lastTab?.person) ? ui.lastTab.person : tabs[0]); return;
    }
    // 5: Difficulty sets every dial under it at once; Bond speed is the character's Pace.
    if (button.dataset.storyDifficulty !== undefined) { const i = Number(button.dataset.storyDifficulty), p = DIFF_PRESETS[i]; if (!p) return;
        await changeState(s => { s.dials = { ...s.dials, difficulty: i, ...Object.fromEntries(DIFF_KEYS.map((k, j) => [k, p[j]])) }; }); return; }
    if (button.dataset.herNeedsSelf !== undefined) { const st = getUserState(); if (!st) return; const p = cleanProfile5(st.profile5);
        st.profile5 = cleanProfile5({ ...p, needsSelf: !(p.needsSelf === true) }); st.revision = (st.revision ?? 0) + 1; await persist(st); await syncPrompt(); render(); return; }
    if (button.dataset.needOff) { const [who, id] = button.dataset.needOff.split(':'), st = who === 'user' ? getUserState() : getState(target()); if (!st) return;
        const p = cleanProfile5(st.profile5), off = new Set(p.needsOff); if (off.has(id)) off.delete(id); else off.add(id);
        st.profile5 = cleanProfile5({ ...p, needsOff: [...off] }); st.revision = (st.revision ?? 0) + 1; await persist(st); await syncPrompt(); render(); return; }
    if (button.dataset.bondSpeed) { const v = button.dataset.bondSpeed; await editBond(b => { b.pace = MOOD_PACE[v] ? v : 'steady'; }); render(); return; }
    if (button.dataset.storyDials) { const key = button.dataset.storyDials, v = Number(button.dataset.step); await changeState(s => { s.dials = { ...s.dials, [key]: v }; }); return; }
    if (button.dataset.storyDial !== undefined) { const v = Number(button.dataset.storyDial); await changeState(s => { s.dial = v; }); return; }
    if (button.dataset.usSide) { ui.who = button.dataset.usSide; if (ui.who === 'cast' && ui.tab === 'dyn') ui.tab = 'rel'; if (button.dataset.castId) ui.selectedCastId = button.dataset.castId; ui.selectedPeer = ''; ui.removingRelation = ''; ui.nav = true; render(); return; }
    // A moon on a row: its strength, or the dark new moon (and the brightest lit one tapped again) for 0.
    // In dynamic mode a hand-set feeling is pinned so the story leaves it alone; set to 0 it's let go.
    if (button.dataset.moon && await moon5(button)) return;
    if (button.dataset.moon) {
        const id = button.dataset.moon, now = viewState()?.moods?.[id] ?? 0, v = Number(button.dataset.v) || 0, next = v && level(now) === level(v) ? 0 : v;
        await changeState(s => { const was = s.moods[id] ?? 0; s.moods[id] = next; if (!s.loadout.includes(id)) s.loadout.push(id); if (ui.who === 'char' && s.mode === 'dynamic') s.pins[id] = next > 0; markCut(s, id, was, next); if (next > 0 && !was && (settings().factOpposites !== false || BY_ID[id]?.category === 'viewpoint')) clearOpposites(s, id); }); return;
    }
    // An author's part: both (empty), narration only or dialogue only.
    if (button.dataset.authorRole) {
        const id = button.dataset.authorRole, role = button.dataset.role;
        await changeState(s => { s.authorRole = { ...(s.authorRole ?? {}) }; if (role) s.authorRole[id] = role; else delete s.authorRole[id]; }); return;
    }
    // The \u2715 beside a chip at the top: takes that mood, trait or turn-on off, with one step back.
    if (button.dataset.chipOff || button.dataset.action === 'chip-undo') {
        const kind = tabKind(), u = ui.chipUndo;
        if (button.dataset.action === 'chip-undo') {
            if (!u) return; ui.chipUndo = null;
            await changeState(s => { if (u.turn) s.prefs = { ...(s.prefs ?? {}), [u.id]: u.v }; else { s.moods[u.id] = u.v; if (u.pin) s.pins[u.id] = true; markCut(s, u.id, 0, u.v); } }); return;
        }
        const raw = button.dataset.chipOff, turn = raw.startsWith('turn:'), id = turn ? raw.slice(5) : raw, st = viewState(); if (!st) return;
        if (!turn && await off5(id)) return;
        const v = turn ? st.prefs?.[id] ?? 0 : st.moods?.[id] ?? 0; if (!v) return;
        ui.chipUndo = { who: ui.who, kind, id, v, turn, pin: !turn && Boolean(st.pins?.[id]), label: turn ? TURN_BY_ID[id]?.label ?? id : BY_ID[id]?.label ?? id };
        await changeState(s => { if (turn) { s.prefs = { ...(s.prefs ?? {}) }; delete s.prefs[id]; } else { const was = s.moods[id] ?? 0; s.moods[id] = 0; s.pins[id] = false; markCut(s, id, was, 0); } }); return;
    }
    // Author blends (Story tab), saved per character: use one, delete one (with one step back), or save what's on now.
    if (button.dataset.blendUse !== undefined || button.dataset.blendDel !== undefined || ['blend-save', 'blend-undo'].includes(button.dataset.action)) {
        const ch = target(); if (!ch) return;
        const key = `char:${ch.avatar}`, all = settings().authorBlends, list = [...(all[key] ?? [])], save = () => { all[key] = list; ctx().saveSettingsDebounced(); };
        if (button.dataset.blendUse !== undefined) {
            const b = list[Number(button.dataset.blendUse)]; if (!b) return;
            await changeState(s => {
                for (const m of MOODS) if (m.books && (s.moods[m.id] ?? 0) > 0) s.moods[m.id] = 0;
                for (const [id, v] of Object.entries(b.authors)) if (BY_ID[id]?.books) { s.moods[id] = v; if (!s.loadout.includes(id)) s.loadout.push(id); }
                s.authorRole = { ...(b.roles ?? {}) };
            });
            run.status = `Using the ${b.name} blend.`; renderStatus(); return;
        }
        if (button.dataset.blendDel !== undefined) {
            const i = Number(button.dataset.blendDel), [gone] = list.splice(i, 1); if (!gone) return;
            ui.blendUndo = { avatar: ch.avatar, blend: gone, at: i }; save(); render(); return;
        }
        if (button.dataset.action === 'blend-undo') {
            const u = ui.blendUndo; if (!u || u.avatar !== ch.avatar) return;
            list.splice(Math.min(u.at, list.length), 0, u.blend); ui.blendUndo = null; save(); render(); return;
        }
        const st = viewState(), authors = Object.fromEntries(MOODS.filter(m => m.books && (st?.moods?.[m.id] ?? 0) > 0).map(m => [m.id, st.moods[m.id]]));
        if (!Object.keys(authors).length) return;
        const typed = String(ui.panel.querySelector('[data-blend-name]')?.value ?? '').replace(/[<>]/g, '').trim().slice(0, 40);
        const name = typed || Object.keys(authors).map(id => BY_ID[id].label.split(' ').at(-1)).slice(0, 3).join(' + ');
        const roles = Object.fromEntries(Object.entries(st.authorRole ?? {}).filter(([id]) => authors[id]));
        const same = list.findIndex(b => b.name.toLowerCase() === name.toLowerCase());
        if (same >= 0) list[same] = { name, authors, roles }; else list.push({ name, authors, roles });
        ui.blendUndo = null; save(); run.status = `Saved the ${name} blend for ${ch.name}.`; render(); renderStatus(); return;
    }
    // 5.1.44: combos on the Scene page: Off / Some / More for this character, retire a pairing with the x, or bring them back.
    if (button.dataset.comboLevel || button.dataset.comboRetire || button.dataset.comboUnretire) {
        const ch = target(); if (!ch) return;
        const key = `char:${ch.avatar}`;
        if (button.dataset.comboLevel) (settings().combos5 ??= {})[key] = button.dataset.comboLevel;
        else if (button.dataset.comboRetire) { const all = settings().combosRetired ??= {}; all[key] = [...new Set([...(all[key] ?? []), button.dataset.comboRetire])].slice(-200); }
        else if (settings().combosRetired) delete settings().combosRetired[key];
        render(); ctx().saveSettingsDebounced(); await syncPrompt(); return;
    }
    // 5.1.52: two sides (craving and power) for this character, and how he takes her brattiness.
    if (button.dataset.twoSides || button.dataset.twoBrat) {
        const ch = target(); if (!ch) return;
        if (button.dataset.twoSides) (settings().twoSides ??= {})[`char:${ch.avatar}`] = button.dataset.twoSides === 'off' ? 'off' : 'on';
        else (settings().twoSidesBrat ??= {})[`char:${ch.avatar}`] = ['encourage', 'tame', 'off'].includes(button.dataset.twoBrat) ? button.dataset.twoBrat : 'encourage';
        render(); ctx().saveSettingsDebounced(); await syncPrompt(); return;
    }
    // 5.1.49: specific 1960s lines for this character: every reply too, or only as combos.
    if (button.dataset.periodEvery) {
        const ch = target(); if (!ch) return;
        (settings().periodEvery ??= {})[`char:${ch.avatar}`] = button.dataset.periodEvery === 'every' ? 'every' : 'combo';
        render(); ctx().saveSettingsDebounced(); await syncPrompt(); return;
    }
    // 5.1.44: a period line that only goes when kept by hand, kept or let go for this person.
    if (button.dataset.periodKeep) {
        const ch = target(); if (!ch) return;
        const key = `char:${ch.avatar}`, k = periodWho(), all = settings().periodKeep ??= {}, keep = new Set(all[key]?.[k] ?? []), id = button.dataset.periodKeep;
        if (keep.has(id)) keep.delete(id); else keep.add(id);
        all[key] = { ...(all[key] ?? {}), [k]: [...keep] };
        render(); ctx().saveSettingsDebounced(); await syncPrompt(); return;
    }
    // The Setting tab (2.0.6): look at another era set, switch a whole set on or off for this chat, or pick the place.
    if (button.dataset.periodSet) { ui.periodSet = button.dataset.periodSet; render(); return; }
    if (button.dataset.periodUse || button.dataset.periodPlace) {
        const ch = target(); if (!ch) return;
        const key = `char:${ch.avatar}`, all = settings().periodSets ??= {}, choice = { on: { ...(all[key]?.on ?? {}) }, place: all[key]?.place ?? '' };
        if (button.dataset.periodPlace) choice.place = button.dataset.periodPlace;
        else { const x = button.dataset.periodUse; choice.on[x] = !settingFor(storyEra()?.id, all[key]).sets.includes(x); }
        all[key] = choice;
        render(); ctx().saveSettingsDebounced(); await syncPrompt(); return;
    }
    // The Setting tab: one line on or off for this person, a whole category, or a quick preset (the set on view only).
    if (button.dataset.periodLine || button.dataset.periodCat || button.dataset.periodPreset) {
        const ch = target(); if (!ch) return;
        const key = `char:${ch.avatar}`, k = periodWho(), all = settings().periodOff ??= {};
        const off = periodOff(ch, k), mine = periodFor(pronounsFor(ch, bondData(ch))[k], browsedSet(ch), settingFor(storyEra()?.id, periodChoice(ch)).place);
        if (button.dataset.periodLine) { const id = button.dataset.periodLine; if (off.has(id)) off.delete(id); else off.add(id); }
        else if (button.dataset.periodCat) for (const l of mine.filter(l => l.cat === button.dataset.periodCat)) { if (button.dataset.periodTo === 'off') off.add(l.id); else off.delete(l.id); }
        else { off.clear(); const p = button.dataset.periodPreset; for (const l of mine) if (p === 'none' || (p === 'apart' && l.world)) off.add(l.id); }
        all[key] = { ...(all[key] ?? {}), [k]: [...off] };
        render(); ctx().saveSettingsDebounced(); await syncPrompt(); return;
    }
    // Crimes (2.0.64): a tap on where one stands, or who has their back. A tap is stamped with the newest message, so a
    // later story step can still move it.
    if (button.dataset.crimeSet) { const k = button.dataset.crimeSet, f = button.dataset.crimeField, v = button.dataset.crimeValue, at = Math.max(-1, (ctx().chat?.length ?? 0) - 1);
        await changeState(s => { const set = cleanCrimeSet(s.crimeSet); set[k] = { ...(set[k] ?? {}), [f]: f === 'gone' ? true : v, ...(f === 'state' ? { pos: at } : {}) }; s.crimeSet = cleanCrimeSet(set); }); return; }
    // 2.0.68: the Add a crime form writes one line in the usual shape; Remove takes your own line back out.
    if (button.dataset.crimePick) { for (const b of button.parentElement.querySelectorAll('[data-crime-pick]')) b.setAttribute('aria-pressed', String(b === button)); return; }
    if (button.dataset.action === 'crime-add') { const box = button.closest('.mw-crime-add'), at = f => box?.querySelector(`[data-crime-new="${f}"]`);
        const val = f => String(at(f)?.value ?? at(f)?.querySelector('[aria-pressed="true"]')?.dataset.crimePick ?? '').replace(/[\/\n]/g, ' ').trim();
        const what = val('what'), victim = val('victim'); if (!what && !victim) { box?.querySelector('[data-crime-new="what"]')?.focus(); return; }
        const then = [...(box?.querySelectorAll('[data-new-step]') ?? [])].map(x => x.dataset.newStep);
        const line = [(val('kind') === 'other' ? what || victim : `${val('kind')} ${what}`).trim(), ...(victim ? [`victims: ${victim}`] : []), ...(then.length ? [`then: ${then.join(', ')}`] : []), ...(val('when') === 'past' ? ['past'] : []), val('look'), val('ends'), val('her')].join(' / ');
        ui.crimeAddOpen = false; ui.crimeKind = null;
        await changeState(s => { s.crimes = cleanCrimes([String(s.crimes ?? '').trim(), line].filter(Boolean).join('\n')); }); return; }
    if (button.dataset.newStep) { button.remove(); return; }
    if (button.dataset.crimeChainDel) { const k = button.dataset.crimeChainDel, i = Number(button.dataset.chainI), chain = (button.dataset.chain ? button.dataset.chain.split(',') : []).filter((_, j) => j !== i);
        await changeState(s => { const set = cleanCrimeSet(s.crimeSet); set[k] = { ...(set[k] ?? {}), chain }; s.crimeSet = cleanCrimeSet(set); }); return; }
    if (button.dataset.crimeRemove !== undefined) { const i = Number(button.dataset.crimeRemove);
        await changeState(s => { s.crimes = cleanCrimes(String(s.crimes ?? '').split('\n').filter((_, k) => k !== i).join('\n')); }); return; }
    if (button.dataset.crimeSuggest) { ui.crimeKind = button.dataset.crimeSuggest; ui.crimeAddOpen = true; render(); ui.panel.querySelector('[data-crime-new="what"]')?.focus(); return; }
    if (button.dataset.crimeAcc) { const k = button.dataset.crimeAcc, nm = button.dataset.accName;
        await changeState(s => { const set = cleanCrimeSet(s.crimeSet), acc = { ...(set[k]?.acc ?? {}) }; if (acc[nm]) delete acc[nm]; else acc[nm] = 'loyal'; set[k] = { ...(set[k] ?? {}), acc }; s.crimeSet = cleanCrimeSet(set); }); return; }
    if (button.dataset.crimeLoyal) { const k = button.dataset.crimeLoyal, nm = button.dataset.accName, v = button.dataset.loyal;
        await changeState(s => { const set = cleanCrimeSet(s.crimeSet); set[k] = { ...(set[k] ?? {}), acc: { ...(set[k]?.acc ?? {}), [nm]: v } }; s.crimeSet = cleanCrimeSet(set); }); return; }
    if (button.dataset.action === 'ev-add') { ui.evDraft = true; render(); ui.panel.querySelector('[data-ev-line="new"]')?.focus(); return; }
    if (button.dataset.evDel) { const k = button.dataset.evDel, line = button.dataset.evLineDel;
        await changeState(s => { if (line !== '') { const list = cleanEvidence(s.evidence); list.splice(Number(line), 1); s.evidence = list; } else s.evidenceSet = cleanEvidenceSet({ ...(s.evidenceSet ?? {}), [k]: { ...(s.evidenceSet?.[k] ?? {}), gone: true } }); }); return; }
    if (button.dataset.placeLore) { const v = button.dataset.placeLore.slice(0, 40); await changeState(s => { s.places = [...new Set([...(s.places ?? []), v])].slice(0, 12); }); return; }
    if (button.dataset.evWhere && lorePlacesHas(button.dataset.evValue)) { const k = button.dataset.evWhere, v = button.getAttribute('aria-pressed') === 'true' ? '' : button.dataset.evValue;
        await changeState(s => { if (v) s.places = [...new Set([...(s.places ?? []), v])].slice(0, 12); const set = cleanEvidenceSet(s.evidenceSet); set[k] = { ...(set[k] ?? {}), where: v }; s.evidenceSet = cleanEvidenceSet(set); }); return; }
    if (button.dataset.condClear) { const id = button.dataset.condClear, at = Math.max(0, (ctx().chat?.length ?? 1) - 1); await changeState(s => { s.condCleared = { ...(s.condCleared ?? {}), [id]: at }; }); return; }
    if (button.dataset.evWhere) { const k = button.dataset.evWhere, v = button.getAttribute('aria-pressed') === 'true' ? '' : button.dataset.evValue;
        await changeState(s => { const set = cleanEvidenceSet(s.evidenceSet); set[k] = { ...(set[k] ?? {}), where: v }; s.evidenceSet = cleanEvidenceSet(set); }); return; }
    if (button.dataset.evState || button.dataset.evHide || button.dataset.evKnows || button.dataset.evTrophy) {
        const k = button.dataset.evState || button.dataset.evHide || button.dataset.evKnows || button.dataset.evTrophy, v = button.dataset.evValue, at = Math.max(-1, (ctx().chat?.length ?? 0) - 1);
        await changeState(s => { const set = cleanEvidenceSet(s.evidenceSet), x = { ...(set[k] ?? {}) };
            if (button.dataset.evState) { x.state = v; x.pos = at; } else if (button.dataset.evHide) x.hide = v;
            else if (button.dataset.evKnows) { x.heKnows = v === 'yes'; x.knowsAt = at; } else x.trophy = button.getAttribute('aria-pressed') !== 'true';
            set[k] = x; s.evidenceSet = cleanEvidenceSet(set); }); return; }
    if (button.dataset.trophyPick) { const v = button.dataset.trophyPick; await changeState(s => { s.trophyPick = v; }); return; }
    if (button.dataset.crimeView) { const v = button.dataset.crimeView; await changeState(s => { s.crimeView = v; }); return; }
    if (button.dataset.crimeCover) { const v = button.dataset.crimeCover; await changeState(s => { s.crimeCover = v; }); return; }
    if (button.dataset.secretSet) { const k = button.dataset.secretSet, state = button.dataset.secretState, at = Math.max(-1, (ctx().chat?.length ?? 0) - 1); await changeState(s => { s.secretSet = { ...(s.secretSet ?? {}), [k]: { state, pos: at } }; }); return; }
    // Story groups shown or hidden (Settings \u203a Panel): one tap each. What's already on in a hidden group still sends.
    // Read the card (2.0): ask, show the suggestions as chips, add the kept ones.
    if (button.dataset.action === 'card-read') { if (button.dataset.cardWho) { ui.who = button.dataset.cardWho; ui.tab = 'profile'; } const who = ui.who === 'user' ? 'user' : ui.who === 'cast' ? 'cast' : 'char', name = who === 'user' ? playerName() : who === 'cast' ? selectedCast()?.name : target()?.name; if (who === 'cast') await loadLoreBook(target()).catch(() => null); const p = readCard(who, name, who === 'cast' ? castLoreText(selectedCast()) : ''); render(); await p; render(); return; }
    if (button.dataset.action === 'direct') { const text = ui.panel.querySelector('[data-direct-text]')?.value.trim(); if (!text) return; const p = directScene(text); render(); await p; render(); return; }
    if (button.dataset.directPick) { const i = ui.direct?.items?.[Number(button.dataset.directPick)]; if (i) i.on = !i.on; render(); return; }
    if (button.dataset.directHold) { const i = ui.direct?.items?.[Number(button.dataset.directHold)]; if (i) { i.hold = !i.hold; if (i.hold) i.on = true; } render(); return; }
    if (button.dataset.writerTo !== undefined) {
        const p = switchWriter(button.dataset.writerTo); render();
        try { await p; run.status = ''; } catch (err) { run.status = err?.message ?? String(err); }
        render(); renderStatus(); return;
    }
    if (button.dataset.action === 'arc-pick') { ui.arcPick = !ui.arcPick; render(); return; }
    if (button.dataset.arcStart || button.dataset.arcSkip || button.dataset.arcMarkOff || ['arc-hold', 'arc-next', 'arc-end'].includes(button.dataset.action)) {
        const story = getStoryState(); if (!story) return; const now = arcNow(target());
        if (button.dataset.arcStart) { story.enabled = true; story.arc = { id: button.dataset.arcStart, from: Math.max(0, (liveChat()?.length ?? 1) - 1), pushed: 0, held: null }; ui.arcPick = false; }
        if (button.dataset.arcSkip) story.arcSkip = [...new Set([...(story.arcSkip ?? []), button.dataset.arcSkip])];
        if (button.dataset.arcMarkOff) story.arcMarks = (story.arcMarks ?? []).filter((_, i) => i !== Number(button.dataset.arcMarkOff));
        if (story.arc && button.dataset.action === 'arc-hold') story.arc.held = Number.isInteger(story.arc.held) ? null : now?.stage ?? 0;
        if (story.arc && button.dataset.action === 'arc-next') { story.arc.pushed = (story.arc.pushed ?? 0) + 1; if (Number.isInteger(story.arc.held)) story.arc.held++; }
        if (button.dataset.action === 'arc-end') story.arc = null;
        render(); await persist(story); await syncPrompt(); return;
    }
    if (button.dataset.action === 'direct-cancel') { ui.direct = null; render(); return; }
    if (button.dataset.action === 'direct-apply') { await applyDirect(); render(); return; }
    if (button.dataset.cardPick) { const i = ui.cardRead?.items?.[Number(button.dataset.cardPick)]; if (i) i.on = !i.on; render(); return; }
    if (button.dataset.action === 'card-cancel') { ui.cardRead = null; render(); return; }
    if (button.dataset.action === 'card-apply') { const story = getStoryState(); await changeState(s => applyCard(s, ['user', 'cast'].includes(ui.who) ? null : story)); return; }
    if (button.dataset.action === 'voice-add') { ui.voiceDraft = true; render(); ui.panel.querySelector('[data-voice-line="new"]')?.focus(); return; }
    if (button.dataset.voiceDel) { const i = Number(button.dataset.voiceDel); ui.voiceSpecific = null; await changeState(s => { const list = cleanVoice(s.voice, s.speechLines); list.splice(i, 1); s.voice = list; }); return; }
    if (button.dataset.voiceMoodPick) { const [i, id] = button.dataset.voiceMoodPick.split(':'); ui.voiceSpecific = Number(i);
        await changeState(s => { const list = cleanVoice(s.voice, s.speechLines); const x = list[Number(i)]; if (!x || x.m.includes(id) || x.m.length >= 6) return; x.m.push(id); x.g = ''; s.voice = cleanVoice(list); });
        ui.panel.querySelector(`[data-voice-mood-search="${i}"]`)?.focus({ preventScroll: true }); return; }
    if (button.dataset.voiceMem) { const i = Number(button.dataset.voiceMem); await changeState(s => { const x = cleanVoice(s.voice, s.speechLines)[i]; if (!x?.t) return;
        const list = cleanMemories(s.memoryList, s.memories), at = list.findIndex(m => voiceIsMemory(x.t, m.t));
        if (at >= 0) list.splice(at, 1); else list.unshift({ id: newMemId(), k: 'dialogue', t: x.t.trim(), w: '' });
        s.memoryList = cleanMemories(list); delete s.memories; }); return; }
    if (button.dataset.pastChance) { const v = button.dataset.pastChance; await changeState(s => { s.memoryChance = v; }); return; }
    if (button.dataset.pastNewKind) { ui.pastKind = button.dataset.pastNewKind; render(); ui.panel.querySelector('[data-past-new]')?.focus({ preventScroll: true }); return; }
    if (button.dataset.pastEdit) { ui.pastEdit = ui.pastEdit === button.dataset.pastEdit ? '' : button.dataset.pastEdit; render(); return; }
    if (button.dataset.pastKind) { const [id, k] = button.dataset.pastKind.split(':'); await changeState(s => { const list = cleanMemories(s.memoryList, s.memories), m = list.find(x => x.id === id); if (m) m.k = k; s.memoryList = cleanMemories(list); delete s.memories; }); return; }
    if (button.dataset.pastRemove) { const id = button.dataset.pastRemove; ui.pastEdit = ''; await changeState(s => { s.memoryList = cleanMemories(s.memoryList, s.memories).filter(m => m.id !== id); delete s.memories; }); return; }
    if (button.dataset.pastGo !== undefined) { ui.tab = 'memories'; render(); return; }
    if (button.dataset.voiceMoodDel) { const [i, id] = button.dataset.voiceMoodDel.split(':'); ui.voiceSpecific = Number(i); await changeState(s => { const list = cleanVoice(s.voice, s.speechLines); const x = list[Number(i)]; if (!x) return; x.m = x.m.filter(m => m !== id); s.voice = cleanVoice(list); });
        return; }
    if (button.dataset.action === 'secret-add') { ui.secretDraft = true; render(); ui.panel.querySelector('[data-secret-line="new"]')?.focus(); return; }
    if (button.dataset.secretDel) { const i = Number(button.dataset.secretDel); await changeState(s => { const lines = secretList(s).map(x => x.text); lines.splice(i, 1); s.secrets = cleanSecrets(lines.join('\n')); }); return; }
    // 5.1.33: story-added secrets: Keep copies one into your list, \u2715 removes it (kept out if the story names it again),
    // Bring back returns a past one to hidden.
    if (button.dataset.affairHold) { const v = button.dataset.affairHold; await changeState(s => { s.affairHold = v; }); return; }
    if (button.dataset.affairStakes) { const v = button.dataset.affairStakes; await changeState(s => { s.affairStakes = v; }); return; }
    if (button.dataset.affairStage) { const v = button.dataset.affairStage; await changeState(s => { s.affairStage = v; }); return; }
    if (button.dataset.affairTalk) { const v = button.dataset.affairTalk; await changeState(s => { s.affairTalk = v; }); return; }
    if (button.dataset.affairSize) { const v = button.dataset.affairSize; await changeState(s => { s.affairSize = v; }); return; }
    if (button.dataset.affairTraces) { const v = button.dataset.affairTraces; await changeState(s => { s.affairTraces = v; }); return; }
    if (button.dataset.secretKeep) { const t = button.dataset.text ?? ''; await changeState(s => { const lines = secretList(s).map(x => x.text); if (t && !lines.includes(t) && lines.length < 6) lines.push(t); s.secrets = cleanSecrets(lines.join('\n')); }); return; }
    if (button.dataset.affairLineDrop) { const k = button.dataset.affairLineDrop; await changeState(s => { s.affairLineDrop = [...new Set([...(s.affairLineDrop ?? []), k])].slice(-40); }); return; }
    if (button.dataset.secretDrop) { const k = button.dataset.secretDrop; await changeState(s => { s.secretDrop = [...new Set([...(s.secretDrop ?? []), k])].slice(-40); }); return; }
    if (button.dataset.secretBack) { const k = button.dataset.secretBack, at = Math.max(-1, (ctx().chat?.length ?? 0) - 1); await changeState(s => { s.secretSet = { ...(s.secretSet ?? {}), [k]: { state: 'hidden', pos: at } }; }); return; }
    if (button.dataset.secretWho) { const k = button.dataset.secretWho, nm = button.dataset.secretName;
        await changeState(s => { const list = s.secretWho?.[k] ?? [], next = list.includes(nm) ? list.filter(x => x !== nm) : [...list, nm].slice(0, 6); s.secretWho = { ...(s.secretWho ?? {}), [k]: next }; }); return; }
    if (button.dataset.f5Del !== undefined || button.dataset.f5Hold || button.dataset.f5Seen || button.dataset.action === 'f5-add') {
        const other = shortName(ui.who === 'user' ? target()?.name ?? '' : playerName());
        await changeState(s => { const p = cleanProfile5(s.profile5);
            if (button.dataset.f5Del !== undefined) p.faces.splice(Number(button.dataset.f5Del), 1);
            else if (button.dataset.f5Hold) { const [i, v] = button.dataset.f5Hold.split(':').map(Number); if (p.faces[i]) p.faces[i].hold = v; }
            else if (button.dataset.f5Seen) { const [to, shows] = button.dataset.f5Seen.split('|'); p.faces.push({ to, shows, hides: '', why: '', hold: 55 }); }
            else p.faces.push({ to: other || 'Strangers', shows: '', hides: '', why: '', hold: 55 });
            s.profile5 = cleanProfile5(p); }); return; }
    if (button.dataset.p5CallDel !== undefined) { const i = Number(button.dataset.p5CallDel);
        await changeState(s => { const p = cleanProfile5(s.profile5); p.calls.splice(i, 1); s.profile5 = cleanProfile5(p); }); return; }
    // A birthday the story passed: Keep folds the new age in; Undo leaves the age as it was. Either way it counts on from today.
    if (button.dataset.p5Age) { const keep = button.dataset.p5Age === 'keep', today = storyDay();
        await changeState(s => { if (keep) { const { age } = ageNow(s, today); if (age != null) s.age = age; } s.profile5 = { ...cleanProfile5(s.profile5), ageDay: today }; }); return; }
    if (button.dataset.action === 'fam-add' || button.dataset.famDel) { const del = button.dataset.famDel;
        await changeState(s => { const list = familyMembers(s); if (del != null) list.splice(Number(del), 1); else list.push({ role: '', name: '', info: '' }); s.family = familyString(list); });
        if (del == null) ui.panel.querySelector(`[data-fam-field="${familyMembers(viewState()).length - 1}:role"]`)?.focus(); return; }
    if (button.dataset.groupHide) { const id = button.dataset.groupHide, list = settings().hiddenGroups ?? [];
        settings().hiddenGroups = list.includes(id) ? list.filter(x => x !== id) : [...list, id]; ctx().saveSettingsDebounced(); render(); return; }
    // Ways of coping (2.0.3): tap to choose, up to six (2.0.6); the first tap replaces the one their traits suggested.
    if (button.dataset.break) { const id = button.dataset.break; await changeState(s => { const list = Array.isArray(s.breaks) ? s.breaks : [];
        s.breaks = list.includes(id) ? list.filter(x => x !== id) : [...list, id].slice(-BREAK_MAX); }); return; }
    // 3.6.1: starts from the ways shown, so the one picked from their traits can be tapped off too ('none' keeps it off).
    if (button.dataset.cope) { const id = button.dataset.cope; await changeState(s => { const now = copesOf(s), list = now.ids;
        const base = id.split(':')[0], next = list.includes(id) ? list.filter(x => x !== id) : [...list.filter(x => x.split(':')[0] !== base), id].slice(-COPE_MAX);
        s.copes = next.length ? next : ['none']; }); return; }
    if (button.dataset.action === 'stress-reset') { const at = Math.max(-1, (ctx().chat?.length ?? 0) - 1); await changeState(s => { s.stressFrom = at; }); return; }
    if (button.dataset.pin) { await changeState(s => { s.pins[button.dataset.pin] = !s.pins[button.dataset.pin]; }); return; }
    // Core traits: up to three, always sent. Starring one that's off puts it on at a clear 60.
    if (button.dataset.core) {
        const id = button.dataset.core, s0 = viewState(), core = cleanCore(s0?.core, s0?.moods);
        if (!core.includes(id) && core.length >= CORE_MAX) { run.status = `Up to ${CORE_MAX} core traits and mind settings: unstar one first.`; renderStatus(); return; }
        await changeState(s => { const now = cleanCore(s.core, s.moods); if (now.includes(id)) s.core = now.filter(x => x !== id); else { if (!(s.moods[id] > 0)) s.moods[id] = 60; if (Array.isArray(s.loadout) && !s.loadout.includes(id)) s.loadout.push(id); s.core = [...now, id]; } }); return;
    }
    // Starred beliefs (Morals & views, Alignment): up to three, sent every reply as what they act on first.
    if (button.dataset.belief) {
        const id = button.dataset.belief, s0 = viewState(), mine = cleanBeliefs(s0?.beliefs, s0?.moods);
        if (!mine.includes(id) && mine.length >= BELIEF_MAX) { run.status = `Up to ${BELIEF_MAX} starred beliefs: unstar one first.`; renderStatus(); return; }
        await changeState(s => { const now = cleanBeliefs(s.beliefs, s.moods); if (now.includes(id)) s.beliefs = now.filter(x => x !== id); else { if (!(s.moods[id] > 0)) s.moods[id] = 60; if (Array.isArray(s.loadout) && !s.loadout.includes(id)) s.loadout.push(id); s.beliefs = [...now, id]; } }); return;
    }
    // A two-sided Mind meter: left is the unhealthy side, right the healthy one, the middle is off.
    if (button.dataset.pole) {
        const id = button.dataset.pole, side = button.dataset.side, v = Number(button.dataset.v) || 0, s0 = viewState();
        const same = side && (s0?.psyLean?.[id] === 'light' ? 'light' : 'dark') === side && (s0?.moods?.[id] ?? 0) > 0 && level(s0.moods[id]) === level(v), next = !side || same ? 0 : v;
        await changeState(s => { const was = s.moods[id] ?? 0; s.moods[id] = next; s.psyLean = { ...(s.psyLean ?? {}) };
            if (next) { s.psyLean[id] = side; if (!s.loadout.includes(id)) s.loadout.push(id); } else delete s.psyLean[id];
            if (ui.who === 'char' && s.mode === 'dynamic') s.pins[id] = next > 0; markCut(s, id, was, next); }); return;
    }
    if (button.dataset.jump) { jumpTo(button.dataset.jump); return; }
    // A result in Search every tab: open its tab and take you to it.
    if (button.dataset.findGo) {
        const go = button.dataset.findGo, [kind] = go.split(':'), rest = go.slice(kind.length + 1);
        ui.findOpen = false; ui.settingsOpen = false;
        if (kind === 'm') { if (BY_ID[rest]?.kind === 'story') ui.who = 'story'; else if (ui.who === 'story') ui.who = 'char'; jumpTo(rest); return; }
        if (kind === 'turn') { if (ui.who === 'story') ui.who = 'char'; jumpTo(go); return; }
        if (ui.who === 'story') ui.who = 'char';
        if (kind === 'period') { if (!['char', 'user'].includes(ui.who)) ui.who = 'char'; ui.tab = 'period'; render(); const row = ui.panel.querySelector(`[data-period-line="${CSS.escape(rest)}"]`); if (row) { const fold = row.closest('details'); if (fold) fold.open = true; row.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return; }
        if (kind === 'skill') { ui.tab = 'skills'; render(); fillLazy(ui.panel); const row = ui.panel.querySelector(`[data-skill-row="${CSS.escape(rest)}"]`); if (row) { const fold = row.closest('details'); if (fold) fold.open = true; row.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return; }
        ui.tab = kind === 'dyn' ? 'dyn' : 'rel'; if (kind === 'dyn') ui.dynBrowse = true; render();
        const box = ui.panel.querySelector(kind === 'dyn' ? '[data-dyn-search]' : '[data-relation-search]');
        if (box) { const fold = box.closest('details'); if (fold) fold.open = true; box.value = kind === 'dyn' ? rest.split(/\{+[a-z]+\}+/i).map(x => x.trim()).sort((a, b) => b.length - a.length)[0].toLowerCase() : rest; box.dispatchEvent(new Event('input', { bubbles: true })); box.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
        else run.status = kind === 'dyn' ? 'Dynamics are on the bond with you: pick yourself in the people list first.' : 'Relationship tags open from a person in the people list.';
        renderStatus(); return;
    }
    switch (button.dataset.action) {
        case 'relation-add': {
            try {
                const typed = castName(ui.panel.querySelector('[data-relation-new]')?.value ?? '');
                const existing = peers().find(p => p.name.toLowerCase() === resolveRelationName(typed).toLowerCase());
                if (existing) { ui.selectedPeer = existing.key; ui.removingRelation = ''; run.status = ''; render(); break; }
                const name = validRelationName(typed);
                const relation = cloneRelationships([{ id: newCastId(), target: name }])[0];
                relationshipList().push(relation); ui.selectedPeer = name; ui.removingRelation = ''; run.status = '';
                render(); await persist(viewState()); await syncPrompt();
            } catch (error) { run.status = error.message; renderStatus(); }
            break;
        }
        case 'rel-swap': {
            const peer = currentPeer(), next = peer && swapTarget(peer); if (!next) break;
            const fromKey = ui.who === 'char' ? (members().length > 1 ? target().name : '{{char}}') : ui.who === 'user' ? '{{user}}' : selectedCast()?.name;
            if (next.avatar) ui.selectedAvatar = next.avatar;
            if (next.castId) ui.selectedCastId = next.castId;
            ui.who = next.who; ui.selectedPeer = fromKey ?? ''; ui.removingRelation = ''; ui.tab = 'rel';
            render(); await syncPrompt(); break;
        }
        case 'find': ui.findOpen = !ui.findOpen; render(); if (ui.findOpen) { ui.panel.scrollTo({ top: 0 }); ui.panel.querySelector('[data-find]')?.focus(); } break;
        case 'settings': ui.settingsOpen = true; render(); ui.panel.scrollTo({ top: 0 }); break;
        case 'settings-panel': { ui.settingsOpen = true; render(); const box = ui.panel.querySelector('[data-settings="panel"]'); if (box) { box.open = true; box.scrollIntoView({ block: 'start' }); } break; }
        // The token pill opens Settings at What is sent, where the meter splits the count.
        // 4.3.3: the token pill opens the Note page (Story > Note); its link opens the whole note in Settings as before.
        case 'tokens': { ui.settingsOpen = false; ui.storyPage = 'note'; if (ui.who !== 'story') ui.lastWho = ui.who; ui.who = 'story'; ui.nav = true; render(); break; }
        case 'note-full': { ui.settingsOpen = true; render(); renderPreview(); const sent = ui.panel.querySelector('[data-settings="sent"]'); if (sent) { sent.open = true; sent.scrollIntoView({ block: 'start' }); } break; }
        case 'launch-reset': setLaunch({ x: null, y: null, show: true }); render(); break;
        case 'board-memories-delete': {
            const ch = target(), pair = getPair(`char:${ch?.avatar}`, 'user'), n = boardMemoryCount(ch); if (!pair || !n) break;
            if (!confirm(`Delete the ${n} memor${n === 1 ? 'y' : 'ies'} the board saved for ${ch.name} and ${playerName()}? Memories you added or edited stay.`)) break;
            pair.memories = pair.memories.filter(m => !untouchedMemory(m));
            run.status = `Deleted ${n} saved memor${n === 1 ? 'y' : 'ies'}.`; render(); await persist(); await syncPrompt(); break;
        }
        case 'unpin-all': {
            const n = pinCounts(), words = n ? pinWords(n) : '', scope = button.dataset.scope ?? 'all'; if (!words) break;
            if (scope === 'all' && !confirm(`Unpin everything in this chat? That's ${words}. Values stay where they are and can move again.`)) break;
            run.status = `Unpinned ${await clearAllPins(scope)}.`; renderStatus(); break;
        }
        case 'board-edit': ui.boardEditing = true; ui.boardFocus = ''; render(); ui.panel.querySelector('[data-board-field]')?.scrollIntoView({ block: 'center' }); break;
        case 'board-edit-done': ui.boardEditing = false; render(); break;
        case 'settings-close': ui.settingsOpen = false; render(); break;
        case 'combo-add': {
            const val = sel => ui.panel.querySelector(sel)?.value?.trim() ?? '';
            const combo = { id: newId(), a: val('[data-combo-a]'), b: val('[data-combo-b]'), name: val('[data-combo-name]'), text: val('[data-combo-text]') };
            if (!combo.a || !combo.b || !combo.name) { run.status = 'A combo needs two things and a name.'; renderStatus(); break; }
            await changeState(s => { s.combos = cleanCombos([...cleanCombos(s.combos), combo]); }); break;
        }
        case 'want-add': {
            const kind = button.dataset.kind, field = ui.panel.querySelector(`[data-want-new="${kind}"]`);
            const t = field?.value.replace(/\s+/g, ' ').trim().slice(0, 120); if (!t || !WANT_KINDS.includes(kind)) break;
            await changeState(s => { s.wants = cleanWants([...s.wants, { id: newId(), kind, text: t, value: 50 }]); });
            ui.panel.querySelector(`[data-want-new="${kind}"]`)?.focus(); break;
        }
        case 'scene-mark': { const meta = ctx().chatMetadata[KEY]; if (!meta) break; meta.sceneStart = Math.max(0, ctx().chat.length - 1); run.status = 'New scene marked. The reader ignores everything before it.'; render(); await persist(); break; }
        case 'scene-clear': { const meta = ctx().chatMetadata[KEY]; if (meta) delete meta.sceneStart; render(); await persist(); break; }
        case 'browse': ui.browsing = true; ui.search = ''; render(); ui.panel.querySelector('.mw-search')?.focus(); break;
        case 'browse-done': ui.browsing = false; ui.search = ''; render(); break;
        case 'requests-clear': clearRequestLog(); clearStoppedRequest(); render(); break;
        case 'requests-copy': void copyText(stoppedRequestText()); break;
        case 'requests-copy-short': { const last = (ctx().chat ?? []).at(-1); void copyText(stoppedRequestShort(last && !last.is_user && !last.is_system ? String(last.mes ?? '') : '')); break; }
        case 'past-add': {
            const field = ui.panel.querySelector('[data-past-new]'), t = field?.value.replace(/\s+/g, ' ').trim().slice(0, 2000); if (!t) break;
            const k = ui.pastKind ?? 'dialogue';
            field.value = '';
            await changeState(s => { const list = cleanMemories(s.memoryList, s.memories); list.unshift({ id: newMemId(), k, t, w: '' }); s.memoryList = cleanMemories(list); delete s.memories; });
            const again = ui.panel.querySelector('[data-past-new]'); if (again) { again.value = ''; again.focus(); } break;
        }
        case 'inv-add': {
            const t = ui.panel.querySelector('[data-inv-new]')?.value.replace(/\s+/g, ' ').trim().slice(0, 60); if (!t) break;
            await changeState(s => { (s.inventory ??= []).push({ id: newId(), text: t, note: '', carried: true }); });
            ui.panel.querySelector('[data-inv-new]')?.focus(); break;
        }
        case 'mem-add': {
            const peer = currentPeer(), field = ui.panel.querySelector('[data-mem-new]');
            const t = field?.value.replace(/\s+/g, ' ').trim().slice(0, 160); if (!peer || !t) break;
            const other = keyForTarget(peer.key);
            const pair = getPair(personKeyOfSubject(), other, true, other.startsWith('name:') ? { [other]: peer.name } : {});
            (pair.memories ??= []).push({ id: newId(), text: t, value: 50, who: 'both' });
            render(); await persist(); await syncPrompt(); break;
        }
        case 'cast-new': ui.castAction = ui.castAction === 'adding' ? '' : 'adding'; render(); ui.panel.querySelector('[data-cast-new]')?.focus(); break;
        case 'relation-rename': {
            try {
                const relation = selectedRelation(); if (!relation) break;
                relation.target = validRelationName(ui.panel.querySelector('[data-relation-target]')?.value ?? '', relation.id);
                render(); await persist(viewState()); await syncPrompt();
            } catch (error) { run.status = error.message; renderStatus(); }
            break;
        }
        case 'relation-remove': ui.removingRelation = 'relation'; render(); break;
        case 'pair-clear': ui.removingRelation = 'pair'; render(); break;
        case 'pair-clear-confirm': {
            const peer = currentPeer(); const meta = ctx().chatMetadata[KEY];
            if (peer && meta?.pairs) delete meta.pairs[pairId(personKeyOfSubject(), keyForTarget(peer.key))];
            ui.removingRelation = ''; render(); await persist(); await syncPrompt(); break;
        }
        case 'relation-cancel': ui.removingRelation = ''; render(); break;
        case 'relation-remove-confirm': {
            const relation = selectedRelation(); if (!relation) break;
            const list = relationshipList(); list.splice(list.indexOf(relation), 1);
            ui.removingRelation = '';
            render(); await persist(viewState()); await syncPrompt(); break;
        }
        case 'cast-add': {
            try {
                const person = addCastMember(getCast(), ui.panel.querySelector('[data-cast-new]')?.value ?? '', newCastId(), [playerName(), ...members().map(ch => ch.name)]);
                ui.selectedCastId = person.id; ui.who = 'cast'; if (ui.tab === 'tonight') ui.tab = 'mood'; ui.selectedPeer = ''; ui.castAction = ''; run.status = `${person.name} added to this chat\u2019s cast.`;
                render(); await persist(); await syncPrompt();
            } catch (error) { run.status = error.message; renderStatus(); }
            break;
        }
        case 'cast-remove': ui.castAction = 'remove'; render(); break;
        case 'cast-cancel': ui.castAction = ''; render(); break;
        case 'cast-remove-confirm': {
            const person = selectedCast(); if (!person) break;
            const cast = getCast(); cast.splice(cast.indexOf(person), 1); ui.selectedCastId = ''; ui.castAction = '';
            render(); await persist(); await syncPrompt(); break;
        }
        case 'cast-default':
            saveCastDefault(); ui.castAction = ''; run.status = `Cast saved for ${target().name}\u2019s future chats.`; render(); break;
        case 'cast-load': ui.castAction = 'load'; render(); break;
        case 'cast-load-confirm': {
            if (!loadCastDefault()) break;
            run.status = 'Saved cast loaded. Switch on whoever is in this scene.';
            render(); await persist(); await syncPrompt(); break;
        }
        case 'top': ui.panel.scrollTo({ top: 0, behavior: 'smooth' }); break;
        case 'close': { ui.panel.close(); const l = document.getElementById('moodweaver-launcher'); if (l && !l.hidden) l.focus({ preventScroll: true }); break; }
        case 'cancel': cancelAnalysis(); break;
        case 'analyse': await analyse(true); break;
        case 'clear': {
            const whose = ui.who === 'user' ? `${playerName()}\u2019s` : ui.who === 'story' ? 'the story\u2019s' : `${ui.who === 'cast' ? selectedCast()?.name : target()?.name}\u2019s`;
            const kind = tabKind();
            const what = { mood: 'feelings', trait: 'traits', intimacy: 'intimacy settings', turn: 'turn-ons and turn-offs', state: 'facts', story: 'story settings' }[kind];
            if (!confirm(`Clear ${whose} ${what}? Their sliders go to 0 and pins come off. Everything in the other tabs stays, and the list stays so you can set a new scene quickly.`)) break;
            // 5.1.42: on Moodweaver 5 feelings live in the story's record, so clearing them is done there.
            const ch5 = target();
            if (kind === 'mood' && ch5 && isV5(ch5) && ui.who !== 'story') { const who5 = whoKey(); for (const f of feelings(ch5, who5).filter(x => x.layer !== 'disposition')) { await setFeeling(ch5, who5, f.id, 0, f.about ?? ''); if (f.folded) await setFeeling(ch5, who5, f.id, 0, ''); } render(); await syncPrompt(); break; }
            await changeState(s => clearSection(s, kind)); break;
        }
        case 'clear-everything': {
            const keep = ui.panel.querySelector('[data-keep-types]')?.checked !== false, whose = ui.who === 'story' ? 'the story' : subjectName();
            if (!confirm(`Clear everything set for ${whose} in this chat? Feelings, traits, turn-ons, facts, wants, items, skills and relationships all go, pins too. ${keep ? 'Personality types stay.' : 'Personality types go too.'} \u201cBring it back\u201d undoes it until you clear again.`)) break;
            await clearEverything(keep); run.status = `Cleared everything for ${whose}.`; renderStatus(); break;
        }
        case 'clear-undo': await undoClear(); run.status = 'Brought back what was cleared.'; renderStatus(); break;
        case 'reset': await changeState(s => { for (const m of MOODS) if (sectionOf(m) === 'mood' && !s.pins[m.id]) s.moods[m.id] = 0; s.reason = ''; }); break;
        case 'undo': await changeState(s => {
            const previous = s.history.pop(); if (!previous) return;
            for (const m of MOODS) if (!s.pins[m.id]) s.moods[m.id] = previous.moods[m.id] ?? 0;
            if (previous.wants) s.wants = cleanWants(previous.wants);
            s.reason = previous.reason; s.updatedAt = previous.updatedAt;
        }); break;
        case 'baseline': {
            if (ui.who === 'cast') { saveCastDefault(); run.status = `Cast saved for ${target().name}\u2019s future chats.`; renderStatus(); break; }
            const key = ui.who === 'user' ? `user:${playerName()}` : ui.who === 'story' ? `story:${target().avatar}` : `char:${target().avatar}`;
            settings().baselines[key] = freshState(viewState()); ctx().saveSettingsDebounced();
            run.status = ui.who === 'user' ? `Default saved for ${playerName()}\u2019s future chats.` : ui.who === 'story' ? 'Story default saved for this character\u2019s future chats.' : 'Default saved for this character\u2019s future chats.'; renderStatus(); break;
        }
    }
}

// A clock change: story-named clocks live only in the chat until touched, so copy one onto the bond first.
async function editClock(key, change) {
    const ch = target(); if (!ch) return;
    const live = clocksNow(ch).find(c => c.key === key);
    await editBond(b => {
        const list = [...(b.clocks ?? [])]; let c = list.find(x => clockKey(x.key ?? x.label) === key);
        if (!c && live) { c = { label: live.label, size: live.size, mode: live.mode, made: live.made, who: live.who, shape: live.shape, words: live.words }; list.push(c); }
        if (!c) return; change(c); b.clocks = list.slice(-8);
    });
}

// 5.1.25: copy text from a tap (Copy the stopped request). The clipboard API first, then the old select-and-copy way
// for browsers that block it.
async function copyText(text) {
    if (!text) { globalThis.toastr?.info('Nothing to copy.', 'Moodweaver'); return; }
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch { /* fall back below */ }
    if (!ok) { try { const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length); ok = document.execCommand('copy'); t.remove(); } catch { ok = false; } }
    if (ok) globalThis.toastr?.success(`Copied (${Math.round(text.length / 1000)}k characters). Paste it in your chat with Claude.`, 'Moodweaver', { timeOut: 4000 });
    else globalThis.toastr?.warning('Couldn\u2019t copy here. Try again in Safari, or on a computer.', 'Moodweaver');
}
