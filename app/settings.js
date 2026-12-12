// Moodweaver's global settings: defaults, and upgrading settings saved by older versions.
import { KEY, ctx, ui } from './state.js';
import { clamp } from '../engine/util.js';
import { ERA_LINE_CHOICES } from '../engine/period.js';
import { PERIOD } from '../data/catalogue/period.js';
// Before 1.73 each person had a three-way "Lines about" button; kept apart becomes every everyday-life line
// switched off, and no lines becomes all of them off.
function periodOffFrom(saved) {
    const out = saved.periodOff && typeof saved.periodOff === 'object' ? saved.periodOff : {};
    for (const [key, skip] of Object.entries(saved.eraSkip && typeof saved.eraSkip === 'object' ? saved.eraSkip : {}))
        for (const k of ['n', 'u']) if (skip?.[k] && !out[key]?.[k]) (out[key] ??= {})[k] = PERIOD.filter(l => skip[k] !== 'apart' || l.world).map(l => l.id);
    return out;
}
import { CLASH_CHOICES } from '../engine/links.js';

const defaults = { tokenBudget: 2000, depth: 0, placementVersion: 1, sceneMessages: 6, sceneChars: 8000, outputTokens: 800, baselines: {}, promptVersion: 6, readerProfile: '', boardSend: true, boardPresent: true, blendPlan: false, bondTrack: true, boardStrip: true, boardMemories: false, boardPins: false, boardWithWeave: true, needsDrift: true, needsSpeed: 'normal', needsSkips: true, needsFloor: true, youTrack: true, wantSuggest: true, showsMode: 'all', combosOn: true, cravingsOn: true, skillLookback: 1, eraLines: '3', wantsTab: true, whyOn: true, authorStyle: true, needsMood: true, moodClash: 'sometimes', natureFit: true, crimes: true, crimePressure: 'story', traitCombos: 'all', natureCap: '1', mindCap: '1', skillCap: '1', rewindOn: true, layerCap: '2', turnComboCap: '2', bendCap: '1', turnsNudge: '2', layerCombos: true, secondCard: true, clocks: true, clockMode: 'ask', shapeClocks: true, strings: true, traumaBonds: true, consequences: 'body', turningPoints: true, echoes: true, shelf: true, forecast: true, odds: true, web: true, bondLook: 'chart', offscreen: 'subtle', webQuiet: 30, webShapesOff: {}, loreChips: true, budgetMode: 'trim', swipeMemory: true, samenessAlarm: true, wovenMoods: true, alwaysPeriod: true, alwaysCombos: false, alwaysEchoes: false, alwaysNoticed: false, alwaysCraving: false, alwaysPlan: false, pricePerM: 0, skillCombos: true, factsWhenRelevant: true, traitFocus: true, splitNote: true, factOpposites: true, contagion: 'scene', aftermath: true, snaps: true, writerMain: '', writerAlt: '', fillInWriter: '', dialsOpen: false, musicTab: true, blendsOn: true, dockClose: true, chipRemove: true, castAuto: true, fillInChip: true };
export function settings() {
    const c = ctx();
    c.extensionSettings[KEY] ??= structuredClone(defaults);
    const saved = c.extensionSettings[KEY];
    // The v2 prompt explains each strength tier in words, so the old 320 default is too tight.
    if ((saved.promptVersion ?? 1) < 3) { if ([320, 500].includes(saved.tokenBudget ?? 320)) saved.tokenBudget = 800; saved.promptVersion = 3; }
    // The target matches the ~2000-token goal, and the reader looks at fewer, more recent messages.
    if (saved.promptVersion < 4) {
        if ((saved.tokenBudget ?? 800) === 800) saved.tokenBudget = 2000;
        if ((saved.sceneMessages ?? 8) === 8) saved.sceneMessages = 6;
        if ((saved.sceneChars ?? 12000) === 12000) saved.sceneChars = 8000;
        saved.promptVersion = 4; c.saveSettingsDebounced();
    }
    // Anthropic's Opus 5.5 guide says "think before answering" lines in chat apps add latency and
    // billed thinking without a clear quality gain, so blend planning starts off (it can be turned back on).
    if (saved.promptVersion < 5) { saved.blendPlan = false; saved.boardStrip ??= true; saved.promptVersion = 5; c.saveSettingsDebounced(); }
    // 1.50 dropped your own options and dynamics for a fresh start with the built-in ones.
    if (saved.promptVersion < 6) { delete saved.library; delete saved.ownDynamics; saved.promptVersion = 6; c.saveSettingsDebounced(); }
    // Move the former default after the latest message once; keep other custom depths.
    if (!saved.placementVersion) {
        if (saved.depth == null || Number(saved.depth) === 1) saved.depth = 0;
        saved.placementVersion = 1;
        c.saveSettingsDebounced();
    }
    return Object.assign(saved, {
        tokenBudget: clamp(saved.tokenBudget ?? 800, 160, 12000),
        depth: Math.round(clamp(saved.depth ?? 0, 0, 10)),
        sceneMessages: Math.round(clamp(c.extensionSettings[KEY].sceneMessages ?? 6, 2, 20)),
        sceneChars: clamp(c.extensionSettings[KEY].sceneChars ?? 8000, 2000, 40000),
        outputTokens: clamp(c.extensionSettings[KEY].outputTokens ?? 800, 300, 16000),
        baselines: c.extensionSettings[KEY].baselines ?? {},
        castDefaults: c.extensionSettings[KEY].castDefaults ?? {},
        // The dynamics picked for each character's new chats.
        dynamicPools: saved.dynamicPools && typeof saved.dynamicPools === 'object' ? saved.dynamicPools : {},
        dynamicRoles: saved.dynamicRoles && typeof saved.dynamicRoles === 'object' ? saved.dynamicRoles : {},
        // Named author blends, per character: { 'char:<avatar>': [{ name, authors: { id: value }, roles: { id: role } }] }.
        authorBlends: saved.authorBlends && typeof saved.authorBlends === 'object' ? saved.authorBlends : {},
        // Setting lines switched off on each person's Setting tab, per character: { 'char:<avatar>': { n: [ids], u: [ids] } }.
        periodOff: periodOffFrom(saved),
        // The Setting tab's era sets switched on or off and the place, per character (2.0.6): { 'char:<avatar>': { on: { '80s': true }, place: 'uk' } }.
        periodSets: saved.periodSets && typeof saved.periodSets === 'object' ? saved.periodSets : {},
        // 5.1.44: combos per character on Moodweaver 5 (Off / Some / More), pairings retired with the x on the Scene page, and
        // period lines kept by hand on the Period page: { 'char:<avatar>': ... }.
        combos5: Object.fromEntries(Object.entries(saved.combos5 && typeof saved.combos5 === 'object' ? saved.combos5 : {}).filter(([, v]) => ['off', 'some', 'more', 'most'].includes(v))),
        combosRetired: Object.fromEntries(Object.entries(saved.combosRetired && typeof saved.combosRetired === 'object' ? saved.combosRetired : {}).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.map(String).slice(-200)])),
        periodKeep: saved.periodKeep && typeof saved.periodKeep === 'object' ? saved.periodKeep : {},
        // 5.1.49: specific 1960s lines per character: 'combo' (only as combos, the default) or 'every' (one every reply too).
        periodEvery: Object.fromEntries(Object.entries(saved.periodEvery && typeof saved.periodEvery === 'object' ? saved.periodEvery : {}).filter(([, v]) => ['combo', 'every'].includes(v))),
        // 5.1.52: two sides (craving and power) per character: 'on' (default) or 'off'; and how he takes brattiness.
        twoSides: Object.fromEntries(Object.entries(saved.twoSides && typeof saved.twoSides === 'object' ? saved.twoSides : {}).filter(([, v]) => ['on', 'off'].includes(v))),
        twoSidesBrat: Object.fromEntries(Object.entries(saved.twoSidesBrat && typeof saved.twoSidesBrat === 'object' ? saved.twoSidesBrat : {}).filter(([, v]) => ['encourage', 'tame', 'off'].includes(v))),
        boardSend: saved.boardSend !== false, boardPresent: saved.boardPresent !== false, castAuto: saved.castAuto !== false, blendPlan: saved.blendPlan === true, bondTrack: saved.bondTrack !== false, boardStrip: saved.boardStrip !== false,
        // Board memories and board pins are opt-in; board words count alongside the hidden line.
        boardMemories: saved.boardMemories === true, boardPins: saved.boardPins === true, boardWithWeave: saved.boardWithWeave !== false,
        // Needs over in-world time, your character's condition, and wants the story suggests.
        needsDrift: saved.needsDrift !== false, needsSpeed: ['gentle', 'normal', 'harsh'].includes(saved.needsSpeed) ? saved.needsSpeed : 'normal',
        needsSelf: saved.needsSelf !== false, needsSkips: saved.needsSkips !== false, needsFloor: saved.needsFloor !== false, youTrack: saved.youTrack !== false, wantSuggest: saved.wantSuggest !== false,
        showsMode: ['all', 'mine', 'off'].includes(saved.showsMode) ? saved.showsMode : 'all',
        moodClash: CLASH_CHOICES.includes(saved.moodClash) ? saved.moodClash : 'sometimes',
        // Who-they-are facts (looks, style, voice, job, past) only when the scene touches them, so the card isn't repeated.
        factsWhenRelevant: saved.factsWhenRelevant !== false,
        turnsWhenRelevant: saved.turnsWhenRelevant !== false,
        turnsSend: ['all', 'fit', 'heat'].includes(saved.turnsSend) ? saved.turnsSend : saved.turnsWhenRelevant === false ? 'all' : 'fit',
        turnsStrong: saved.turnsStrong === true,
        turnsEvery: [0, 2, 3, 4, 5, 6, 8, 10].includes(Number(saved.turnsEvery)) ? Number(saved.turnsEvery) : 6,
        traitFocus: saved.traitFocus !== false,
        // Story groups hidden from the Story tab and search (Settings \u203a Panel). Anything already on in them still sends.
        hiddenGroups: Array.isArray(saved.hiddenGroups) ? saved.hiddenGroups.filter(x => typeof x === 'string') : [],
        // The note in two halves: a guide that stays the same (cacheable) and what's true right now (last).
        splitNote: saved.splitNote !== false,
        // Opposite facts (Hot and Cold) switch each other off.
        factOpposites: saved.factOpposites !== false,
        // Feelings carrying on: the player's feeling rubbing off on an empathetic character, and a strong feeling's aftermath.
        contagion: saved.contagion === 'off' ? 'off' : 'scene', noteOrder: ['before', 'rules'].includes(saved.noteOrder) ? saved.noteOrder : 'after', aftermath: saved.aftermath !== false, snaps: saved.snaps !== false, stress: saved.stress !== false, offstage: saved.offstage !== false, stressEase: ['self', 'slow', 'cope'].includes(saved.stressEase) ? saved.stressEase : 'slow', youStress: saved.youStress !== false, copeSlip: saved.copeSlip !== false, copeRecover: saved.copeRecover !== false, crimeStress: saved.crimeStress !== false, copeEscalate: saved.copeEscalate !== false, opinions: saved.opinions !== false, secrets: saved.secrets !== false, affairs: saved.affairs !== false, arcOffers: saved.arcOffers !== false, autoWants: saved.autoWants === true,
        // Combos and cravings.
        crimes: saved.crimes !== false, crimePressure: ['never', 'fit', 'more'].includes(saved.crimePressure) ? saved.crimePressure : 'story',
        combosOn: saved.combosOn !== false, combosAtOnce: ['1', '2', '3'].includes(String(saved.combosAtOnce)) ? String(saved.combosAtOnce) : '1', traitCombos: saved.traitCombos === 'starred' ? 'starred' : 'all', natureCap: ['1', '2', '3'].includes(String(saved.natureCap)) ? String(saved.natureCap) : '1', mindCap: ['0', '1', '2', '3'].includes(String(saved.mindCap)) ? String(saved.mindCap) : '1', skillCap: ['1', '2', '3'].includes(String(saved.skillCap)) ? String(saved.skillCap) : '1', rewindOn: saved.rewindOn !== false, layerCap: ['1', '2', '3'].includes(String(saved.layerCap)) ? String(saved.layerCap) : '2', turnComboCap: ['1', '2', '3'].includes(String(saved.turnComboCap)) ? String(saved.turnComboCap) : '2', bendCap: ['1', '2', '3'].includes(String(saved.bendCap)) ? String(saved.bendCap) : '1', turnsNudge: ['1', '2', '3', '4', '5', 'all'].includes(String(saved.turnsNudge)) ? String(saved.turnsNudge) : '2', layerCombos: saved.layerCombos !== false, secondCard: saved.secondCard !== false, dynamicNames: ['one', 'none', 'all'].includes(saved.dynamicNames) ? saved.dynamicNames : 'one', clocks: saved.clocks !== false, clockMode: ['ask', 'auto', 'off'].includes(saved.clockMode) ? saved.clockMode : 'ask', shapeClocks: saved.shapeClocks !== false, strings: saved.strings !== false, traumaBonds: saved.traumaBonds !== false, consequences: ['off', 'body', 'impulses'].includes(saved.consequences) ? saved.consequences : 'body', turningPoints: saved.turningPoints !== false, echoes: saved.echoes !== false, shelf: saved.shelf !== false, forecast: saved.forecast !== false, odds: saved.odds !== false, web: saved.web !== false, bondLook: saved.bondLook === 'list' ? 'list' : 'chart', offscreen: ['off', 'subtle', 'lively'].includes(saved.offscreen) ? saved.offscreen : 'subtle', webQuiet: [10, 20, 30, 50, 80].includes(Number(saved.webQuiet)) ? Number(saved.webQuiet) : 30, webShapesOff: saved.webShapesOff && typeof saved.webShapesOff === 'object' ? saved.webShapesOff : {}, loreChips: saved.loreChips !== false, budgetMode: saved.budgetMode === 'warn' ? 'warn' : 'trim', swipeMemory: saved.swipeMemory !== false, samenessAlarm: saved.samenessAlarm !== false, wovenMoods: saved.wovenMoods !== false, alwaysPeriod: saved.alwaysPeriod !== false, alwaysCombos: saved.alwaysCombos === true, alwaysEchoes: saved.alwaysEchoes === true, alwaysNoticed: saved.alwaysNoticed === true, alwaysCraving: saved.alwaysCraving === true, alwaysPlan: saved.alwaysPlan === true, pricePerM: clamp(Number(saved.pricePerM) || 0, 0, 200), skillCombos: saved.skillCombos !== false, cravingsOn: saved.cravingsOn !== false, skillLookback: [1, 2, 3].includes(Number(saved.skillLookback)) ? Number(saved.skillLookback) : 1,
        // How many period lines (Power, Medicine, Vices\u2026) at most; when more apply, they take turns.
        eraLines: ERA_LINE_CHOICES.includes(Number(saved.eraLines)) ? String(saved.eraLines) : '3',
        // The Wants tab can be hidden (wants you already set still go to the story), and the faint "why" lines too.
        fillInChip: saved.fillInChip !== false, wantsTab: saved.wantsTab !== false, musicTab: saved.musicTab !== false, blendsOn: saved.blendsOn !== false, dockClose: saved.dockClose !== false, swipeTabs: saved.swipeTabs !== false, diceOn: saved.diceOn !== false, diceShow: saved.diceShow === true, chipRemove: saved.chipRemove !== false, whyOn: saved.whyOn !== false, authorStyle: saved.authorStyle !== false, needsMood: saved.needsMood !== false,
    });
}

// 4.4.0: some systems suit one character and grate on another, so each can be set Default / On / Off for one
// character. Saved in settings (not the chat), keyed by the character's card, so every chat with them follows it.
// [key, label, hint, offValue, onValue] - offValue/onValue are for settings that are a choice rather than a switch.
export const CHAR_SYSTEMS = [
    ['stress', 'Stress and breaking points', 'Strain that builds and can tip into a breaking point.'],
    ['snaps', 'Sudden mood breaks', 'A strong moment can drop or flip a feeling in one reply.'],
    ['aftermath', 'Aftermath', 'A strong feeling leaves a trace for a few replies.'],
    ['actBreaks', 'Face can slip', 'What they show the world wears through under very strong feeling.'],
    ['contagion', 'Catching your feelings', 'An empathetic character picks up how you feel.', 'off', 'scene'],
    ['moodClash', 'Mood combos', 'A line when your two moods clash.', 'off', 'sometimes'],
    ['offstage', 'Dark side in private', 'How they act when you\u2019re not there.'],
    ['seeds', 'Things from outside', 'Pressures from their life and wildcards that come in from outside the scene.'],
    ['crimes', 'Crimes and heat', 'Crimes, evidence and the pressure that follows.'],
    ['consequences', 'Effects on your character', 'What the story can do to your character\u2019s body and urges.', 'off', 'body'],
    ['clocks', 'Clocks', 'Events counting down, building through small signs.'],
    ['strings', 'Leverage', 'What one holds over the other.'],
    ['history', 'Relationship history', 'How each feeling changed over time, and what shaped it.'],
    ['echoes', 'Echoes', 'Callbacks when a scene is like an old turning point.'],
    ['web', 'Relationship web', 'Side characters and their own lives offscreen.'],
    ['diceOn', 'Dice checks for skills', 'Rolls when a skill is put to the test.'],
    ['rollHer', 'Roll for your character', 'Dice say how well your character\u2019s attempts go. Never their feelings or choices.'],
    ['skillCombos', 'Skill combos', 'Lines when two people\u2019s skills meet.'],
    ['cravingsOn', 'Cravings', 'A strong turn-on that goes unmet for a while (story time, not replies) starts to pull at them. Suits some characters more than others.'],
    ['needsMood', 'Low needs, short temper', 'Hunger, tiredness and the rest colouring their mood.'],
    ['repertoire', 'Coping habits', 'How they usually handle jealousy, rejection, guilt, fear or care, and what they did last time.'],
    ['freedom', 'Ties and power', 'Now and then: what keeps each one there, whether they could leave, and who has the power.'],
    ['recurring', 'Repeating patterns', 'Now and then: things that keep happening between them (push and pull, fights and making up, small rituals).'],
    ['dynamicNames', 'Name the dynamic to Claude', 'On: one named dynamic in the note. Off: no names, only who they are, what each wants and how each feels.', 'none', 'one'],
    ['samenessAlarm', 'Repetition check', 'Flags phrases and sentence shapes Claude keeps repeating.'],
    // 4.11.0: a trial of the rethought note (round one doc sections 7 and 8, round two section 7). Off unless switched on
    // for a character; off, the note and guide are exactly as in 4.10.2.
    ['newNote', 'New note (test)', 'Test version of the new note. Off is exactly as before.'],
    // 5 (all-in-one): Moodweaver 5 is the engine for every character. This runs the 4.11 engine instead, for one
    // character; the two never run together, and version 5 never writes the classic engine's state, so switching back
    // (or reinstalling 4.11.1) carries on where the classic engine left off.
    ['classic', 'Go back to classic (4.11)', 'Runs this character on the old engine instead of Moodweaver 5. Nothing is lost either way: each engine keeps its own state, so you can switch back and forth.'],
];
// 4.11.0: switches that are off unless set (Default reads as off for these).
export const CHAR_DEFAULT_OFF = new Set(['newNote', 'classic']);
const CHAR_KEYS = new Map(CHAR_SYSTEMS.map(s => [s[0], s]));
export const charSysKey = ch => ch?.avatar ? `char:${ch.avatar}` : '';
// The character Moodweaver is writing for: the one generating, else the one picked in the panel.
function hereChar() {
    const c = ctx();
    if (!c.groupId) return c.characters?.[c.characterId] ?? null;
    const group = c.groups?.find(g => String(g.id) === String(c.groupId));
    const list = (c.characters ?? []).filter(x => group?.members?.includes(x.avatar));
    return list.find(x => x === c.characters?.[c.characterId]) ?? list.find(x => x.avatar === ui.selectedAvatar) ?? list[0] ?? null;
}
// What this character is set to: true (On), false (Off) or undefined (follows the global switch).
export function charSystem(ch, key) { const v = settings().charSystems?.[charSysKey(ch)]?.[key]; return v === true || v === false ? v : undefined; }
export function setCharSystem(ch, key, value) {
    const s = settings(), k = charSysKey(ch); if (!k || !CHAR_KEYS.has(key)) return;
    s.charSystems = s.charSystems && typeof s.charSystems === 'object' ? s.charSystems : {};
    const row = { ...(s.charSystems[k] ?? {}) };
    if (value === true || value === false) row[key] = value; else delete row[key];
    if (Object.keys(row).length) s.charSystems[k] = row; else delete s.charSystems[k];
    ctx().saveSettingsDebounced?.();
}
// The effective value of one setting for this character.
export function effective(base, over, key) {
    const [, , , offV, onV] = CHAR_KEYS.get(key) ?? [];
    if (over === undefined) return base[key];
    if (offV !== undefined) return over ? (base[key] === offV || base[key] === undefined ? onV : base[key]) : offV;
    return over;
}
// settingsFor(ch): the global settings with this character's overrides on top. Reads see the override; writes go to
// the global settings, so the panel's own switches never get a character's choice saved into them.
export function settingsFor(ch = hereChar()) {
    const base = settings(), row = base.charSystems?.[charSysKey(ch)];
    if (!row || !Object.keys(row).length) return base;
    return new Proxy(base, { get: (t, key) => typeof key === 'string' && CHAR_KEYS.has(key) && (row[key] === true || row[key] === false) ? effective(t, row[key], key) : t[key] });
}
