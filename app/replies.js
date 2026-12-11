// Reading the chat's replies: the needs board, hidden weave lines, bond meters, and keeping
// everything in line when replies are swiped, edited or deleted.
import { lift5 } from './v5/meters5.js';
import { checkpoint, msgKey, rewind } from '../engine/rewind.js';
import { cleanProfile5, dayOfDate } from '../engine/v5/profile.js';
import { getCast, getKnowledge, getPair, getState, getStoryState, getUserState, members, pairId, persist, playerName, resolveRelationName, target } from './chat.js';
import { lastDynamic, movePace, syncPrompt, syncPromptNow, writingNow } from './note.js';
import { settingsFor as settings } from './settings.js';
import { KEY, ctx, newId, run, ui } from './state.js';
import { knowledgeEntry, listAuto, pruneAuto, trimFeelings } from '../engine/state.js';
import { NO_BOARD, hornyFromBoard, boardKeyOf, cleanBoardMeta, factId, factsIn, feedValues, placesIn, feelingId, feelingsFromBoard, fixActive, hasBoard, isNone, latestBoard, liveBoard, namedIn, needBias, needWord, parseBoard, relationId, relationsFromBoard, replyHours, needsInText, skipIn, simulateNeeds, NEED_LIST } from '../engine/board.js';
import { METERS, cleanBond, computeBond, computeDesire, dynamicLean, paceOf, roleText, setMeter, sliderAxes, sparkTarget, storedSteps } from '../engine/bond.js';
import { LIGHT_DESIRE } from '../data/catalogue/music.js';
import { actsIn, needsMet } from '../engine/resolve.js';
import { EXPLICIT_WORDS, PUBLIC_FACTS, publicScene, sexHappened } from '../engine/scene-words.js';
import { BY_ID, INTIMACY_CATEGORIES, MOODS, OPPOSITE_OF, analysed, sectionOf } from '../data/catalogue.js';
import { callName, chatStamp, clamp, escapeHtml as esc, keyName, shortName, sysMsg } from '../engine/util.js';
import { person5 } from './v5/view.js';
import { knowsOf } from './model.js';
import { worldFor } from './v5/world.js';
import { liftFrom } from '../engine/v5/meters5.js';
import { leftOut, recordPoint } from './storylog.js';
import { ROLE_HOMES, fill as fillDynamic } from '../engine/dynamics.js';
import { diff, effectiveChat, ledgerKey, settle, track, untrack, untrackBy, weaveKey } from '../engine/ledger.js';
import { MORE_METERS, cleanMore, computeMore, saidMeters, setMore } from '../engine/meters.js';
import { meterShadow, withFacts, withNudges } from '../engine/mood-meters.js';
import { OFFER_AFTER, clashOf, tieOffer } from '../engine/links.js';
import { natureOf } from '../engine/nature.js';
import { ROLE_BY_ID } from '../data/catalogue/roles.js';
import { DRINKS_WINDOW, drinkFact, drinksIn, drugTaken, his } from '../engine/intake.js';
import { placesFrom } from '../engine/inventory.js';
import { FACTS, REPLY_HOURS, factFeelings, factStep, fadeStep, heldBy, paceDelta, snapped } from '../engine/moodpace.js';
import { findOverlaps } from '../engine/overlap.js';
import { render, renderSoon } from '../panel/render.js';
import { guessPronoun, setPronoun } from '../engine/pronouns.js';
import { drawnTo, isRomance, kinGender } from '../engine/orientation.js';
import { cleanCombos, cravingsFrom, findCombos } from '../engine/reactive.js';
import { RELATIONSHIP_BY_ID, SHARED_BY_ID, TO_METER, cloneRelationships, meterTies } from '../engine/relationships.js';
import { SKILL_BY_ID, growSkills, ungrowSkills, usedBy } from '../engine/skills.js';
import { sideStep, toMeters, computeSides, closingsOf, stepWeight, defaultLife, LIFE_HALF, mindSideScale, scaleSide } from '../engine/sides.js';
import { START_BY_ID, applyStart, leanFromText, leanFromWords, startFromAlready, startFromRoles, startFromText } from '../engine/starts.js';
import { loreRoles } from './lore.js';
import { whoOf } from '../engine/strings.js';
import { TURN_BY_ID, ageInText, cleanAge, cleanInterests, signsPull, turnSigns } from '../engine/turns.js';
import { hasWeave, parseWeave, powerChange, stripWeave } from '../engine/weave.js';
import { inStory } from '../engine/ooc.js';
import { landedSplit, sameName } from '../engine/report.js';
import { isV5 } from './v5/engine.js';
import { view5, liveState } from './v5/view.js';
import { trackFor } from './v5/world.js';
import { actsOf } from '../engine/recurring.js';
import { pairSignals } from '../engine/signatures.js';
import { arcNamed, arcState } from '../engine/arcs.js';
import { pressureFrom } from '../engine/pressure.js';
import { BREAKS, COPE_BY, breaksOf, computeStress, copesOf, crimeStrain, easyFor, standingStrain } from '../engine/stress.js';
import { computeOpinions } from '../engine/opinions.js';
import { autoWants } from '../engine/auto-wants.js';
import { skipFade, skipWords } from '../engine/skips.js';
import { matchSecret, near as secretNear, secretList, secretListAll, secretNudges, secretStates, secretStrain, sharedSecret } from '../engine/secrets.js';
import { dialEffects } from '../engine/dials.js';
import { CRIME_KINDS, cleanCrimeSet, coverOf, crimeHeat, crimeLabel, crimeList, crimeView, kindsOf, parseCrime } from '../engine/crimes.js';
import { TYPE_BY, keepsTrophies, cleanEvidence, cleanEvidenceSet, evidenceList, isLive, raiseHer } from '../engine/evidence.js';

// ---- Needs board: read from the latest info board in the chat, plus the player's edits ----
export const boardMeta = () => ctx().chatMetadata?.[KEY]?.board;
export const boardSend = () => Boolean(ctx().chatId) && (boardMeta()?.send ?? settings().boardSend);
// ---- The chat as it stands for the next reply ----
// A swipe that's still being written doesn't count yet: SillyTavern leaves the old swipe's text in the
// chat until the new one starts streaming, and nothing that old swipe did should reach the new one.
export const liveChat = (type = '') => effectiveChat(ctx().chat, type);
// Each message is read once per version of its text.
const MAIN_METERS = new Set(METERS);
// 1.86: with the bond meters on, these feelings toward you are meters (TO_METER), not ties.
const asMeter = (ch, id) => Boolean(TO_METER[id] && bondData(ch)?.on);
const readCache = new WeakMap();
function readOf(m) {
    if (!m || typeof m.mes !== 'string') return { weave: null, boardKey: '' };
    const hit = readCache.get(m);
    if (hit && hit.mes === m.mes && hit.date === m.send_date) return hit;
    const weave = hasWeave(m.mes) ? parseWeave(m.mes) : null;
    // 5.0: the report's "landed" feelings. The writer's own join the mood changes, side characters' join cast, and the
    // player's character's are kept as readings too (and, on 5, applied to her feelings: engine/v5/fold.js).
    if (weave?.landed?.length) { const sp = landedSplit(weave.landed, m.name ?? '', playerName());
        if (sp.moods.length) { weave.moods = [...weave.moods, ...sp.moods].slice(0, 20); weave.hasMoods = true; }
        if (sp.cast.length) weave.cast = [...(weave.cast ?? []), ...sp.cast].slice(0, 8);
        weave.herReadings = sp.her; }
    const next = { mes: m.mes, date: m.send_date, weave, wkey: weave ? weaveKey(m) : '', lkey: weave ? ledgerKey(m) : '', boardKey: boardKeyOf(m) };
    readCache.set(m, next); return next;
}
export const weaveOf = m => readOf(m).weave;
// Every key a reply can be known by: its weave line and its board. Both count as "still here", so
// switching the weave line on or off never undoes a reply.
export const keysOf = m => { const r = readOf(m); return [...(r.lkey ? [r.lkey] : []), ...(r.wkey ? [r.wkey] : []), ...(r.boardKey ? [`b|${r.boardKey}`] : [])]; };
const solo = () => !ctx().groupId;
export const writes = ch => m => Boolean(m && ch && !m.is_user && (solo() || m.name === ch.name));
const writerOf = m => solo() ? target() : members().find(w => w.name === m?.name) ?? null;
export function liveFor(ch = target(), chat = liveChat()) {
    const live = liveBoard(latestBoard(chat), boardMeta(), { char: ch?.name ?? '', user: playerName() }, needSteps(chat), { pins: settings().boardPins, timeline: needTimeline(ch, chat), needs: needOpts(ch) });
    // 5: needs switched off for this person (Story dials > Body) are left out everywhere.
    const off = getState(ch)?.profile5?.needsOff ?? [];
    return off.length && live?.needs ? { ...live, needs: live.needs.filter(nd => !off.includes(nd.id)) } : live;
}
// 5.1.32: who's who for reading acts in the story (engine/resolve.js): his and her names and pronouns, and side
// characters (whose acts are theirs). first: the player's own message, where I / me / my is her character.
export function actCtx(ch, first = false) {
    const g = x => ['he', 'she'].includes(x) ? x : '';
    return { char: { names: [ch?.name ?? ''], pro: g(getState(ch)?.gender) }, user: { names: [playerName()], pro: g(getUserState()?.gender) }, cast: getCast(ch).map(x => x?.name ?? '').filter(Boolean), first };
}
// 5: her character's needs, only from what she writes: her messages' own words, with the story's clock between them.
// Looked after off-screen as soon as she stops mentioning one, so nothing is guessed for her.
export function userNeedsFor(ch = target(), chat = liveChat()) {
    if (!ch) return [];
    const mine = writes(ch), steps = [];
    // 5.1.28: his pronoun (only when hers is different), so her words about his body aren't read as her needs.
    const hisG = getState(ch)?.gender, herG = getUserState()?.gender, otherPro = ['he', 'she'].includes(hisG) && hisG !== herG ? hisG : '';
    const otherNames = [ch?.name ?? '', ...getCast(ch).map(x => x?.name ?? '')];
    // 5.1.32: what she does about a need in her own message (I eat, I take a bath) and what's done for her in his reply
    // (he feeds her, unties her, wraps her in a blanket) fills it. Her own feelings and choices stay hers to write.
    const cu = actCtx(ch, true), cr = actCtx(ch, false);
    (chat ?? []).forEach((m, i) => {
        if (!m || sysMsg(m)) return;
        if (m.is_user) { const said = inStory(stripWeave(m.mes)); steps.push({ index: i, board: null, needs: needsInText(said, otherPro, otherNames), deltas: {}, skip: skipIn(m.mes), met: needsMet(actsIn(said, cu).user) }); return; }
        if (!mine(m)) return;
        const b = hasBoard(m.mes) ? parseBoard(m.mes) : null;
        steps.push({ index: i, board: b ? { time: b.time, date: b.date } : null, needs: {}, deltas: {}, skip: skipIn(m.mes), met: needsMet(actsIn(stripWeave(m.mes), cr).user) });
    });
    // 5.1.35: her needs lean on her own traits, Mind and facts (they used his: a glutton or insomniac him drained her).
    // 5.1.42 (her ask): her needs run down with story time like anyone's. They were always "seen to off-screen" (never
    // under 66 unless she wrote it), so being hungry or worn out never happened to her. Her own switch (her page, Body)
    // can still have them seen to off-screen; long time skips still top them up.
    const self = getUserState()?.profile5?.needsSelf === true;
    const sim = simulateNeeds(steps, { ...needOpts(ch), bias: needBias(getUserState()?.moods), self }), off = getUserState()?.profile5?.needsOff ?? [];
    const out = NEED_LIST.filter(([id]) => !off.includes(id)).map(([id, label]) => ({ id, label, value: sim.values[id], known: Boolean(sim.known[id]) || sim.values[id] < 66 }));
    Object.defineProperty(out, 'at', { value: sim.at ?? {}, enumerable: false });
    return out;
}
// Each of the character's replies with a board or reported needs, oldest first, so needs can
// drain with in-world time and come back up after a time jump. Read from the chat every time.
function needTimeline(ch, chat = liveChat()) {
    if (!ch) return [];
    const mine = writes(ch), feed = cleanBoardMeta(boardMeta()).feed && bondData(ch).on, out = [];
    // 5.1.32: what the reply shows him doing about a need (eats, sleeps, washes, is rubbed, played with, untied) and what
    // her message shows her doing for him (I feed him, I rub his back) fills it (engine/resolve.js).
    const cu = actCtx(ch, true), cr = actCtx(ch, false);
    let said = '';
    (chat ?? []).forEach((m, i) => {
        if (sysMsg(m)) return;
        // Your message can skip time too ("a day and a half later"): the reply that follows already starts after it,
        // with only the needs your words say went unmet still low.
        if (m?.is_user) { said = inStory(stripWeave(m.mes)); const skip = skipIn(m.mes); if (skip) out.push({ index: i, board: null, needs: needsInText(m.mes), deltas: {}, skip }); return; }
        if (!mine(m)) return;
        const board = hasBoard(m.mes) ? parseBoard(m.mes) : null, w = feed ? weaveOf(m) : null, skip = skipIn(m.mes);
        // Enjoying themselves fills Fun even when the line didn't score it: a reply that raised a happy or desire
        // feeling (playful, amused, heated, horny\u2026) tops it up a little, so foreplay or a good time isn't "bored" (1.78).
        const deltas = { ...(w?.needDeltas ?? {}) };
        if (w && w.needs?.fun === undefined && deltas.fun === undefined) { const cats = w.moods.filter(x => x.delta > 0).map(x => BY_ID[feelingId(x.name)]?.category);
            if (cats.includes('desire')) deltas.fun = 8; else if (cats.includes('happy')) deltas.fun = 5; }
        const met = needsMet([...actsIn(stripWeave(m.mes), cr).char, ...(said ? actsIn(said, cu).char : [])]); said = '';
        // Every reply counts as a step, so a need the story stops mentioning can be seen to off-screen.
        if (board || w || skip || Object.keys(met).length) out.push({ index: i, board, needs: w?.needs ?? {}, deltas, skip, met });
    });
    return out.slice(-40);
}
// Stress and opinions of other people (1.79), read from the hidden lines still in the chat, so a swipe takes its
// share with it. Stress counts feelings about anyone but someone named ("at his wife"); those build opinions.
// 3.1: a hold the player spends on the character is strain for them (counted with crimes, as a weight they carry).
const spentOn = (w, name) => settings().strings !== false && (w.strings ?? []).some(x => x.act === 'spend' && whoOf(x.who, name, playerName()) === 'u');
// 5: the roll for whether a push tips someone at the edge: fixed for each version of a reply (a swipe rolls again).
const tipDraw = m => { let h = 2166136261; const t = `${msgKey(m ?? {})}|${String(m?.mes ?? '').length}|tip`; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; return ((Math.imul(h, 2654435761) >>> 0) % 10000) / 10000; };
// 5.1.44: her newest message skips ahead ("two weeks later"): the stress shown and sent for the reply that covers it
// has already had that time to ease. Once the reply is in, its own record carries the time instead.
function skipPending(entries, chat) {
    const last = (chat ?? []).at(-1), h = last?.is_user ? Math.min(24 * 400, skipIn(last.mes ?? '')) : 0;
    if (h >= 8) entries.push({ pos: chat.length - 1, standing: 0, hours: h, cleared: [], coped: '', chose: false, sparks: [], stress: 0, rose: [], needs: {}, release: false, relief: 0, harm: false, further: false, crime: 0, guilt: false, exposed: 0, heat: entries.at(-1)?.heat ?? 0 });
}
export function stressNow(ch, chat = liveChat()) {
    // 5: stress runs for every version 5 character (it no longer waits on the bond meters), from the feelings the
    // version 5 world gives them, with each reply's weight worked out as the reply was folded (app/v5/world.js).
    const V5 = isV5(ch), saved = getState(ch); if (!saved?.enabled || !ch || (!V5 && !bondData(ch).on) || settings().stress === false) return null;
    const st = V5 ? view5(saved, 'char', ch, chat) : saved, track = V5 ? trackFor(ch, chat) : null;
    const mine = writes(ch), entries = [], secret = secretSteps(ch, chat), bed = bedroomTraits(st), easy = easyFor(st), easySecrets = easy.secrets;
    // 2.0.65: crimes weigh on them, by who they are (engine/stress.js crimeStrain), and so does real heat.
    const cr = settings().crimeStress !== false ? crimesNow(ch, chat) : null, crimes = cr?.crimes ?? [], weight = Object.fromEntries(CRIME_KINDS.map(k => [k[0], k[2]]));
    // 3.13.0: a step that followed (then murder) weighs when the story logs it, at the reply it happened in.
    const crimeAt = i => crimes.reduce((t, c) => t + kindsOf(c).filter((k, j) => j ? c.chainAt?.[j - 1] === i : c.pos === i && c.by !== 'you').reduce((u, k) => u + crimeStrain(k, weight[k] ?? 12, st, easy, crimeView(st, c)), 0), 0);
    // 4.11.1: whether a crime at this reply is one they see as wrong (only then can it leave them Guilty).
    const guiltAt = i => crimes.some(c => crimeView(st, c) === 'guilty' && kindsOf(c).some((k, j) => j ? c.chainAt?.[j - 1] === i : c.pos === i && c.by !== 'you'));
    const heatAt = i => crimes.some(c => c.pos <= i) ? crimeHeat(crimes.filter(c => c.pos <= i), st, cr.cover, i, dialEffects(getStoryState(ch), { v5: V5 }).heatStress).level : 0;
    // 3.11.0: realising the player's character found evidence is strain, and so is the police getting some; going
    // back to a keepsake settles someone it would comfort.
    const ev = cr?.evidence ?? [], keeper = keepsTrophies(st, st.trophyPick);
    const evAt = i => ev.reduce((t, e) => t + (e.knowsAt === i ? 8 : 0) + (e.state === 'police' && e.at === i ? 6 : 0), 0);
    const calmAt = i => keeper && ev.some(e => e.trophy && e.visited === i) ? -8 : 0;
    const standing = new Map((ctx().chatMetadata?.[KEY]?.applied?.[`char:${ch.avatar}`] ?? []).filter(r => r.ss).map(r => [r.k, r.ss]));
    const pressed = new Map((ctx().chatMetadata?.[KEY]?.applied?.[`char:${ch.avatar}`] ?? []).filter(r => r.ps).map(r => [r.k, { v: r.ps, why: r.pw ?? [] }]));
    const passed = new Map((ctx().chatMetadata?.[KEY]?.applied?.[`char:${ch.avatar}`] ?? []).filter(r => r.hr).map(r => [r.k, r.hr]));
    (chat ?? []).forEach((m, i) => { if (!mine(m) || sysMsg(m)) return; const w = weaveOf(m); if (!w) return;
        const tr = track?.get(i);
        entries.push({ pos: i, standing: tr ? tr.ss ?? 0 : standing.get(readOf(m).wkey) ?? 0, press: tr ? (tr.ps ? { v: tr.ps, why: tr.pw ?? [] } : undefined) : pressed.get(readOf(m).wkey), hours: tr ? tr.h ?? 0 : passed.get(readOf(m).wkey) ?? 0, cleared: w.cleared ?? [], coped: w.coped || '', chose: Boolean(w.chose), sparks: w.coped ? (w.sparked ?? []).map(sp => { const t = sparkTarget(sp.text, st.prefs ?? {}, bed); return t.id ?? t.trait ?? String(sp.text).toLowerCase(); }) : [], stress: (w.stress ?? 0) + calmAt(i) + (w.stress > 0 ? 0 : secretStrain(secret.filter(x => x.pos === i), easySecrets)), rose: w.moods.map(aimed).filter(x => x.delta > 0 && !x.about).map(x => [feelingId(x.name), x.delta]).filter(([id]) => id),
            needs: w.needs ?? {}, release: Boolean(w.desire?.release), relief: tr?.relief ?? 0, harm: Boolean(w.harm), further: Boolean(w.further), crime: crimes.length ? crimeAt(i) : 0, guilt: crimes.length ? guiltAt(i) : false, exposed: evAt(i) + (spentOn(w, ch.name) ? 6 : 0), heat: crimes.length ? heatAt(i) : 0 }); });
    if (V5) skipPending(entries, chat);
    const fx = dialEffects(getStoryState(ch), { v5: V5 });
    const out = computeStress(entries, st, Number.isFinite(st.stressFrom) ? st.stressFrom : -1, { slip: settings().copeSlip !== false, escalate: settings().copeEscalate !== false, recover: settings().copeRecover !== false, build: fx.stressBuild, rest: fx.stressRest, ease: settings().stressEase, cleared: st.condCleared ?? {},
        ...(V5 ? { tip: pos => tipDraw(chat[pos]), habits: settings().copeHabits !== false, tipShift: fx.tipShift, slipRate: fx.slipRate } : {}) });
    if (V5) { const lastAt = entries.at(-1)?.pos; return { ...out, weighing: (lastAt !== undefined ? track.get(lastAt)?.sw : null) ?? [] }; }
    const last = (ctx().chatMetadata?.[KEY]?.applied?.[`char:${ch.avatar}`] ?? []).at(-1);
    return { ...out, weighing: last?.sw ?? [] };
}
// 3.6.0: your character's stress, on the same scale as the character's. It builds from the feelings the hidden line
// reads in what you write (seems), crimes you helped with or know about, and your secrets coming out, and eases
// when you write your character coping in one of the ways picked on your Stress card. The same story dials move it.
// The note never makes your character break: it tells the others what they can see, and the choice stays yours.
const YOU_COPE = {
    exercise: /\b(?:work(?:s|ed|ing)? out|exercis\w+|(?:goes|went|going) for a run|jogg(?:ed|ing)|lift(?:s|ed|ing)? weights|the gym)\b/i,
    art: /\b(?:sketch(?:es|ed|ing)?|sketchbook|doodl(?:e|es|ed|ing)|paint(?:s|ed|ing)? (?:a|the|on|in|again|for)|draw(?:s|ing)? (?:in|on) (?:her|a|the) (?:sketchbook|notebook|pad|paper|canvas))\b/i,
    music: /\b(?:play(?:s|ed|ing)? (?:the |her )?(?:drums|guitar|piano|bass|violin)|drumm(?:ed|ing)|drumsticks?|puts? (?:her )?headphones on)\b/i,
    photography: /\b(?:camera|photograph(?:s|ed|ing)?|takes? (?:a )?(?:photo|picture)s?|took (?:a )?(?:photo|picture)s?)\b/i,
    writing: /\b(?:journal(?:s|ed|ing)?|her diary|writes? it (?:all )?down|wrote it (?:all )?down)\b/i,
    reading: /\b(?:read(?:s|ing)? (?:a|her|the) (?:book|novel)|curl(?:s|ed)? up with a book)\b/i,
    crying: /\b(?:cr(?:y|ies|ied|ying)|sob(?:s|bed|bing))\b/i,
    sleep: /\b(?:naps?|napp(?:ed|ing)|(?:goes|went|going) to (?:bed|sleep)|falls? asleep|fell asleep)\b/i,
    outdoors: /\b(?:(?:goes|went|going) for a walk|fresh air)\b/i,
    meditation: /\b(?:meditat(?:es|ed|ing)|deep breaths?)\b/i,
    cooking: /\b(?:cook(?:s|ed|ing)|bak(?:es|ed|ing))\b/i,
    cleaning: /\b(?:clean(?:s|ed|ing) (?:the|her|up)|scrub(?:s|bed|bing)|tid(?:ies|ied|ying) up)\b/i,
    driving: /\b(?:(?:goes|went|going) for a drive|drives? around|drove around)\b/i,
    drink: /\b(?:pours? (?:herself|a) (?:a )?drink|takes? a (?:swig|shot)|downs? (?:a|the|her) (?:drink|shot|beer)|drink(?:s|ing)? (?:a |her |the )?(?:beer|wine|whiskey|vodka|shot))\b/i,
    smoke: /\b(?:cigarettes?|smok(?:es|ed|ing)|lights? (?:up|a cig)|vap(?:es|ed|ing))\b/i,
};
// Moodweaver 5: her character breaks too, but she writes it. These read her own message for letting it out in one of
// the ways picked under "How she breaks". With none picked, any of them counts. Plain words only, as with coping.
const YOU_BREAK = {
    binge: /\b(?:drinks? (?:herself|himself|themself) (?:stupid|sick|under)|(?:gets?|got) (?:blind |black-?out |stupidly )?drunk|downs? (?:the|a) (?:bottle|whole bottle)|bender|binge\w*)\b/i,
    rage: /\b(?:scream(?:s|ed|ing)?|shout(?:s|ed|ing)?|yell(?:s|ed|ing)?|smash(?:es|ed|ing)?|throws? (?:the|a|her|his)|threw (?:the|a|her|his)|punch(?:es|ed|ing)? the (?:wall|door|mirror)|rag(?:es|ed|ing)|explod(?:es|ed|ing))\b/i,
    cruel: /\b(?:cruel(?:ly)?|spiteful(?:ly)?|vicious(?:ly)?|twist(?:s|ed)? the knife)\b/i,
    control: /\b(?:locks? (?:every|all|the doors)|rearrang(?:es|ed|ing)|lists? and (?:rules|schedules)|scrub(?:s|bed|bing) until)\b/i,
    penance: /\b(?:confess(?:es|ed|ing)?|prays? until|on (?:her|his|their) knees|punish(?:es|ed|ing)? (?:herself|himself|themself))\b/i,
    crack: /\b(?:in front of (?:everyone|them all|people)|(?:mask|composure) (?:slips|cracks|breaks)|loses? it in public)\b/i,
    vanish: /\b(?:walks? out|storms? out|disappears?|vanish(?:es|ed)|(?:leaves|left) without a word|doesn\u2019t come home|didn\u2019t come home)\b/i,
    leave: /\b(?:packs? (?:a|her|his) (?:bag|suitcase)|packed (?:a|her|his) (?:bag|suitcase)|gets? in the car|drives? off|drove off|leaves? for good)\b/i,
    cling: /\b(?:begs? (?:him|her|them) not to (?:leave|go)|please don\u2019t (?:leave|go)|clings?|clung)\b/i,
    turn_on: /\b(?:blames? (?:him|her|them|you)|it\u2019s (?:all )?your fault|turns? on (?:him|her|them))\b/i,
    manic: /\b(?:manic|can\u2019t sleep|hasn\u2019t slept|spends? (?:all|every)|racing thoughts)\b/i,
    burn: /\b(?:quits?|burns? (?:the|that) bridge|throws? it (?:all )?away|threw it (?:all )?away)\b/i,
    tears: /\b(?:cr(?:y|ies|ied|ying)|sob(?:s|bed|bing)?|tears? (?:come|came|spill|stream))\b/i,
    collapse: /\b(?:curls? up|curled up|won\u2019t (?:eat|get up|talk)|can\u2019t get up|stays? in bed|stayed in bed)\b/i,
    panic: /\b(?:panic(?:s|ked|king)?|hyperventilat\w+|can\u2019t breathe|freez(?:es|ing)|froze|bolts?|runs? (?:away|out))\b/i,
    blank: /\b(?:dissociat\w+|zon(?:es|ed|ing) out|goes? (?:numb|blank|somewhere else)|went (?:numb|blank)|stares? at nothing)\b/i,
    quiet: /\b(?:goes? (?:very )?(?:quiet|still|calm)|went (?:very )?(?:quiet|still|calm))\b/i,
    truth: /\b(?:blurts?|blurted|says? it out loud|said it out loud|tells? (?:him|her|them) everything|told (?:him|her|them) everything)\b/i,
    wreck: /\b(?:rips? up|ripped up|tears? up|tore up|destroys?|destroyed|smash(?:es|ed) (?:her|his|their) own)\b/i,
    fixate: /\b(?:checks? (?:again|over and over)|can\u2019t stop (?:thinking|checking)|over and over|obsess(?:es|ed|ing))\b/i,
    frenzy: /\b(?:works? (?:all night|through the night|until dawn)|worked (?:all night|through the night))\b/i,
    throw_self: /\b(?:kiss(?:es|ed)? (?:a stranger|someone else)|throws? (?:herself|himself|themself) at|threw (?:herself|himself|themself) at)\b/i,
    laugh: /\b(?:laugh(?:s|ed|ing)? (?:and can\u2019t stop|hysterically|until)|hysterical laughter)\b/i,
    child: /\b(?:small and (?:scared|frightened)|pleads?|pleaded|wants? to be held)\b/i,
    self: /\b(?:hurts? (?:herself|himself|themself)|hurt (?:herself|himself|themself)|cuts? (?:herself|himself|themself)|digs? (?:her|his|their) nails in|scratch(?:es|ed) at (?:her|his|their) (?:arms|skin))\b/i,
};
export function userStressNow(ch, chat = liveChat()) {
    // 5: from what happens to her and what she writes (app/v5/world.js), never from Claude's reading of her.
    const V5 = isV5(ch), saved = getUserState(); if (!saved?.enabled || !ch || (!V5 && !bondData(ch).on) || settings().stress === false || settings().youStress === false) return null;
    const st = V5 ? view5(saved, 'user', ch, chat) : saved, track = V5 ? trackFor(ch, chat) : null;
    const mine = writes(ch), entries = [], easy = easyFor(st), secret = secretSteps(ch, chat).filter(x => x.who === 'u').map(x => ({ ...x, who: 'n' }));
    const cr = settings().crimeStress !== false ? crimesNow(ch, chat) : null, weight = Object.fromEntries(CRIME_KINDS.map(k => [k[0], k[2]]));
    const crimeAt = i => (cr?.crimes ?? []).filter(c => ['helped', 'knows'].includes(c.her)).reduce((t, c) => t + kindsOf(c).filter((k, j) => (j ? c.chainAt?.[j - 1] : c.pos) === i).reduce((u, k) => u + crimeStrain(k, weight[k] ?? 12, st, easy, crimeView(st)), 0) * (c.her === 'helped' ? 1 : 0.5), 0);
    const ids = copesOf(st).ids.map(id => COPE_BY[id]).filter(Boolean);
    // 3.6.1: only plain words for doing it count ("art" had matched inside "heart" and "start", so drawing helped
    // when she wasn't drawing). Ways with no clear words here don't ease it from your text.
    // 5.1.35: her hobbies count too, when her own message shows her doing one (a healthy way).
    const hobbies = String(st?.hobbies ?? '').toLowerCase().split(/[,;\n]|\band\b/).map(x => x.trim()).filter(x => x.length >= 4);
    const hobbyIn = t => hobbies.some(h => new RegExp(`\\b${h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split(/\s+/)[0]}`, 'i').test(t));
    const copedIn = text => { const t = inStory(String(text ?? '')); return ids.find(c => YOU_COPE[c.base]?.test(t))?.label ?? (hobbyIn(t) ? 'a hobby' : ''); };
    const ways = breaksOf(st), breakIds = ways.length ? ways : Object.keys(YOU_BREAK);
    const brokeIn = text => { const t = inStory(String(text ?? '')); const id = breakIds.find(b => YOU_BREAK[b]?.test(t)); return id ? (BREAKS.find(b => b[0] === id)?.[1] ?? id) : ''; };
    let said = '';
    // 5.1.42: her needs at each reply (low hunger or sleep wear her down, as they do him).
    let herAt = null, herIdx = -1, herNow = null; if (V5) { try { herAt = userNeedsFor(ch, chat).at ?? null; } catch { herAt = null; } }
    const herKeys = herAt ? Object.keys(herAt).map(Number).sort((a, b) => a - b) : null;
    (chat ?? []).forEach((m, i) => { if (sysMsg(m)) return; if (m?.is_user) { said = stripWeave(m.mes ?? ''); return; }
        if (!mine(m)) return; const w = weaveOf(m); if (!w) return;
        const tr = V5 ? track.get(i)?.u : null;
        if (herKeys) while (herIdx + 1 < herKeys.length && herKeys[herIdx + 1] <= i) { herIdx++; herNow = herAt[herKeys[herIdx]]; }
        entries.push({ pos: i, coped: copedIn(said), ...(V5 && herNow ? { needs: herNow } : {}), ...(V5 ? { broke: brokeIn(said) } : {}), stress: secretStrain(secret.filter(x => x.pos === i), easy.secrets), crime: crimeAt(i), guilt: crimeView(st) === 'guilty',
            ...(V5 ? { standing: tr?.ss ?? 0, relief: tr?.relief ?? 0, hours: track.get(i)?.h ?? 0, rose: (tr?.rose ?? []).filter(([id]) => !easy.feelings.has(id)) }
                : { rose: (w.seems ?? []).map(x => [feelingId(x), 5]).filter(([id]) => id && !easy.feelings.has(id)) }) });
        said = ''; });
    if (V5) skipPending(entries, chat);
    // 5.1.35: her stress follows the v5 Stress dial too (it read the classic dials), with the same tip shift as his.
    const fx = dialEffects(getStoryState(ch), { v5: V5 });
    return computeStress(entries, st, Number.isFinite(st.stressFrom) ? st.stressFrom : -1, { slip: false, escalate: false, recover: false, build: fx.stressBuild, rest: fx.stressRest, ...(V5 ? { tipShift: fx.tipShift } : {}),
        // 5: she can reach breaking point like anyone (the same roll, kept for the dice log), but the break is hers to
        // write: a pop-up tells her, and the stress from a break waits for her to let it out (owed). 5.1.3: her coping
        // picks ease her stress over time skipped off the page, the same as his (only a break waits for her).
        ...(V5 ? { habits: settings().copeHabits !== false } : {}),
        ...(V5 && settings().youBreaks !== false ? { ease: settings().stressEase, tip: pos => tipDraw(chat[pos]), owed: true } : V5 ? { ease: settings().stressEase } : {}) });
}
// 5: when her character reaches breaking point on the newest reply, a pop-up tells her once (never the note: Claude
// only learns she's at breaking point and that what she does is hers to write).
const herBreakSeen = new Set();
export function herBreakNotice(ch = target(), chat = liveChat()) {
    if (!ch || !isV5(ch)) return;
    const s = userStressNow(ch, chat); if (!s?.breaking || !s.owed) return;
    const key = `${ctx().chatId}|${msgKey(chat[s.owed.pos] ?? {})}`; if (herBreakSeen.has(key)) return; herBreakSeen.add(key);
    const her = shortName(playerName() || 'Your character'), st = getUserState(), cope = copesOf(st).ids.map(id => COPE_BY[id]?.label).filter(Boolean), brk = breaksOf(st).map(id => BREAKS.find(b => b[0] === id)?.[1]).filter(Boolean);
    const ways = [...brk, ...cope].map(x => x.toLowerCase());
    globalThis.toastr?.warning(`${her} has hit breaking point. One way it could come out: ${s.breaking.replace(/\bthemself\b/g, 'herself')}. It\u2019s yours to write, whenever you\u2019re ready. ${her}\u2019s stress comes down once you write ${her} letting it out${ways.length ? ` (${ways.join(', ')})` : ''}.`, `Moodweaver \u00b7 ${her}`, { timeOut: 20000, extendedTimeOut: 10000, closeButton: true });
}
// Secrets and leverage (1.79, engine/secrets.js): each secret's state, from the story's steps in the chat and
// your taps. Steps are read back from the chat, so a swipe takes them with it.
// 5.1.33: secrets the story made ("new Easterman: ..."), read from the chat so a swipe takes one with it. Whose:
// the name given, else the character. { n: [{ text, pos }], u: [...] }.
export function storySecrets(ch, chat = liveChat()) {
    const out = { n: [], u: [] }; if (!ch || settings().secrets === false) return out;
    const mine = writes(ch);
    (chat ?? []).forEach((m, pos) => { if (!mine(m) || sysMsg(m)) return;
        for (const step of weaveOf(m)?.secrets ?? []) if (step.state === 'new') {
            const who = step.owner && sameName(step.owner, playerName()) && !sameName(step.owner, ch.name) ? 'u' : 'n';
            out[who].push({ text: step.text, pos }); } });
    return out;
}
function secretSteps(ch, chat = liveChat()) {
    const st = getState(ch), ust = getUserState(); if (!st?.enabled || !ch || settings().secrets === false) return [];
    const add = storySecrets(ch, chat), lists = [['n', secretListAll(st, add.n)], ['u', secretListAll(ust, add.u)]]; if (!lists[0][1].length && !lists[1][1].length) return [];
    const mine = writes(ch), out = [], last = new Map();
    (chat ?? []).forEach((m, pos) => { if (!mine(m) || sysMsg(m)) return; const w = weaveOf(m);
        // 5.1.30: a step that only restates where the secret already stands (the note's line said back) isn't a new
        // slip: it doesn't count again for strain or control.
        for (const step of w?.secrets ?? []) { if (step.state === 'new') continue; const hit = matchSecret(step, lists); if (!hit) continue; const k = `${hit.who}:${hit.key}`; if (last.get(k) === step.state) continue; last.set(k, step.state); out.push({ pos, who: hit.who, key: hit.key, state: step.state }); } });
    // 3.13.15: a secret they share (it names the other one) can't be suspected or known by that other one: those
    // steps are dropped so they don't count as a hook, strain or a shift of control. Out and used still count.
    const shared = new Set(lists.flatMap(([who, list]) => list.filter(x => sharedSecret(x.text, who === 'n' ? playerName() : ch.name)).map(x => `${who}:${x.key}`)));
    // 5.1.33: suspected still counts for a shared one: someone outside the two of them suspects (a close call).
    return out.filter(x => !(shared.has(`${x.who}:${x.key}`) && x.state === 'known'));
}
// Crimes and heat (2.0.64, engine/crimes.js): what the character has done, from the story's hidden lines and what you
// typed, with your taps on top, and how much heat is on them now. Read from the chat, so a swipe takes a crime with it.
function crimesLogged(ch, chat) {
    const mine = writes(ch), out = [];
    (chat ?? []).forEach((m, pos) => { if (!mine(m) || sysMsg(m)) return; for (const item of weaveOf(m)?.crimes ?? []) out.push({ pos, item }); });
    return out;
}
// 3.11.0: evidence rides with crimes. Items are read from the chat (hidden line "evidence"), your boxes and taps;
// finding them moves what the player's character knows about the crime, and live or police-held items move heat.
function evidenceLogged(ch, chat) {
    const mine = writes(ch), out = [];
    (chat ?? []).forEach((m, pos) => { if (!mine(m) || sysMsg(m)) return; for (const item of weaveOf(m)?.evidence ?? []) out.push({ pos, item }); });
    return out;
}
// 5.1.44: story time skipped up to each message, in reply-sized steps (six hours each, skips of a day or more only).
// Her skip counts at her message; a reply that says the same skip again doesn't count it twice.
function storyShift(chat) {
    const out = []; let total = 0, herLast = 0;
    (chat ?? []).forEach((m, i) => {
        if (!m || sysMsg(m)) { out[i] = total; return; }
        const h = skipIn(m.mes ?? ''), add = m.is_user ? h : Math.max(0, h - herLast);
        if (m.is_user) herLast = h; else herLast = 0;
        if (add >= 24) total += Math.round(add / 6);
        out[i] = total;
    });
    return out;
}
export function crimesNow(ch, chat = liveChat()) {
    const st = getState(ch); if (!st?.enabled || !ch || settings().crimes === false) return null;
    const raw = crimeList(crimesLogged(ch, chat), st.crimes, cleanCrimeSet(st.crimeSet)), now = Math.max(0, (chat?.length ?? 1) - 1);
    const cover = st.crimeCover ?? 'none', dial = dialEffects(getStoryState(ch), { v5: isV5(ch) }).heat;
    // 5.1.44: heat cools with story time too: a long skip counts as a reply for every six hours of it, so two weeks
    // later the hunt has gone quieter (it cooled by replies only, so a skip left it as hot as the night it happened).
    const ext = storyShift(chat), at = pos => pos + (ext[Math.min(pos, ext.length - 1)] ?? 0), moved = list => list.map(c => ({ ...c, pos: at(c.pos), ...(Number.isFinite(c.last) ? { last: at(c.last) } : {}) }));
    const heatAt = pos => crimeHeat(moved(raw.filter(c => c.pos <= pos)), st, cover, at(pos), dial).level;
    const evidence = settings().evidence === false ? [] : evidenceList({ logged: evidenceLogged(ch, chat), typed: cleanEvidence(st.evidence), set: cleanEvidenceSet(st.evidenceSet), crimes: raw, cover: coverOf(st), support: cover, heatAt, now });
    const crimes = raw.map(c => { const mine = evidence.filter(e => e.crime === c.key);
        return { ...c, her: raiseHer(c.her, mine), ev: { live: mine.filter(isLive).length, police: mine.filter(e => e.state === 'police').length, items: mine.length } }; });
    return { crimes, evidence, now, cover, heat: crimeHeat(moved(crimes), st, cover, at(now), dial) };
}
export function secretsNow(ch, chat = liveChat()) {
    const st = getState(ch), ust = getUserState(); if (!st?.enabled || !ch || settings().secrets === false) return null;
    const steps = secretSteps(ch, chat), add = storySecrets(ch, chat);
    let mine = secretStates(secretListAll(st, add.n), steps, st.secretSet, 'n', st.secretWho);
    // 3.11.0: evidence the player's character found moves a matching secret of his up (never down): ambiguous finds
    // to Suspected, damning ones to Known. A secret matches by the crime's or the item's own words.
    const found = (crimesNow(ch, chat)?.evidence ?? []).filter(e => ['found', 'taken', 'police'].includes(e.state));
    if (found.length) { const rank = { hidden: 0, suspected: 1, known: 2, out: 3, used: 3 }, crimes = crimesNow(ch, chat).crimes;
        mine = mine.map(x => { let y = x;
            for (const e of found) { const c = crimes.find(k => k.key === e.crime), to = TYPE_BY[e.type]?.[2] === 'knows' ? 'known' : 'suspected';
                if ((rank[to] > (rank[y.state] ?? 0)) && (secretNear(y, `${e.t} ${c?.what ?? ''} ${c ? crimeLabel(c.kind) : ''}`))) y = { ...y, state: to, at: e.at, by: 'story' }; }
            return y; }); }
    // 5.1.35: Who knows what and Secrets agree. When the story shows her knowing or suspecting one of his secrets (the
    // knows field), the secret moves up to match (never down, never over what you set by hand).
    if (isV5(ch)) { let claims = []; try { claims = knowsOf(ch, playerName(), chat).filter(c => ['knows', 'suspects', 'believes'].includes(c.stance) && !c.wrong); } catch { claims = []; }
        if (claims.length) { const rank = { hidden: 0, suspected: 1, known: 2, out: 3, used: 3 };
            mine = mine.map(y => { if (y.by === 'you' || st.secretSet?.[y.key]) return y; let z = y;
                for (const c of claims) { const to = c.stance === 'suspects' ? 'suspected' : 'known'; if (rank[to] > (rank[z.state] ?? 0) && secretNear(z, c.claim)) z = { ...z, state: to, at: c.pos ?? z.at, by: 'story' }; }
                return z; }); } }
    return { mine, yours: secretStates(secretListAll(ust, add.u), steps, ust?.secretSet, 'u', ust?.secretWho), now: Math.max(0, (chat?.length ?? 1) - 1) };
}
export function opinionsNow(ch, chat = liveChat()) {
    const st = getState(ch); if (!st?.enabled || !ch || !bondData(ch).on || settings().opinions === false) return [];
    const mine = writes(ch), entries = [];
    (chat ?? []).forEach(m => { if (!mine(m) || sysMsg(m)) return; const w = weaveOf(m); if (!w) return;
        entries.push(w.moods.map(aimed).filter(x => x.about && x.delta > 0 && aimedAway(x)).map(x => ({ about: x.about, id: feelingId(x.name), delta: x.delta, cause: x.cause })).filter(x => x.id)); });
    // Your corrections (2.0.26): a word you set holds until you tap Story decides; Not at all hides them.
    const set = st.opinionSet ?? {}, list = computeOpinions(entries, st), score = { adores: 60, 'fond of': 35, 'warm toward': 15, 'cool toward': -15, resents: -35, hates: -60, 'torn about': 0 };
    const known = new Set(list.map(o => o.key));
    const fixed = list.flatMap(o => !set[o.key] ? [o] : set[o.key] === 'off' ? [] : [{ ...o, word: set[o.key], score: score[set[o.key]] ?? 0, feel: [], yours: true }]);
    // A word you set for someone the story has stopped bringing up stays until you clear it.
    for (const [key, word] of Object.entries(set)) if (!known.has(key) && word !== 'off' && st.opinionNames?.[key]) fixed.push({ key, name: st.opinionNames[key], rel: '', word, score: score[word] ?? 0, warm: 0, cold: 0, feel: [], yours: true });
    return fixed;
}
export const needOpts = ch => ({ bias: ch ? needBias(getState(ch)?.moods) : {}, self: settings().needsSelf, drift: settings().needsDrift, speed: ch && isV5(ch) ? dialEffects(getStoryState(ch), { v5: true }).needs : settings().needsSpeed, skips: settings().needsSkips, floor: settings().needsFloor });
// Intimacy entries that are on can light up like turn-ons.
const bedroomTraits = st => MOODS.filter(m => INTIMACY_CATEGORIES.has(m.category) && (st?.moods?.[m.id] ?? 0) > 0).map(m => ({ id: m.id, label: m.label }));
const WANT_STOP = new Set(['the', 'and', 'her', 'his', 'them', 'their', 'she', 'him', 'get', 'make', 'for', 'with', 'from', 'being']);
function wantMatch(text, wants) {
    const raw = String(text).toLowerCase().trim(), ws = raw.replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !WANT_STOP.has(w));
    let best = null, score = 0;
    for (const w of wants) {
        const keys = w.text.toLowerCase(), sc = keys.includes(raw) || raw.includes(keys) ? 1 : ws.filter(x => keys.includes(x)).length / Math.max(1, ws.length);
        if (sc > score) { score = sc; best = w; }
    }
    return score >= 0.5 ? best : null;
}
// Wants from the meters (1.79, engine/auto-wants.js): character only, at most two, gone once the story marks one
// done. bd: the bond already worked out for this reply, when the caller has it.
// 5.1.36: the meters' wants on 5 read his feelings toward her through the same table the bars used (engine/v5/meters5.js).
function feelMeters5(ch, chat) {
    let p = null; try { p = person5(worldFor(ch, chat), 'char'); } catch { return {}; }
    return Object.fromEntries(Object.entries(liftFrom(p?.feel ?? {}, keyName(playerName())).more).map(([k, x]) => [k, x.up]).filter(([, v]) => v > 0));
}
export function autoWantsNow(ch, chat = liveChat(), bd = null) {
    const st = getState(ch), bond = ch ? bondData(ch) : null; if (!st?.enabled || !bond || (!bond.on && !isV5(ch)) || settings().autoWants !== true) return { live: [], done: [] };
    // 5.1.35: Moodweaver 5 doesn't move the extra Bonds meters, so these never came. There, the meter's want comes from
    // the matching feeling aimed at her ("strongly" counts like a meter at 61).
    const b = isV5(ch) ? { r: 0, t: 0, more: feelMeters5(ch, chat) } : bd ?? computeBond(bond, chat.length, shortName(ch.name), shortName(playerName()), bondAxes(ch), bondList(ch, chat));
    const mine = writes(ch), replies = [];
    // 5.1.35: on Moodweaver 5 a want is done when the report's want ladder says it was acted on.
    (chat ?? []).forEach((m, i) => { if (mine(m) && !sysMsg(m)) { const w = weaveOf(m); const ws = [...(w?.wants ?? []), ...(w?.wantSteps ?? []).filter(x => x.stage === 'acted' && (!x.who || sameName(x.who, ch.name))).map(x => ({ text: x.want, status: 'done' }))]; if (ws.length) replies.push([i, { ...w, wants: ws }]); } });
    return autoWants({ values: { r: b.r, t: b.t, ...(b.more ?? {}) }, u: shortName(playerName()), replies, manual: st.wants ?? [], off: st.autoOff ?? [], moods: st.moods ?? {}, match: wantMatch, now: Math.max(0, chat.length - 1) });
}
// What the story set off, read from the hidden lines still in the chat: lit turn-ons and traits, wants
// moved or blocked, fears touched, hot buttons pressed, wants that came true, wants it suggests, and
// what it has done to your character's body. Swiping a reply takes all of it with it.
export function reactions(ch, chat = liveChat(), live = null) {
    const V5 = isV5(ch), saved = getState(ch), out = { turns: new Set(), traits: new Set(), free: [], wants: new Map(), done: new Set(), doneAt: new Map(), suggest: [], condition: [], craving: new Map(), cravingMet: new Set(), combos: [] };
    if (!saved || !ch || (!V5 && !bondData(ch).on)) return out;
    const st = V5 ? view5(saved, 'char', ch, chat) : saved; out.v5 = V5;
    const mine = writes(ch), replies = [];
    (chat ?? []).forEach((m, i) => { if (mine(m) && !sysMsg(m)) { const w = weaveOf(m); if (w) replies.push([i, w]); } });
    const wants = (st.wants ?? []).filter(w => !w.done && w.text), kind = (...k) => wants.filter(w => k.includes(w.kind));
    for (const [i, w] of replies) for (const x of w.wants ?? []) {
        if (x.status !== 'done') continue;
        const hit = wantMatch(x.text, kind('want', 'goal')); if (hit && i > (hit.after ?? -1)) { out.done.add(hit.id); out.doneAt.set(hit.id, i); }
    }
    // 5.1.32: on 5 the report's want ladder says when one was done ("kiss Lamb / acted"): a want she set that it matches
    // is done too (the old wants field isn't asked for on 5, so set wants could only be ticked by hand).
    if (V5) for (const [i, w] of replies) for (const x of w.wantSteps ?? []) {
        if (x.stage !== 'acted' || (x.who && !sameName(x.who, ch.name))) continue;
        const hit = wantMatch(x.want, kind('want', 'goal')); if (hit && i > (hit.after ?? -1)) { out.done.add(hit.id); out.doneAt.set(hit.id, i); }
    }
    const newest = replies.at(-1)?.[1];
    if (newest) {
        const traits = bedroomTraits(st);
        for (const sp of newest.sparked ?? []) { const t = sparkTarget(sp.text, st.prefs ?? {}, traits); if (t.id) out.turns.add(t.id); else if (t.trait) out.traits.add(t.trait); else out.free.push(sp); }
        for (const x of newest.wants ?? []) { if (x.status === 'done') continue; const hit = wantMatch(x.text, kind('want', 'goal')); if (hit) out.wants.set(hit.id, x.status); }
        for (const f of newest.fears ?? []) { const hit = wantMatch(f, kind('fear')); if (hit) out.wants.set(hit.id, 'touched'); }
        for (const b of newest.pressed ?? []) { const hit = wantMatch(b, kind('button')); if (hit) out.wants.set(hit.id, 'pressed'); }
    }
    const dismissed = new Set((st.wantsDismissed ?? []).map(t => String(t).toLowerCase()));
    for (const [i, w] of replies.slice(-6)) {
        const t = w.newWant; if (!t || dismissed.has(t.toLowerCase()) || wantMatch(t, st.wants ?? []) || out.suggest.some(x => x.text.toLowerCase() === t.toLowerCase())) continue;
        out.suggest.push({ text: t, index: i });
    }
    for (const [, w] of replies.slice(-12)) if (Array.isArray(w.you)) out.condition = w.you;
    // Cravings (strong turn-ons that haven't lit in a while) and combos (two things at once).
    const prefs = st.prefs ?? {}, bedroom = bedroomTraits(st);
    // 5.1.40: a turn-off the report forgot to mark (off) never counts as lit for cravings or combos.
    const litPer = replies.map(([, w]) => new Set((w.sparked ?? []).filter(sp => !sp.off).map(sp => sparkTarget(sp.text, prefs, bedroom).id).filter(id => id && !(Number(prefs[id]) < 0))));
    if (settings().cravingsOn && V5) {
        // 5: cravings build over story time, not replies: a strong turn-on unmet for a day and a half of story time (half
        // a day for an intense one) starts to pull. Lighting it again settles it.
        const crave = dialEffects(getStoryState(ch), { v5: true }).crave; // the Stress dial
        const track = trackFor(ch, chat), hrs = new Map(replies.map(([i]) => [i, track.get(i)?.h ?? 0]));
        const sinceLit = (id, upto) => { let h = 0, n = 0; for (let k = upto; k >= 0; k--) { if (litPer[k].has(id)) return { h, n, lit: true }; h += hrs.get(replies[k][0]) ?? 0; n++; } return { h, n, lit: false }; };
        // Only what can be done or had (in bed, kinks, fetishes, how they're treated), not looks or types of people.
        const CRAVE = /^(?:In bed|Kinks|Fetishes|How they're treated)/;
        const craving = upto => Object.entries(prefs).filter(([id, v]) => v >= 61 && CRAVE.test(TURN_BY_ID[id]?.group ?? '')).map(([id, v]) => ({ id, v, ...sinceLit(id, upto) }))
            .filter(x => x.n >= 3 && x.h * crave >= (x.v >= 81 ? 12 : 36)).sort((a, b) => b.v - a.v || b.h - a.h).slice(0, 2);
        const now = craving(litPer.length - 1), before = litPer.length > 1 ? craving(litPer.length - 2) : [];
        out.craving = new Map(now.map(c => [c.id, Math.round(c.h)]));
        out.cravingMet = new Set(before.filter(c => litPer.at(-1)?.has(c.id)).map(c => c.id));
        out.cravingNew = new Set(now.filter(c => !before.some(b => b.id === c.id)).map(c => c.id));
    } else if (settings().cravingsOn) {
        const before = cravingsFrom(prefs, litPer.slice(0, -1)), now = cravingsFrom(prefs, litPer);
        out.craving = new Map(now.map(c => [c.id, c.gap]));
        out.cravingMet = new Set(before.filter(c => litPer.at(-1)?.has(c.id)).map(c => c.id));
    }
    if ((V5 ? settings().combosOn !== false : settings().combosOn) && newest) {
        const list = V5 ? [] : bondList(ch, chat), bond = V5 ? { more: {} } : bondData(ch), statuses = [...out.wants.values()];
        out.combos = findCombos({ lit: litPer.at(-1) ?? new Set(), litTraits: out.traits, moods: st.moods, pressed: statuses.includes('pressed'), blocked: statuses.includes('-'),
            desire: V5 ? { a: Math.max(0, ...Object.entries(st.moods ?? {}).filter(([id]) => BY_ID[id]?.category === 'desire' && !(st.aims?.[id] ?? (st.about?.[id] ? [st.about[id]] : [''])).every(w => w && !String(w).toLowerCase().includes(keyName(playerName())))).map(([, v]) => v)) } : bond.desire?.on ? computeDesire(bond, list) : null, more: V5 ? computeMore({ ...bondData(ch).more, on: MORE_METERS.map(([k]) => k) }, [], 10, lift5(ch, chat).more).values : computeMore(bond.more, list, paceOf(bond).cap).values, cravingMet: out.cravingMet,
            needsLow: new Set((live?.needs ?? []).filter(nd => nd.known && nd.value <= 35).map(nd => nd.id)), about: st.about ?? {}, aims: st.aims, player: playerName() }, cleanCombos(st.combos), V5 ? callName(ch.name, st) : shortName(ch.name), V5 ? callName(playerName(), getUserState()) : shortName(playerName()), V5);
        // 5.1.44: on 5 every turn-on meeting goes to the combo picker (engine/v5/meet.js), which chooses; the old path keeps its cap.
        if (!V5) out.combos = out.combos.slice(0, Number(settings().turnComboCap) || 2);
        out.lit = litPer.at(-1) ?? new Set();
    }
    return out;
}
// For the Bonds tab: what has set the character off over the whole chat, and how often.
export function reactionTally(ch, chat = liveChat()) {
    const st = getState(ch), traits = bedroomTraits(st), sparks = new Map(), pressed = new Map();
    if (!st || !ch || !bondData(ch).on) return { sparks: [], pressed: [] };
    const mine = writes(ch), buttons = (st.wants ?? []).filter(w => w.kind === 'button');
    (chat ?? []).forEach(m => {
        if (!mine(m) || sysMsg(m)) return; const w = weaveOf(m); if (!w) return;
        for (const sp of w.sparked ?? []) {
            const t = sparkTarget(sp.text, st.prefs ?? {}, traits), key = t.id ? `t:${t.id}` : t.trait ? `r:${t.trait}` : `x:${sp.text.toLowerCase()}`;
            const e = sparks.get(key) ?? { text: t.id ? TURN_BY_ID[t.id].label : t.trait ? BY_ID[t.trait]?.label ?? sp.text : sp.text, off: sp.off, count: 0 }; e.count++; sparks.set(key, e);
        }
        for (const b of w.pressed ?? []) { const hit = wantMatch(b, buttons), k = (hit?.text ?? b).toLowerCase(); const e = pressed.get(k) ?? { text: hit?.text ?? b, count: 0 }; e.count++; pressed.set(k, e); }
    });
    const top = map => [...map.values()].sort((a, b) => b.count - a.count).slice(0, 8);
    return { sparks: top(sparks), pressed: top(pressed) };
}
// Needs the weave line reported, by position, read from the chat every time (never stored).
function needSteps(chat = liveChat()) {
    const out = {};
    if (!cleanBoardMeta(boardMeta()).feed) return out;
    for (let i = chat.length - 1, seen = 0; i >= 0 && seen < 40; i--, seen++) {
        const m = chat[i]; if (!m || m.is_user || sysMsg(m)) continue;
        const writer = writerOf(m); if (!writer || !bondData(writer).on) continue;
        const w = weaveOf(m); if (w && Object.keys(w.needs).length) out[i] = w.needs;
    }
    return out;
}
export async function editBoard(mutate) {
    const meta = ctx().chatMetadata?.[KEY]; if (!meta) return;
    const b = cleanBoardMeta(meta.board); mutate(b); meta.board = b;
    // 2.0.38: drawn first, then saved; the note rebuilds a moment later (and always fresh before a reply).
    renderSoon(); await persist(); await syncPrompt();
}
// A reply arrived, or one was swiped, edited, continued or deleted. Bring everything into line with
// the chat, save, and redraw.
// A birthday set before the story had a date starts counting from the first date it shows (v5 profile).
function anchorBirthdays() {
    const ch = target(); if (!ch || !isV5(ch)) return;
    const today = dayOfDate(latestBoard(ctx().chat)?.board?.date); if (today == null) return;
    for (const st of [getState(ch), getUserState()]) { const p = st?.profile5;
        if (p?.birthday && p.ageDay == null) { st.profile5 = { ...cleanProfile5(p), ageDay: today }; void persist(st); } }
}
async function boardChanged() {
    const out = reconcile();
    if (out.changed) { if (out.notes.length) run.status = out.notes.join(' '); await persist(); }
    try { anchorBirthdays(); } catch (err) { console.warn('[Moodweaver] birthday anchor', err); }
    ui.litSeen = null; // what this reply lit pulses once more
    if (ui.panel?.open) render(true);
    await syncPromptNow();
    try { herBreakNotice(); } catch (err) { console.warn('[Moodweaver] break notice', err); }
    // Music listens for the story moving on (app/music.js, wired in index.js).
    run.afterBoard?.();
}
// Bond meters, kept per character per chat.
// Who's he and who's she, for the Bonds lines. Auto reads the card and the persona description;
// a persona nobody described counts as she.
const personaAbout = (text, ch) => { const names = [ch?.name, shortName(ch?.name ?? '')].filter(x => x && x.length > 1).map(x => x.toLowerCase());
    return String(text ?? '').split(/(?<=[.!?\n])\s+/).filter(x => !/\{\{char\}\}/i.test(x) && !names.some(nm => x.toLowerCase().includes(nm))).join(' '); };
export function pronounsFor(ch, bond) {
    const pu = ctx().powerUserSettings ?? globalThis.power_user ?? {};
    // Sentences about your persona would count her pronouns as his, so only the ones that aren't are read.
    const about = String(`${ch.description ?? ''} ${ch.personality ?? ''} ${ch.scenario ?? ''} ${ch.first_mes ?? ''} ${ch.mes_example ?? ''}`).replace(/\{\{char\}\}/gi, ch.name ?? '').split(/(?<=[.!?\n])\s+/)
        .filter(x => !/\{\{user\}\}/i.test(x) && !(playerName() && x.toLowerCase().includes(playerName().toLowerCase()))).join(' ');
    return { n: bond.pn !== 'auto' ? bond.pn : guessPronoun(about) || 'they',
        // 2.4.1: your persona often talks about him too ("he's her husband"), which read as you being a man. Only the
        // sentences that don't name him count, the same way his card is read.
        u: bond.pu !== 'auto' ? bond.pu : guessPronoun(personaAbout(pu.persona_description, ch)) || 'she' };
}
function usePronouns(ch, bond) {
    const p = pronounsFor(ch, bond);
    // 5.1.44: and the names Moodweaver 5 calls them by ("Easterman" for "Doctor Easterman"), which were read as "they".
    for (const name of [ch.name, shortName(ch.name), callName(ch.name, getState(ch))]) setPronoun(name, p.n);
    for (const name of [playerName(), shortName(playerName()), callName(playerName(), getUserState())]) setPronoun(name, p.u);
}
// 3.5.0: the gender of someone a feeling is aimed at, for sexuality. The character and you from Gender on the profile;
// a side character from their own Gender on the profile, then a relation word ("her father"), then how the
// recent chat refers to them. '' when unsure, which never blocks anything.
export function genderOfName(ch, name) {
    const nm = String(name ?? '').trim().toLowerCase(); if (!nm || !ch) return '';
    const g = pronounsFor(ch, bondData(ch)), is = full => full && [String(full).toLowerCase(), String(shortName(full)).toLowerCase()].includes(nm);
    if (['you', 'her', 'him', 'them'].includes(nm) || is(playerName())) return g.u;
    if (is(ch.name)) return g.n;
    const kin = kinGender(nm); if (kin) return kin;
    // 3.14: whole words only, so Al isn't Sally.
    const words = t => String(t ?? '').toLowerCase().split(/[^a-z\u00c0-\u024f'-]+/).filter(Boolean);
    const person = getCast(ch).find(p => is(p.name)) ?? getCast(ch).find(p => words(p.name).includes(nm) || words(nm).includes(String(shortName(p.name ?? '')).toLowerCase()));
    if (['he', 'she'].includes(person?.state?.gender)) return person.state.gender;
    const key = shortName(person?.name ?? name).toLowerCase(); if (key.length < 2) return '';
    const said = (ctx().chat ?? []).slice(-30).map(m => stripWeave(m?.mes ?? '')).join(' ').split(/(?<=[.!?\n])\s+/)
        .filter(x => x.toLowerCase().includes(key) && ![playerName(), ch.name].some(o => o && x.toLowerCase().includes(shortName(o).toLowerCase()))).join(' ');
    return guessPronoun(said);
}
export function bondData(ch) {
    const meta = ctx().chatMetadata?.[KEY]; if (!meta || !ch) return cleanBond({}, false);
    meta.bond ??= {};
    const key = `char:${ch.avatar}`;
    if (!meta.bond[key]) {
        const fresh = cleanBond({ base: seedBond(ch), v: 2, pool: [...(settings().dynamicPools?.[key] ?? [])], roles: [...(settings().dynamicRoles?.[key]?.roles ?? [])], roleText: settings().dynamicRoles?.[key]?.roleText ?? '' }, settings().bondTrack);
        // 3.13.15: a new chat starts where who they are, the card or your persona says they stand (not as strangers).
        if ((ctx().chat?.length ?? 0) <= 3) autoStart(ch, fresh, []);
        meta.bond[key] = fresh;
    }
    let bond = cleanBond(meta.bond[key], settings().bondTrack);
    if (bond.v !== 2) bond = migrateBond(bond, ch);
    // 5.1.37: Moodweaver 5 always reads its hidden line, so a chat where the old weave switch was turned off would
    // have lost the web, the dials, power and wants on 5 without saying so.
    if (!bond.on && isV5(ch)) bond.on = true;
    usePronouns(ch, bond);
    meta.bond[key] = bond;
    // Roles left the dynamics list. Any picked (or chosen with I pick) move to their Relationships tag.
    const roles = [...new Set([...bond.pool, bond.fixed].filter(name => ROLE_HOMES[name]))];
    if (roles.length) {
        bond.pool = bond.pool.filter(name => !ROLE_HOMES[name]);
        if (ROLE_HOMES[bond.fixed]) bond.fixed = '';
        const where = moveRoles(ch, roles);
        if (where.length) run.status = `Roles live in Relationships now: ${where.join(', ')}.`;
    }
    const moved = moveFeelingsToMeters(ch, bond);
    if (moved.length) run.status = `Now meters on Bonds: ${moved.join(', ')}.`;
    return bond;
}
// 1.86: feelings toward you that are really a meter (TO_METER) move into that meter once: the meter takes the
// feeling's strength when that's further along than where it stands, a side meter that was off comes on, and
// the feeling leaves the list. Several feelings for one meter count as their strongest.
function moveFeelingsToMeters(ch, bond) {
    // 5.1.35: never on Moodweaver 5. Its meters aren't sent, so moving "jealous of" or "protective of" into one
    // deleted the tag and nothing reached the story (audit).
    const st = getState(ch), rel = st ? userRelation(st) : null; if (!bond?.on || !rel?.moods || isV5(ch)) return [];
    const ids = Object.keys(rel.moods).filter(id => TO_METER[id] && rel.moods[id] > 0); if (!ids.length) return [];
    const list = bondList(ch), cap = paceOf(bond).cap, want = {};
    for (const id of ids) { const [k, sign] = TO_METER[id], v = Math.round(rel.moods[id] * sign); if (Math.abs(v) > Math.abs(want[k] ?? 0)) want[k] = v; }
    const main = computeBond(bond, Infinity, 'n', 'u', null, list, true), more = cleanMore(bond.more);
    const side = computeMore({ ...more, on: MORE_METERS.map(([k]) => k) }, list, cap).values, out = [];
    for (const [k, v] of Object.entries(want)) {
        const cur = MAIN_METERS.has(k) ? main[k] ?? 0 : side[k] ?? 0, further = v > 0 ? v > cur : v < cur;
        if (MAIN_METERS.has(k)) { if (further) setMeter(bond, k, v, list); }
        else { bond.more = cleanMore(bond.more); if (!bond.more.on.includes(k)) bond.more.on.push(k); if (further) setMore(bond, k, v, list, cap); }
        out.push(MAIN_METERS.has(k) ? ({ f: 'Friendship', r: 'Romance', t: 'Trust', p: 'Control', l: 'Pull' })[k] : MORE_METERS.find(m => m[0] === k)[1]);
    }
    for (const id of ids) delete rel.moods[id];
    return [...new Set(out)];
}
// Sets each role's Relationships tag (his side toward you, both ways, a trait or a feeling) to at least 70.
function moveRoles(ch, names) {
    const st = getState(ch), out = [];
    if (!st) return out;
    for (const name of names) {
        const [kind, id] = ROLE_HOMES[name], raise = (moods, label) => { moods[id] = Math.max(moods[id] ?? 0, 70); out.push(`${fillDynamic(name, shortName(ch.name), shortName(playerName()))} \u2192 ${label}`); };
        if (kind === 'rel') { const rel = userRelation(st, true); rel.moods ??= {}; raise(rel.moods, `${RELATIONSHIP_BY_ID[id].label} (${shortName(ch.name)}\u2019s side)`); }
        else if (kind === 'shared') { const pair = getPair(`char:${ch.avatar}`, 'user', true); if (pair) { pair.moods ??= {}; raise(pair.moods, `${SHARED_BY_ID[id].label} (both ways)`); } }
        else { raise(st.moods, `${BY_ID[id].label} (${({ trait: 'Traits', psyche: 'Mind', intimacy: 'Intimacy' })[sectionOf(BY_ID[id])] ?? 'Moods'})`); listAuto(st, id); }
    }
    for (const [k, list] of Object.entries(settings().dynamicPools ?? {})) settings().dynamicPools[k] = (list ?? []).filter(name => !ROLE_HOMES[name]);
    return out;
}
// Meter steps used to be stored by message number, which deletions shifted and a long chat
// capped. Now they're read from the chat. Each meter keeps exactly the value it shows today, anchored
// just before the newest reply, so swiping that reply straight after updating takes its step away.
function migrateBond(bond, ch) {
    const chat = ctx().chat ?? [], list = bondList(ch, effectiveChat(chat)), old = storedSteps(bond, chat.length), last = list.at(-1), prev = list.at(-2);
    for (const k of METERS) {
        const shown = clamp(bond.base[k] + old.reduce((sum, x) => sum + (x.s[k] ?? 0), 0), -100, 100);
        bond.anchors[k] = last ? { v: clamp(shown - (bond.steps[last.pos]?.[k] ?? 0), -100, 100), key: prev?.key ?? '', pos: prev?.pos ?? -1 } : { v: shown, key: '', pos: -1 };
    }
    bond.steps = {}; bond.v = 2;
    return bond;
}
// One step per reply of this character's that has a weave line, oldest first, from the chat itself.
// Hidden messages still count: hiding a reply isn't taking it back.
// Romance points from what a reply lit: +1 per turn-on (+2 when it's strong), \u22121 per turn-off (\u22122 when strong),
// at most 3 either way. Each phrase is matched once per chat read.
function sparkRomance(prefs) {
    const seen = new Map();
    const one = sp => { const key = `${sp.off ? '-' : '+'}${sp.text}`;
        if (!seen.has(key)) { const v = prefs[sparkTarget(sp.text, prefs).id] ?? 0; seen.set(key, v ? Math.sign(v) * (Math.abs(v) >= 61 ? 2 : 1) : sp.off ? -1 : 0); }
        return seen.get(key); };
    return (sparks = []) => clamp(sparks.reduce((sum, sp) => sum + one(sp), 0), -3, 3);
}
// Whether a reply mentions one of the things someone is into (words of five letters or more, plurals and endings allowed).
function touchesInterest(st, text) {
    const into = `${cleanInterests(st?.interests)} ${cleanInterests(st?.hobbies)}`.toLowerCase().split(/[^a-z]+/).filter(x => x.length >= 5).map(x => x.slice(0, Math.max(5, x.length - 1))); if (!into.length) return false;
    return stripWeave(String(text ?? '')).toLowerCase().split(/[^a-z]+/).some(x => into.some(stem => x.startsWith(stem)));
}
// Heated right now: a desire feeling at clear or above, or one the latest line names (it may not be saved yet).
// Used to read words like "wet" as arousal rather than water.
// 1.91.3: light wants (checking them out, flirty, coy) never count, and a desire feeling the latest line names only
// counts once it is already at 21 or more (a glance at 15 in a bar argument once read a spilt drink as arousal).
const LIGHT_WANT = new Set(LIGHT_DESIRE);
const DESIRE_IDS = new Set(MOODS.filter(m => m.category === 'desire' && !LIGHT_WANT.has(m.id)).map(m => m.id));
// base: whether a desire feeling is already at clear or above, worked out once by a caller that asks per message (2.0:
// bondList asked it per feeling per message over the whole chat, which made the Bonds tab take seconds on long chats).
const heatedBase = st => { const moods = st?.moods ?? {}; for (const id of DESIRE_IDS) if ((moods[id] ?? 0) >= 41) return true; return false; };
function heated(st, names = [], base = heatedBase(st)) {
    const moods = st?.moods ?? {};
    return base || (names ?? []).some(n => { const id = feelingId(n); return DESIRE_IDS.has(id) && (moods[id] ?? 0) >= 21; });
}
// 3.14: bondList replays every hidden line in the chat, and a redraw asked for it several times. It's kept until the chat
// (any message, swipe, edit, hide) or one of the things it reads changes, so a tap on a long chat reads it once.
const bondMemo = new Map();
export function bondList(ch, chat = liveChat()) {
    if (!ch) return [];
    const stored = ctx().chatMetadata?.[KEY]?.bond?.[`char:${ch.avatar}`], nudge = stored?.nudge !== false, scale = paceOf(stored).lean;
    const hisSt = getState(ch), yourSt = getUserState();
    const key = JSON.stringify([ctx().chatId ?? '', ch.avatar, ch.name, playerName(), chatStamp(chat), nudge, scale, heatedBase(hisSt), heatedBase(yourSt), hisSt?.prefs ?? {}, yourSt?.prefs ?? {},
        hisSt?.secrets ?? '', yourSt?.secrets ?? '', mindSideScale(hisSt?.moods), mindSideScale(yourSt?.moods), hisSt?.enabled ?? null, settings().secrets !== false, bedroomTraits(hisSt), solo()]);
    const hit = bondMemo.get(ch.avatar);
    if (hit?.key === key) return [...hit.list];
    const list = bondListNow(ch, chat, stored, nudge, scale, hisSt, yourSt);
    bondMemo.set(ch.avatar, { key, list }); if (bondMemo.size > 8) bondMemo.delete(bondMemo.keys().next().value);
    return [...list];
}
function bondListNow(ch, chat, stored, nudge, scale, hisSt, yourSt) {
    const mine = writes(ch), out = [];
    // Read once, not per message (1.96.4): getState rebuilds its catalogue view every call, and this loop runs over the whole chat.
    const hisBase = heatedBase(hisSt), yourBase = heatedBase(yourSt), hisMind = mindSideScale(hisSt?.moods), yourMind = mindSideScale(yourSt?.moods);
    const prefs = hisSt?.prefs ?? {}, sparkPull = sparkRomance(prefs), yourPrefs = yourSt?.prefs ?? {};
    let youBefore = [];
    const secret = nudge ? secretSteps(ch, chat) : [];
    (chat ?? []).forEach((m, pos) => {
        if (!mine(m)) return;
        const w = weaveOf(m); if (!w) return;
        // A lit turn-on warms the romance a step and a lit turn-off cools it, when the line didn't move it itself.
        const step = { stays: w.stays ?? [], hd: w.handled ?? [], f: w.f, r: w.r || sparkPull(w.sparked), t: w.t, p: w.pRaw ? powerChange(w.pRaw, ch.name, playerName()) : w.p, l: w.lRaw ? powerChange(w.lRaw, ch.name, playerName()) : 0, thinks: w.thinks, sparks: w.sparked, d: w.desire ?? null, m: w.meters ?? null, dy: w.dynamic || '' };
        // 3.0: each side's dials (engine/sides.js). When the line scored sides but not the old meters, the character's
        // side gives friendship, romance and trust back, so the dynamics reading them keep working.
        const sd = sideStep(w.sides ?? [], ch.name, playerName());
        // 4.5.0: a reply with a turning point is major, so its reasons without a tag last (engine/sides.js defaultLife).
        if (w.remember) step.major = true;
        if (w.v5) { step.v5 = true; scaleSide(sd, 'c', hisMind); scaleSide(sd, 'u', yourMind); }
        if (sd.c || sd.u) { step.sd = sd; if (sd.c && !w.f && !w.r && !w.t) { const old = toMeters(sd.c); step.f = old.f; step.r = old.r || step.r; step.t = old.t; } }
        // 3.1: a hold gained gives its holder pull, and spending one tugs a little more (engine/strings.js).
        for (const x of w.strings ?? []) { const who = whoOf(x.who, ch.name, playerName()); if (who) step.l = clamp((step.l ?? 0) + (who === 'n' ? 1 : -1) * (x.act === 'hold' ? 3 : 2), -25, 25); }
        // 1.86: a "toward" feeling that is really a meter (obsessed, trusts, resents) moves that meter instead, unless
        // the line moved it itself. "off" drops a one-way feeling a good step.
        for (const x of w.toward ?? []) {
            const id = relationId(x.name, playerName()), to = id && TO_METER[id]; if (!to || (x.delta <= -100 && to[1] < 0)) continue;
            const [k, sign] = to, d = x.delta <= -100 ? -15 : Math.max(-25, Math.min(25, Math.round(x.delta * 0.6 * sign))) || sign * Math.sign(x.delta);
            if (MAIN_METERS.has(k)) { if (!step[k]) step[k] = d; } else if (!step.m?.[k]) step.m = { ...(step.m ?? {}), [k]: d };
        }
        // Feelings that rose this reply nudge the matching meters, unless the line moved them itself.
        // Facts that came on this reply (his from the line, yours when the "you" list gains one) nudge meters too.
        const youHot = w.you ? heated(yourSt, w.seems, yourBase) : false, hisHot = w.moods.some(x => x.delta > 0) ? heated(hisSt, w.moods.map(y => y.name), hisBase) : false;
        const you = w.you ? w.you.map(x => factId(x, youHot, true)).filter(Boolean) : youBefore, hisFacts = [...w.moods.filter(x => x.delta > 0).map(x => factId(x.name, hisHot)), ...(w.facts ?? []).filter(x => !x.off).map(x => factId(x.name, false, true))].filter(Boolean);
        const newYou = you.filter(id => !youBefore.includes(id)); youBefore = you;
        // His own lit turn-ons, and yours he saw land, warm his desire a little when the line gave it no step.
        const lit = (w.sparked ?? []).filter(sp => !sp.off).length + (w.noticed ?? []).filter(x => (yourPrefs[sparkTarget(x, yourPrefs).id] ?? 0) > 0).length;
        if (lit && !step.d?.a && !step.d?.release) step.d = { ...(step.d ?? {}), a: Math.min(6, 2 * lit) };
        // A release only counts when the reply agrees it was his: not when the same reply's board still has him
        // hard or aching, and not when the line raised his desire feelings (her climax read as his, 1.78).
        if (step.d?.release) { const b = parseBoard(m.mes), body = String(b?.physical ?? '').toLowerCase(), horny = /\b(hard|aching|throbbing|erection|straining)\b/.test(body) && !/\b(spent|sated|came|finished)\b/.test(body) ? 72 : hornyFromBoard(b), rising = w.moods.some(x => x.delta > 0 && DESIRE_IDS.has(feelingId(x.name)));
            if ((horny !== null && horny >= 61) || rising) step.d = { ...step.d, release: false, a: step.d.a || 4 }; }
        // A secret that moved this reply shifts control and the meters it belongs to, when the line didn't.
        const sn = secretNudges(secret.filter(x => x.pos === pos));
        // 2.0.64: a crime you helped with this reply draws you in: Complicity rises, when the line didn't move it.
        if ((w.crimes ?? []).some(item => parseCrime(item)?.her === 'helped')) sn.m.cm = Math.max(sn.m.cm ?? 0, 4);
        if (sn.p && !step.p) step.p = Math.round(sn.p * scale) || Math.sign(sn.p);
        if (Object.keys(sn.m).length) step.m = { ...Object.fromEntries(Object.entries(sn.m).map(([k, v]) => [k, Math.max(1, Math.round(v * scale))])), ...(step.m ?? {}) };
        out.push({ pos, key: readOf(m).wkey, s: nudge ? withFacts(withNudges(step, w.moods.filter(x => x.delta > 0 && !aimedAway(x)).map(x => feelingId(aimed(x).name)).filter(Boolean), scale), hisFacts, newYou, scale) : step });
    });
    if (out.length) { const traits = bedroomTraits(hisSt); for (const x of out.slice(-3)) x.s = { ...x.s, sparks: x.s.sparks.map(sp => ({ ...sp, ...sparkTarget(sp.text, prefs, traits) })) }; }
    return out;
}
// Your persona's own side toward this character (Has them on a string, Captor of\u2026), or {}.
function yourSide(ch) {
    const name = String(ch?.name ?? '').toLowerCase();
    const mine = (getUserState()?.relationships ?? []).find(r => r.target === '{{char}}' || resolveRelationName(r.target).toLowerCase() === name);
    return mine && mine.enabled !== false ? mine.moods ?? {} : {};
}
// What each of you shows of the other's turn-ons and turn-offs (engine/turns.js), read from what's set:
// char: his turn-ons and turn-offs that you show; user: yours that he shows.
let signsBusy = false;
export function chatSigns(ch, bond = bondData(ch)) {
    // 5.1.40: on 5 the feelings and story facts live in the v5 world, so the signs read the live view (raw state kept
    // pre-5 feelings forever and never saw facts the story set). Building the v5 world can ask for the signs itself
    // (bond seeding); that inner call reads the saved state, or the two would call each other forever.
    let st, me;
    if (signsBusy) { st = getState(ch); me = getUserState(); }
    else { signsBusy = true; try { st = liveState('char', ch); me = liveState('user', ch); } finally { signsBusy = false; } }
    if (!st || !me) return { char: new Map(), user: new Map() };
    const g = pronounsFor(ch, bond), rel = userRelation(st);
    // Ages from the card and persona when the profile's Age box is empty.
    const pu = ctx().powerUserSettings ?? globalThis.power_user ?? {}, hisAge = ageInText(`${ch.description ?? ''} ${ch.personality ?? ''}`), yourAge = ageInText(pu.persona_description);
    return { ages: { char: cleanAge(st.age) || hisAge, user: cleanAge(me.age) || yourAge }, char: turnSigns({ state: st, age: hisAge }, { state: me, he: g.u, age: yourAge, ties: yourSide(ch) }),
        user: turnSigns({ state: me, age: yourAge }, { state: st, he: g.n, age: hisAge, ties: rel && rel.enabled !== false ? rel.moods ?? {} : {} }) };
}
// Your turn-ons the character has picked up on from the story: the hidden line's "noticed" names them. Once
// makes it a suspicion and twice means he knows (a suspected one becomes known the first time). Read from the
// replies still in the chat, after the point you last set it by hand, so a swipe takes it back. Returns the
// knowledge with those raised (marked learned), for the note and the panel; what you set stays as it was.
export function knowledgeNow(ch, chat = liveChat()) {
    const known = getKnowledge(ch), prefs = getUserState()?.prefs ?? {};
    if (!ch || !bondData(ch).on || !Object.values(prefs).some(Boolean)) return known;
    const mine = writes(ch), counts = new Map();
    (chat ?? []).forEach((m, i) => {
        if (!mine(m) || sysMsg(m)) return;
        for (const text of weaveOf(m)?.noticed ?? []) {
            const id = sparkTarget(text, prefs).id, key = `turn:${id}`;
            if (id && i >= (knowledgeEntry(known[key]).from ?? -1)) counts.set(key, (counts.get(key) ?? 0) + 1);
        }
    });
    if (!counts.size) return known;
    const out = { ...known }, u = shortName(playerName()), sk = getState(ch)?.skills ?? {}, lvl = Math.max(Number(sk.reading_people) || 0, Number(sk.psychology) || 0);
    for (const [key, n] of counts) {
        const e = knowledgeEntry(known[key]); if (e.mode === 'known') continue;
        // 5.1.40: someone good at reading people (Reading people or Psychology 5+) knows from one clear reaction; someone
        // bad at it (-3 or lower) needs three before it's more than a guess.
        const need = lvl >= 5 ? 1 : lvl <= -3 ? 3 : 2;
        out[key] = { mode: n >= need || (e.mode === 'suspected' && need <= 2) ? 'known' : 'suspected', source: e.source || `picked it up from how ${u} reacts`, learned: true };
    }
    return out;
}
// A new meter starts from the relationship sliders already set toward the player, so an existing
// romance doesn't open at "no spark". Later replies move it from there.
// The same reading of the sliders seeds new meters and shapes the named dynamic (bond.js). His turn-ons
// that you show warm the romance a little, his turn-offs cool it, and their opposite helps.
export function bondAxes(ch, bond = null) {
    const st = getState(ch), rel = st ? userRelation(st) : null;
    const pair = ctx().chatMetadata?.[KEY]?.pairs?.[pairId(`char:${ch.avatar}`, 'user')];
    const his = rel && rel.enabled !== false ? rel.moods ?? {} : {}, shared = pair?.enabled !== false ? pair?.moods ?? {} : {}, yours = yourSide(ch);
    const axes = sliderAxes(his, shared, yours), me = getUserState(), myMoods = me?.enabled ? me.moods ?? {} : {};
    // What's on the cards leans the dynamic toward the kinds that fit it (moods, ties, a clash between their moods).
    // 2.0.20: the moment between them, mood against mood (only his feelings toward you, not ones aimed elsewhere).
    const hisNow = Object.fromEntries(Object.entries(st?.moods ?? {}).filter(([id]) => !st?.about?.[id]));
    const clash = clashOf({ n: hisNow, u: myMoods }, { n: shortName(ch.name), u: shortName(playerName()) }, id => (BY_ID[id]?.label ?? id).split('/')[0].trim().toLowerCase());
    const recent = liveChat().slice(-4).filter(m => m && !sysMsg(m)).slice(-2).map(m => m.mes ?? '').join(' ');
    // 1.86: feelings that became meters still lift the dynamics that fit them, read from the side meters.
    const b = bond ?? bondData(ch), fromMeters = b?.on ? meterTies({ more: computeMore(b.more, bondList(ch), paceOf(b).cap, isV5(ch) ? lift5(ch).more : null).values }) : {};
    // 2.0.51: who they are to each other counts like a tie set at clear, and leans toward its kind of dynamic.
    const roles = (b?.roles ?? []).map(x => ROLE_BY_ID[x.id]).filter(Boolean), roleTies = Object.fromEntries(roles.flatMap(r => r[5]).map(id => [id, 61]));
    const lean = dynamicLean([hisNow, myMoods], { ...fromMeters, ...roleTies, ...shared, ...his, ...yours }, clash?.group ?? '', stripWeave(recent));
    for (const r of roles) lean.groups[r[4]] = Math.min(1, (lean.groups[r[4]] ?? 0) + 0.5);
    lean.sig = b?.on ? sigFor(ch, b, roles.map(r => r[0])) : null;
    return { ...axes, r: axes.r + signsPull(chatSigns(ch, bond ?? bondData(ch)).char), lean, slept: sleptTogether({ ...shared, ...his, ...yours }), genders: b ? pronounsFor(ch, b) : {}, moment: clash ? { name: clash.name, line: clash.line, group: clash.group } : null, nature: natureNow(ch, st, me), shadow: shadowMeters(b, st, { ...shared, ...his }) };
}
// 4.9.0: what signatures are checked against (engine/signatures.js): who is held, kept hidden, where the feelings
// came from, what keeps happening, which way power runs. Read from the chat, once per chat version.
let sigMemo = { key: '', sig: null };
function sigFor(ch, b, roleIds = []) {
    const chat = liveChat(), key = `${ch.avatar}|${chatStamp(chat)}|${JSON.stringify(b.sides ?? {})}|${JSON.stringify(b.base ?? {})}|${roleIds.join(',')}`;
    if (sigMemo.key === key) return sigMemo.sig;
    let sig = null;
    try {
        const list = bondList(ch, chat), half = LIFE_HALF[b.pace] ?? LIFE_HALF.steady, last = list.length - 1, closed = closingsOf(list);
        const why = (x, w) => Object.fromEntries(Object.entries(x.s?.sd?.r?.[w] ?? {}).map(([k, r]) => [k, r?.why]).filter(([, t]) => t));
        let pr = {}; try { pr = pronounsFor(ch, b) ?? {}; } catch { pr = {}; }
        const names = { c: ch.name, u: playerName(), cp: pr.n, up: pr.u };
        const steps = list.map((x, i) => { const st = { i, c: x.s?.sd?.c ?? {}, u: x.s?.sd?.u ?? {}, why: { c: why(x, 'c'), u: why(x, 'u') }, hd: x.s?.hd ?? [] }; st.acts = actsOf(st, names); return st; });
        // One event per reply and side, weighed by its strongest lifespan: open and lasting count in full, passing
        // ones fade to what they leave behind, settled ones count for what's left (forgiven half, resolved a quarter).
        const events = [];
        list.forEach((x, i) => { for (const w of ['c', 'u']) {
            const r = x.s?.sd?.r?.[w]; if (!r) continue;
            let wt = 0;
            for (const [k, y] of Object.entries(r)) {
                const c = closed.get(`${i}|${w}|${k}`), life = y.life || defaultLife(Number(x.s?.sd?.[w]?.[k]) || 0, x.s?.major);
                const one = c ? (c.kind === 'fg' ? 0.5 : c.kind === 'ac' ? 0.75 : stepWeight('p', last - c.at, half)) : stepWeight(life === 'e' || life === 'b' ? 'p' : life, last - i, half);
                wt = Math.max(wt, one);
            }
            events.push({ i, who: w, d: x.s?.sd?.[w] ?? {}, why: why(x, w), w: Math.round(wt * 100) / 100 });
        } });
        const stays = { c: [], u: [] };
        for (const x of list) for (const y of x.s?.stays ?? []) stays[!y.who || keyName(y.who) === keyName(ch.name) ? 'c' : 'u'].push(y);
        const st = getState(ch), me = getUserState(), rel = st ? userRelation(st) : null;
        const secrets = [...secretList(st), ...secretList(me)].map(x => String(x?.text ?? ''));
        const now = computeSides(b, list, paceOf(b).cap);
        sig = pairSignals({ events, steps, stays, facts: { c: st?.moods ?? {}, u: me?.moods ?? {} }, secrets, roles: roleIds, ties: { ...(rel?.moods ?? {}) }, need: { c: now.c?.a ?? 0, u: now.u?.a ?? 0 } });
    } catch { sig = null; }
    sigMemo = { key, sig };
    return sig;
}
// 2.0.23: how their natures fit, from his traits and yours (core traits count most). Up to three pairings.
// 2.3.1: Mind settings pair up too (with traits and with each other), under their own cap.
const traitsOf = st => Object.fromEntries(Object.entries(st?.moods ?? {}).filter(([id, v]) => v > 0 && BY_ID[id] && (sectionOf(BY_ID[id]) === 'trait' || sectionOf(BY_ID[id]) === 'psyche' || BY_ID[id].category === 'sexual_nature') && !st?.about?.[id]));
const mindOnly = st => Object.fromEntries(Object.entries(traitsOf(st)).filter(([id]) => sectionOf(BY_ID[id]) === 'psyche'));
// 5: the same pairings, named the way the version 5 note names people.
export const natureFor5 = (ch, st, me, names) => natureNow(ch, st, me, names);
function natureNow(ch, st, me, names = null) {
    if (!st || !me?.enabled) return [];
    const word = id => (BY_ID[id]?.label ?? id).split('/')[0].trim().toLowerCase();
    // Settings \u203a Combos \u203a Starred only: just the starred traits pair up.
    const only = settings().traitCombos === 'starred', pick = (x, core) => only ? { ...mindOnly(x), ...Object.fromEntries(Object.entries(traitsOf(x)).filter(([id]) => (core ?? []).includes(id))) } : traitsOf(x);
    const mind = new Set([...Object.keys(mindOnly(st)), ...Object.keys(mindOnly(me))]);
    return natureOf(pick(st, st.core), pick(me, me.core), { n: new Set(st.core ?? []), u: new Set(me.core ?? []) }, names ?? { n: shortName(ch.name), u: shortName(playerName()) }, word, mind);
}
// 2.0.19: meters that are switched off still get a rough reading from his feelings and the ties set toward you,
// so a dynamic you turned on that tests them can come up. Only meters something speaks to; the rest stay unread.
function shadowMeters(bond, st, ties) {
    const on = new Set(bond?.on ? cleanMore(bond.more).on : []), delta = meterShadow(st?.moods, st?.about);
    for (const [id, [k, sign]] of Object.entries(TO_METER)) { const v = ties?.[id] ?? 0; if (v > 0) delta[k] = (delta[k] ?? 0) + v * sign * 0.5; }
    const out = {};
    for (const [k, d] of Object.entries(delta)) {
        const def = MORE_METERS.find(m => m[0] === k); if (!def || on.has(k) || !d) continue;
        out[k] = clamp(Math.round(def[3] + d), def[2] ? -100 : 0, 100);
    }
    return out;
}
// 1.96: whether the two have slept together yet, for the dynamics that assume it (NEEDS_SEX): a tie that means it, or
// a message earlier in this chat where sex plainly happened. Checked once per chat length.
const SLEPT_TIES = ['lovers', 'married', 'exes', 'affair', 'secret_relationship', 'friends_with_benefits', 'one_night_stand', 'long_term_partners'];
let sleptMemo = { key: '', yes: false };
function sleptTogether(ties) {
    if (SLEPT_TIES.some(id => (ties?.[id] ?? 0) > 0)) return true;
    const chat = liveChat(), key = `${ctx().chatId ?? ''}:${chatStamp(chat)}`;
    if (sleptMemo.key !== key) sleptMemo = { key, yes: chat.some(m => m && !sysMsg(m) && typeof m.mes === 'string' && sexHappened(m.mes)) };
    return sleptMemo.yes;
}
// Why each mood or fact is where it is, from the replies still in the chat: raised by the story, brought by a
// fact, wearing off, fading. who: 'char' or 'user' (yours only change when a fact runs its course). Anything you
// changed by hand since gets no note. For the faint "why" lines in the panel (Settings \u203a Show why).
export function whyMap(ch, who = 'char') {
    const list = ctx().chatMetadata?.[KEY]?.applied?.[`char:${ch?.avatar}`] ?? [], st = who === 'user' ? getUserState() : getState(ch), out = new Map(), seen = new Set();
    for (let i = list.length - 1; i >= 0; i--) {
        const rec = list[i], ago = list.length - 1 - i, when = ago === 0 ? 'last reply' : `${ago + 1} replies ago`;
        for (const [id, [a, b]] of Object.entries((who === 'user' ? rec.um : rec.m) ?? {})) {
            if (seen.has(id)) continue; seen.add(id);
            if (!(st?.moods?.[id] > 0) || st.moods[id] !== b) continue;
            const fx = who === 'user' ? rec.ufx : rec.fx;
            out.set(id, `${fx?.[id] ?? (rec.f?.includes(id) ? 'fading, not mentioned lately' : b > a ? 'the story raised it' : 'the story eased it')}${st.about?.[id] ? ` (at ${st.about[id]})` : ''}, ${when}`);
        }
    }
    return out;
}
// What's shaping where they stand, for the Bonds card: the ties set between them at clear or above, strongest
// first (n: his side toward you, u: yours toward him, both: both ways), and his turn-ons' pull on romance.
export function bondDrivers(ch) {
    const st = getState(ch), rel = st ? userRelation(st) : null;
    const pair = ctx().chatMetadata?.[KEY]?.pairs?.[pairId(`char:${ch.avatar}`, 'user')];
    const from = (moods, side, byId) => Object.entries(moods ?? {}).filter(([id, v]) => v >= 41 && byId[id]).map(([id, value]) => ({ label: byId[id].label.replace(/\s*\{other\}\s*/g, ' ').trim(), side, value }));
    const ties = [...from(rel && rel.enabled !== false ? rel.moods : {}, 'n', RELATIONSHIP_BY_ID), ...from(pair && pair.enabled !== false ? pair.moods : {}, 'both', SHARED_BY_ID), ...from(yourSide(ch), 'u', RELATIONSHIP_BY_ID)]
        .sort((a, b) => b.value - a.value).slice(0, 4);
    return { ties, warm: signsPull(chatSigns(ch).char), offer: offerTie(ch, rel) };
}
// A tie the dynamic implies, once it has held for OFFER_AFTER replies (checked then and halfway). Only offered.
function offerTie(ch, rel) {
    const bond = bondData(ch); if (!bond?.on || !bond.extra || bond.fixed) return null;
    const list = bondList(ch); if (list.length < OFFER_AFTER) return null;
    const n = shortName(ch.name), u = shortName(playerName()), axes = bondAxes(ch, bond);
    const now = computeBond(bond, Infinity, n, u, axes, list), key = now.dynamic.key;
    const held = [OFFER_AFTER, OFFER_AFTER / 2].every(k => computeBond(bond, Infinity, n, u, axes, list.slice(0, -k), true).byMeters.key === key);
    const offer = held ? tieOffer(now, rel && rel.enabled !== false ? rel.moods : {}, bond.offered) : null;
    return offer && !TO_METER[offer.id] ? { ...offer, label: RELATIONSHIP_BY_ID[offer.id].label, dynamic: now.dynamic.name } : null;
}
// The same idea switched on in more than one place (a meter, the dynamic, his slider toward you, a
// both-ways tag, a story trope). Worked out from what the note would actually send; syncPrompt sends each
// idea once and the Bonds tab lists them with a tidy button.
export function bondOverlaps(ch, history, bond = bondData(ch), list = null, bd = null) {
    if (!bond?.on) return [];
    const st = getState(ch), story = getStoryState(ch), rel = st ? userRelation(st) : null;
    const pair = ctx().chatMetadata?.[KEY]?.pairs?.[pairId(`char:${ch.avatar}`, 'user')];
    const steps = list ?? bondList(ch, history);
    const d = bd ?? (bond.extra ? computeBond(bond, history.length, shortName(ch.name), shortName(playerName()), bondAxes(ch), steps) : null);
    const sent = { meters: saidMeters(bond.more, steps, paceOf(bond).cap), base: d && (d.t >= 10 || d.t <= -20) ? { t: d.t } : {}, dynamic: d?.dynamic.key ?? '' };
    return findOverlaps({ sent, rel: rel && rel.enabled !== false ? rel.moods : {}, shared: pair && pair.enabled !== false ? pair.moods : {},
        story: story?.enabled ? story.moods : {}, moods: st?.moods ?? {} });
}
// Names for the Bonds tab's "Doubled up" list.
export function overlapNames(list, n, u) {
    const name = x => x.kind === 'meter' ? `${MORE_METERS.find(m => m[0] === x.id)?.[1] ?? x.id} meter` : x.kind === 'base' ? 'Trust meter'
        : x.kind === 'dynamic' ? `${fillDynamic(x.id, n, u)} (dynamic)` : x.kind === 'rel' ? `${RELATIONSHIP_BY_ID[x.id]?.label ?? x.id} ${u} (${n}\u2019s side)`
        : x.kind === 'shared' ? `${SHARED_BY_ID[x.id]?.label ?? x.id} (both ways)` : `${BY_ID[x.id]?.label ?? x.id} (${x.kind === 'story' ? 'story' : 'moodlet'})`;
    return list.map(o => ({ key: o.key, label: o.label, keep: name(o.keep), both: o.both.map(name), drop: o.drop.filter(x => !feedsMeters(x)).map(name),
        held: o.drop.filter(feedsMeters).map(name), also: o.also.map(name) }));
}
// Sliders and both-ways tags that also move the meters (trusts, obsessed, captor of\u2026). The note can skip them,
// but Tidy leaves them on: turning them off would shift the meters and maybe the dynamic.
export const feedsMeters = x => x.kind === 'rel' ? Object.values(sliderAxes({ [x.id]: 100 })).some(Boolean) : x.kind === 'shared' ? Object.values(sliderAxes({}, { [x.id]: 100 })).some(Boolean) : false;
// A new bond has no pronoun choices yet, so it's seeded with the guessed ones.
// 3.13.15: the start a fresh chat finds by itself: who they are (roles) first, then the lorebook entries that fired,
// then the card and your persona. Returns { id, why } or null. Nothing found leaves them as they were.
// 4.0.8: the intro: the card's greeting and the first few messages of the chat (her setup), read before the
// lorebook and the card, since that's where this chat says they stand right now.
export function introText(ch) {
    const chat = (ctx().chat ?? []).slice(0, 4).filter(m => m && !m.is_system), greet = chat.length ? '' : String(ch?.first_mes ?? ch?.data?.first_mes ?? '');
    return [greet, ...chat.map(m => String(m.mes ?? ''))].join('\n').replace(/<!--[\s\S]*?-->/g, ' ').slice(0, 20000);
}
export function findStart(ch, bond) {
    const n = ch?.name ?? '', u = playerName(), roles = (bond?.roles ?? []).map(r => r.id);
    const byRole = startFromRoles(roles); if (byRole) { const pick = bond.roles.find(r => r.id === byRole.role); return { id: byRole.id, why: roleText(pick, shortName(n), shortName(u), pronounsFor(ch, bond)) || 'who they are' }; }
    const intro = startFromText(introText(ch), n, u); if (intro) return { id: intro.id, why: `the intro: \u201c${intro.said}\u201d` };
    const lore = startFromRoles(loreRoles(n, u).map(r => r.id)); if (lore) return { id: lore.id, why: 'the lorebook' };
    const card = [ch?.description, ch?.personality, ch?.scenario, ch?.data?.description, ch?.data?.personality, ch?.data?.scenario].filter(Boolean).join('\n').replace(/\{\{char\}\}/gi, n);
    const pu = ctx().powerUserSettings ?? globalThis.power_user ?? {}, persona = String(pu.persona_description ?? '').replace(/\{\{char\}\}/gi, n);
    const found = startFromText(`${card}\n${persona}`.slice(0, 30000), n, u);
    return found ? { id: found.id, why: `\u201c${found.said}\u201d` } : null;
}
function autoStart(ch, bond, list) {
    const found = findStart(ch, bond);
    // A start found earlier whose reason has gone (the role was taken off) goes back to nothing.
    if (!found || !START_BY_ID[found.id]) { if (bond.start?.by === 'auto') { applyStart(bond, 'strangers', list, { setMeter, setMore }); bond.start = null; } }
    else if (found.id !== bond.start?.id) applyStart(bond, found.id, list, { by: 'auto', why: found.why, setMeter, setMore });
    applyLean(ch, bond, list);
}
// 4.0.8: the player's own side, where the persona or the intro says how their character feels about this one.
// 4.1.1: or where the first reply's read says it (given), which wins.
function applyLean(ch, bond, list, given = null, force = false) {
    const pu = ctx().powerUserSettings ?? globalThis.power_user ?? {}, lean = given ?? leanFromText(introText(ch), ch?.name ?? '', playerName(), String(pu.persona_description ?? ''));
    if (lean && (force || bond.start?.lean !== lean.said)) {
        const pos = list.at(-1)?.pos ?? -1, sd = bond.sides ?? {}, set = { c: { ...(sd.set?.c ?? {}) }, u: { ...(sd.set?.u ?? {}) } };
        for (const [k, v] of Object.entries(lean.side)) set.u[k] = { v, pos };
        bond.sides = { ...sd, set };
        bond.start = { ...(bond.start ?? { id: 'strangers', by: 'auto', pos }), lean: lean.said };
    }
}
// 4.1.1: the first reply's own read of where they stand ("already:" in its hidden line), from the first few of the
// character's replies. { id, word, rest, text } or null.
export function alreadyOf(ch, chat = ctx().chat ?? []) {
    const mine = writes(ch); let seen = 0;
    for (const m of chat) {
        if (!mine(m)) continue; if (++seen > 3) break;
        const text = weaveOf(m)?.already; const found = text && startFromAlready(text);
        if (found && START_BY_ID[found.id]) return { ...found, text };
    }
    return null;
}
// Ask for it while no reply has given it yet, for the first two replies, unless she picked the start herself.
export const askAlready = (ch, bond, list) => Boolean(bond?.on && bond.start?.by !== 'you' && list.length < 2 && !alreadyOf(ch));
// 4.0.8: until the first reply, the start follows the intro too (her own setup message comes after the chat opened).
// 4.1.1: once the first reply has said where they stand, that sets the start (as where they were before that reply,
// so its own moves count on top), over anything matched from the intro, card, persona or lorebook.
export function refreshStart(ch) {
    const bond = bondData(ch); if (!ch || !bond.on || bond.start?.by === 'you') return false;
    const read = (ctx().chat?.length ?? 0) <= 12 ? alreadyOf(ch) : null, list = bondList(ch);
    const before = JSON.stringify([bond.start, bond.sides?.set]);
    if (read) {
        const why = `the first reply's read of the intro: \u201c${read.text.slice(0, 100)}\u201d`;
        if (bond.start?.why === why) return false;
        applyStart(bond, read.id, [], { by: 'auto', why, setMeter, setMore });
        applyLean(ch, bond, [], leanFromWords(read.rest), true);
    } else {
        if (list.length || (ctx().chat?.length ?? 0) > 6) return false;
        autoStart(ch, bond, list);
    }
    if (JSON.stringify([bond.start, bond.sides?.set]) === before) return false;
    ctx().chatMetadata[KEY].bond[`char:${ch.avatar}`] = cleanBond(bond, settings().bondTrack);
    return true;
}
const seedBond = ch => Object.fromEntries(Object.entries(bondAxes(ch, cleanBond({}, false))).map(([k, v]) => [k, Math.round(v * 0.8)]));
export const userRelation = (st, create = false) => {
    const you = playerName().toLowerCase();
    let relation = (st.relationships ??= []).find(r => r.target === '{{user}}' || resolveRelationName(r.target).toLowerCase() === you);
    if (!relation && create) { relation = cloneRelationships([{ id: newId(), target: '{{user}}', enabled: true, moods: {} }])[0]; st.relationships.push(relation); }
    return relation;
};
// What a reply can move: the character's feelings and their relationship toward the player.
// Pinned sliders never move. Anything not in the catalogue stays put.
export const moodTarget = st => ({
    get: id => st.moods[id] ?? 0,
    set: (id, v) => { if (BY_ID[id]) st.moods[id] = v; },
    pinned: id => !BY_ID[id] || Boolean(st.pins?.[id]),
});
const relTarget = relation => ({ get: id => relation.moods[id] ?? 0, set: (id, v) => { relation.moods[id] = v; }, pinned: () => false });
const fedOf = (meta, writer) => ((meta.boardFed ??= {})[`char:${writer.avatar}`] ??= { moods: {}, rel: {} });
const labelOf = (st, id) => BY_ID[id]?.label ?? RELATIONSHIP_BY_ID[id]?.label ?? (id.startsWith('custom:') ? 'their own feeling' : id);
// ---- What each reply changed, kept by the reply ----
// meta.applied['char:avatar'] lists, oldest first, every reply whose changes were applied:
// { k: reply key, m: { feeling: [before, after] }, r: { relationship: [before, after] }, fed: board bookkeeping before, mem: memory id }.
// A swiped, regenerated, edited or deleted reply at the end is undone exactly, however many there are.
export const untouchedMemory = m => m?.boardText && m.text === m.boardText && m.value === 55;
function remember(writer, key, raw) {
    if (!writer || isNone(raw)) return '';
    const pair = getPair(`char:${writer.avatar}`, 'user', true); if (!pair) return '';
    const text = String(raw).replace(/^[\[(\u201c"]+|[\])\u201d"]+$/g, '').trim().slice(0, 160);
    pair.memories ??= [];
    if (!text || pair.memories.some(m => m.text.toLowerCase() === text.toLowerCase())) return '';
    const id = newId();
    pair.memories.push({ id, text, value: 55, who: 'both', src: key, boardText: text });
    // Only the newest 8 untouched ones are kept; edit or re-rate one and it's yours for good.
    const auto = pair.memories.filter(untouchedMemory);
    if (auto.length > 8) { const drop = new Set(auto.slice(0, auto.length - 8).map(m => m.id)); pair.memories = pair.memories.filter(m => !drop.has(m.id)); }
    return id;
}
function forget(writer, id) {
    const pair = id && writer ? getPair(`char:${writer.avatar}`, 'user') : null;
    if (pair?.memories) pair.memories = pair.memories.filter(m => !(m.id === id && untouchedMemory(m)));
}
// Facts running their course for one person over one reply, and (feel: true) the feelings they bring
// (engine/moodpace.js). Changes st in place. Returns { m: { id: [before, after] }, fx: { id: why }, fc: the
// clock before }, for the reply's record, so a swipe or Undo puts it all back.
function runFacts(st, hours, named, feel = false, hold = null, heal = 1) {
    const fc = structuredClone(st.factClock ?? {}), before = { ...st.moods }, fx = {};
    const step = factStep(st.moods, st.factClock ?? {}, hours, named, st.pins ?? {}, undefined, heal);
    st.factClock = step.clock;
    const after = new Map(step.ended.map(id => [FACTS[id].then, FACTS[id].label]));
    for (const [id, v] of Object.entries(step.set)) { if (hold?.m?.has(id)) continue; st.moods[id] = v; fx[id] = after.has(id) ? `after ${after.get(id).toLowerCase()}` : v ? 'wearing off' : 'wore off'; }
    if (feel) for (const [id, v, fact] of factFeelings(st.moods, id => !st.pins?.[id] && !hold?.m?.has(id))) { st.moods[id] = v; fx[id] = `from ${FACTS[fact].label.toLowerCase()}`; }
    const m = Object.fromEntries(Object.keys(fx).filter(id => (before[id] ?? 0) !== st.moods[id]).map(id => [id, [before[id] ?? 0, st.moods[id]]]));
    return { m, fx, fc };
}
const mergeMoved = (rec, moved) => { for (const [id, [a, b]] of Object.entries(moved)) rec.m[id] = [rec.m[id]?.[0] ?? a, b]; };
// What the story says is true of someone now: the character's facts from the board's Physical State, yours from
// the hidden line's "you" list (facts) and "seems" list (how you come across). A fact named comes on at STORY_ON
// and runs its course; a feeling named rises to it. When the line gives the whole list (full), the ones it put
// on and has since left off go: a fact comes off, a feeling fades a step each reply. Pinned ones and ones you set
// yourself stay. kind: 'state' for facts, 'mood' for feelings. Returns { id: [before, after] }; fx says why.
const STORY_ON = 50, STORY_FADE = 15, STORY_BUILD = 10, STORY_TOP = 80, YOURS_FADE = 5;
// Which feelings a read feeling pushes down (2.0.12): tears, fear or anger take the shine off happy and calm, and the reverse.
const MOOD_AGAINST = { sad: ['happy', 'calm'], scared: ['happy', 'calm'], angry: ['happy', 'calm'], happy: ['sad', 'scared', 'angry'], calm: ['scared', 'angry'] };
// full 'loose' (the character's board) only takes off facts that don't run a course: those wear off by the clock.
// The story keeps at most FACT_CAP facts on one person at a time; past that the oldest one it put on comes off.
// Who-they-are facts (a job, a past, a status, an accent: not body, bed, substances or places, and not ones that
// run a course) only come off when the line says so, an opposite comes on, or they pass their own cap of 8, so the
// board's Physical State dropping them never does (1.78).
const FACT_CAP = 8;
const lasting = id => { const m = BY_ID[id]; return Boolean(m) && m.kind === 'state' && !m.lasts && !['body', 'bedroom', 'substances', 'setting'].includes(m.category); };
function fromStory(st, named, fx, { kind = 'state', hold = null, full = false } = {}) {
    const moved = {}, set = (id, v, why) => { moved[id] = [moved[id]?.[0] ?? st.moods[id] ?? 0, v]; st.moods[id] = v; fx[id] = why; };
    const mine = new Set(st.fromStory ?? []), fact = kind === 'state';
    for (const id of named) {
        const v = st.moods[id] ?? 0;
        // A feeling seen again while already strong builds a little (2.0.12), so crying reply after reply outweighs an old high.
        if (!fact && v >= STORY_ON && v < STORY_TOP && !st.pins?.[id] && !hold?.m?.has(id)) { set(id, Math.min(STORY_TOP, v + STORY_BUILD), 'how the story reads you'); continue; }
        if (st.pins?.[id] || hold?.m?.has(id) || (fact ? v > 0 : v >= STORY_ON)) continue;
        set(id, STORY_ON, fact ? 'the story put it on' : 'how the story reads you'); if (!v) mine.add(id);
        if (fact && settings().factOpposites !== false) for (const o of OPPOSITE_OF[id] ?? []) if ((st.moods[o] ?? 0) > 0 && !st.pins?.[o] && !named.has(o)) { set(o, 0, 'its opposite came on'); mine.delete(o); }
    }
    // Feelings that don't fit how the story reads you now (happy while it reads you crying or scared) drop a step a reply,
    // whoever set them, unless pinned or read again (2.0.12). They used to hold until changed by hand.
    if (!fact) {
        const kinds = new Set([...named].map(id => BY_ID[id]?.category)), against = new Set([...kinds].flatMap(k => MOOD_AGAINST[k] ?? []).filter(k => !kinds.has(k)));
        if (against.size) for (const [id, v] of Object.entries(st.moods)) {
            const m = BY_ID[id];
            if (!(v > 0) || !m || sectionOf(m) !== 'mood' || !against.has(m.category) || named.has(id) || st.pins?.[id] || hold?.m?.has(id)) continue;
            const to = Math.max(0, v - STORY_FADE); set(id, to, 'doesn\u2019t fit how the story reads you now'); if (!to) mine.delete(id);
        }
        // Feelings you set yourself are the story's to move too (2.0.13): while it doesn't read them in you they ease off
        // slowly, a few points a reply. Pinned ones stay; ones the story put on fade faster below.
        if (full) for (const [id, v] of Object.entries(st.moods)) {
            const m = BY_ID[id];
            if (!(v > 0) || !m || sectionOf(m) !== 'mood' || mine.has(id) || named.has(id) || id in moved || st.pins?.[id] || hold?.m?.has(id)) continue;
            set(id, Math.max(0, v - YOURS_FADE), 'easing off, not seen in you lately');
        }
    }
    if (full) for (const id of mine) {
        if ((BY_ID[id]?.kind === 'state') !== fact || named.has(id) || (full === 'loose' && (BY_ID[id]?.lasts || lasting(id)))) continue;
        const v = st.moods[id] ?? 0; if (!v || st.pins?.[id]) { mine.delete(id); continue; }
        const to = fact ? 0 : Math.max(0, v - STORY_FADE);
        set(id, to, to ? 'fading, not seen lately' : 'the story took it off'); if (!to) mine.delete(id);
    }
    if (fact) {
        const on = [...mine].filter(id => BY_ID[id]?.kind === 'state' && (st.moods[id] ?? 0) > 0 && !st.pins?.[id]);
        for (const group of [on.filter(id => !lasting(id)), on.filter(lasting)]) for (const id of group.slice(0, Math.max(0, group.length - FACT_CAP))) { set(id, 0, 'made room for newer facts'); mine.delete(id); }
    }
    st.fromStory = [...mine];
    return moved;
}
// Who a feeling is about, when the hidden line says it's someone other than you ("angry +10 at his wife"), so
// the note can say so and the feeling isn't turned on you. "angry at his wife +10" is split the same way, unless
// the whole phrase is a feeling's own name. A rise with nobody named means it's general again.
// Kissing or making out in a reply: one clear sign plus one more touch word, so a hand at a throat in a fight doesn't count.
const CUT_HOLD = 8; // messages (about four replies)
const KISS = /\b(kiss(?:es|ed|ing)?|making out|made out|moan(?:s|ed|ing)?|grind(?:s|ed|ing)?|straddl\w*|undress\w*)\b/i;
const TOUCH = /\b(lips?|mouth|tongue|throat|neck|collarbone|jaw|thighs?|hips?|breath|skin|chest)\b/gi;
const SEXUAL = /\b(naked|undress\w*|nipples?|thrust\w*|grind\w*|hard against|between (?:her|his|their) (?:legs|thighs)|moan\w*|gasp\w*|arch(?:es|ed|ing) into)\b/gi;
const DENIED = /\b(pull(?:s|ed)? away|pushe[sd]? (?:him|her|them) (?:away|back)|not yet|stops? (?:him|her|them)|stopped|interrupt\w*|knock(?:s|ed|ing) at|ache[sd]? for|frustrat\w*)\b/i;
// Free scene reading for the desire family, when the hidden line named none: kissing warms them, plainly sexual
// touch makes them horny, and being stopped mid-way leaves them frustrated.
export function sceneFeelings(text) {
    const t = String(text ?? '').replace(/<!--[\s\S]*?-->/g, ''), out = [];
    if (!intimate(t)) return out;
    const sexual = new Set((t.match(SEXUAL) ?? []).map(w => w.toLowerCase())).size;
    out.push(sexual >= 2 ? ['horny', 10] : ['heated', 6]);
    if (DENIED.test(t)) out.push(['sexually frustrated', 6]);
    return out;
}
export const intimate = text => { const t = String(text ?? '').replace(/<!--[\s\S]*?-->/g, ''); return KISS.test(t) && new Set((t.match(TOUCH) ?? []).map(w => w.toLowerCase())).size >= 2; };
// A feeling the line aims at someone other than you ("murderous +10 at her father") doesn't nudge the meters toward
// you (2.0.19): plans for her father were raising Urge to hurt toward her.
function aimedAway(x) {
    const about = aimed(x).about; if (!about) return false;
    return ![playerName(), shortName(playerName()), 'you', 'them', 'her', 'him'].some(v => String(v).toLowerCase() === about.toLowerCase());
}
// "angry at his wife +10": the feeling and who it's about. Split first (2.0.26): the loose name match used to read
// the whole phrase as the plain feeling, so a feeling about someone else landed on the player. A name that is a
// feeling's own label as written (one with "at" in it) stays whole.
const EXACT_NAME = new Set(MOODS.flatMap(m => [m.id.replace(/_/g, ' '), ...m.label.toLowerCase().split('/').map(t => t.trim())]));
function aimed(x) {
    if (x.about || EXACT_NAME.has(String(x.name).toLowerCase())) return x;
    // The raw text keeps the name's capital, which tells a person from a thing (opinions.js).
    const m = String(x.raw ?? x.name).match(/^(.+?)\s+(?:at|about|toward|towards|over|of|for|with)\s+(.+)$/i);
    return m && (feelingId(m[1].toLowerCase()) || factId(m[1].toLowerCase())) ? { ...x, name: m[1].toLowerCase(), about: m[2].slice(0, 40) } : x;
}
function aimAt(st, list, rec) {
    // A bare her or him in the hidden line is the player in a two-person scene, never someone else (2.0.27).
    const you = new Set([playerName(), shortName(playerName()), 'you', 'them', 'her', 'him'].map(v => String(v).toLowerCase()));
    for (const x of list) {
        const id = feelingId(x.name); if (!id || !rec.m[id] || x.delta <= 0) continue;
        const about = x.about && !you.has(x.about.toLowerCase()) ? x.about : '';
        if ((st.about?.[id] ?? '') === about) continue;
        (rec.ab ??= {})[id] = st.about?.[id] ?? '';
        st.about ??= {}; if (about) st.about[id] = about; else delete st.about[id];
    }
}
// hold: feelings you moved by hand after an earlier version of this same swipe (before it was continued
// or its hidden line edited). They're yours now, so the new version leaves them alone.
function intakeFacts(writer, st, m) {
    const who = { name: writer?.name ?? '', pronoun: pronounsFor(writer, bondData(writer)).n }, out = [];
    const drug = drugTaken(m.mes, who); if (drug && BY_ID[drug]) out.push(drug);
    const chat = ctx().chat ?? [], at = chat.indexOf(m), mine = writes(writer);
    if (drinksIn(m.mes, who)) {
        let n = 0, seen = 0;
        for (let i = at < 0 ? chat.length - 1 : at; i >= 0 && seen < DRINKS_WINDOW; i--) { const x = chat[i]; if (!x || sysMsg(x) || !mine(x)) continue; seen++; if (drinksIn(x.mes, who)) n++; }
        const id = drinkFact(n); if (id && !((st.moods?.drunk ?? 0) > 0 && id === 'tipsy')) out.push(id);
    }
    return out;
}
// asked: your message this reply answers, when it comes straight before it (so your skills count it once).
function applyReply(meta, writer, st, m, b, hold = null, asked = null, prev = null) {
    const w = bondData(writer).on ? weaveOf(m) : null, boardKey = readOf(m).boardKey;
    const rec = { k: w ? readOf(m).lkey : boardKey ? `b|${boardKey}` : '', m: {}, r: {}, fed: null, mem: '' }, notes = [];
    if (!rec.k) return null;
    if (!st.enabled) return { rec, notes };
    // Where the story moves his things (2.0.30): left in the truck, put in a drawer, grabbed. Places you tapped stay yours.
    const moved = placesFrom(his(m.mes, { name: writer?.name ?? '', pronoun: pronounsFor(writer, bondData(writer)).n }), (st.inventory ?? []).filter(i => !i.where));
    // 3.14: where each was before goes on the record, so a swipe or delete puts it back.
    for (const item of st.inventory ?? []) if (moved[item.id] && item.at !== moved[item.id]) { (rec.inv ??= {})[item.id] = item.at ?? ''; item.at = moved[item.id]; }
    // Time this reply covers, and the facts the story names in it, for facts running their course.
    // 2.0.49: a time skip said in words (in this reply's narration or your message before it) counts as well as the
    // board clocks, for facts running their course and for feelings moving on.
    const board = parseBoard(m.mes), clockHours = replyHours(prev ? parseBoard(prev.mes) : null, board, REPLY_HOURS);
    const said = Math.min(24 * 400, Math.max(skipIn(m.mes), skipIn(asked?.mes ?? ''))), hours = Math.max(clockHours, Math.min(said, 24 * 14)), skipH = Math.max(said, clockHours);
    // The skip comes first, so the feelings this reply's line names land on top of what's left after it.
    const fadeOf = state => { const moved = skipFade(state.moods, skipH, state.pins ?? {}); for (const [id, [, z]] of Object.entries(moved)) state.moods[id] = z; return moved; };
    let skipped = {};
    if (st.enabled && b.feed && st.moodAuto !== false) { const moved = skipped = fadeOf(st); if (Object.keys(moved).length) { mergeMoved(rec, moved); rec.fx = { ...(rec.fx ?? {}), ...Object.fromEntries(Object.keys(moved).map(id => [id, skipWords(skipH)])) }; notes.push(`${skipWords(skipH)}: feelings moved on`); } }
    // 3.14: the board carries its last Physical State forward, so a fact the last board already had is an echo: it keeps
    // the fact on but doesn't restart its clock, and can't bring back one that has worn off. Only the hidden line, the
    // narration or a board naming it fresh does that.
    const hot = heated(st, w?.moods?.map(x => x.name)), prevBoard = prev ? parseBoard(prev.mes) : null;
    const echoed = new Set([...factsIn(prevBoard?.physical, hot), ...factsIn(prevBoard?.state, hot)]);
    const boardNamed = [...factsIn(board?.physical, hot), ...factsIn(board?.state, hot)];
    const factsNamed = new Set(boardNamed.filter(id => !echoed.has(id)));
    const boardOn = id => !echoed.has(id) || (st.moods?.[id] ?? 0) > 0;
    const facts = feel => {
        if (!b.feed) return;
        // What the board's Physical State and Location name comes on first (the hidden line has had its say by now);
        // ones the story put on and the board has dropped come off, and a place goes when the Location changes.
        const fx = {};
        // The hidden line's own "facts" list (1.78): what it names comes on, and "\u2026 off" takes off one the story put on.
        const told = (w?.facts ?? []).filter(x => !x.off).flatMap(x => [...factsIn(x.name, hot, true)]), ended = (w?.facts ?? []).filter(x => x.off).flatMap(x => [...factsIn(x.name, hot, true)]);
        // What he takes in the narration itself (2.0.29), when the line and the board didn't name it: a drug, and drinks
        // counted over his recent replies.
        const taken = intakeFacts(writer, st, m); for (const id of taken) if (!told.includes(id)) told.push(id);
        for (const id of told) factsNamed.add(id);
        if (st.moodAuto !== false) for (const id of ended) if ((st.moods[id] ?? 0) > 0 && !st.pins?.[id] && (st.fromStory ?? []).includes(id)) { rec.m[id] = [rec.m[id]?.[0] ?? st.moods[id], 0]; st.moods[id] = 0; fx[id] = 'the story took it off'; st.fromStory = st.fromStory.filter(x => x !== id); }
        if (st.moodAuto !== false) { const was = structuredClone(st.fromStory ?? []); mergeMoved(rec, fromStory(st, new Set([...told, ...[...factsIn(board?.physical, hot)].filter(id => told.includes(id) || boardOn(id)), ...(board?.location ? placesIn(board.location, board.time) : (st.fromStory ?? []).filter(id => BY_ID[id]?.category === 'setting'))]), fx, { hold, full: board?.physical || board?.location ? 'loose' : false })); if (JSON.stringify(was) !== JSON.stringify(st.fromStory)) rec.sf = was; }
        const r = runFacts(st, hours, factsNamed, feel, hold, dialEffects(getStoryState(writer)).heal); mergeMoved(rec, r.m); rec.fc = r.fc;
        Object.assign(fx, r.fx); if (Object.keys(fx).length) rec.fx = { ...(rec.fx ?? {}), ...fx };
    };
    if (w) {
        if (b.feed) {
            // Feelings the story names are matched to the catalogue. "Only my list" keeps the story to the
            // feelings on the character's list.
            const listOnly = st.moodScope === 'list', listed = id => !listOnly || st.loadout?.includes(id) || (st.moods[id] ?? 0) > 0;
            // Body facts that come and go (drunk, bleeding, sore) can be named there too.
            // A feeling you ended by hand stays ended for the next few replies whatever the line says (it's often just
            // copying an older board); after that the story can bring it back, and doing so forgets the cut.
            const at = ctx().chat?.indexOf(m) ?? -1, fresh = id => st.cut?.[id] !== undefined && (at < 0 || at - st.cut[id] < CUT_HOLD);
            const resolve = name => { const fact = factId(name, hot); if (fact) { factsNamed.add(fact); return fact; } const id = feelingId(name); return id && listed(id) && !fresh(id) ? id : null; };
            // The character's own switch, the pace cap, and arousal from the desire card reaching Horny
            // (the desire field used to take it, so Horny never moved while the card was on).
            const pace = movePace(writer), named = new Set();
            const list = st.moodAuto === false ? [] : w.moods.map(x => ({ ...aimed(x), delta: paceDelta(x.delta, pace) }));
            // A snap (2.0.11): when the line breaks a strong hot or hard feeling outright, the one feeling it raised most
            // comes in at up to twice the usual step, taking its place.
            if (list.length && settings().snaps !== false && w.moods.some(x => { const id = feelingId(x.name), v = st.moods[id] ?? 0; return id && !hold?.m?.has(id) && snapped(id, v, x.delta <= -100 ? 0 : Math.max(0, v + x.delta)); })) {
                const top = w.moods.reduce((best, x, i) => x.delta > 0 && x.delta > (w.moods[best]?.delta ?? 0) ? i : best, -1);
                if (top >= 0) list[top].delta = paceDelta(w.moods[top].delta, { ...pace, step: pace.step * 2 });
            }
            if (st.moodAuto !== false && w.desire?.a && !list.some(x => feelingId(x.name) === 'horny')) list.push({ name: 'horny', delta: paceDelta(w.desire.a * 4, pace) });
            // Feelings the line put under "toward" (aroused, obsessed with her, in love) are feelings too, so they reach
            // the Moods tab as well as Bonds. Halved, since toward moves in bigger steps.
            if (st.moodAuto !== false) for (const x of w.toward) {
                const name = x.name.replace(/\s+(?:with|for|about|toward|towards|at|on|by|over)\s+.*$/, ''), id = feelingId(name);
                if (id && !list.some(y => feelingId(y.name) === id)) list.push({ name, delta: paceDelta(x.delta <= -100 ? x.delta : Math.round(x.delta / 2) || Math.sign(x.delta), pace) });
            }
            // 2.3.9: out in public (a bar, a club, a street) desire builds at half speed unless the reply is plainly sexual,
            // so a lit turn-on or a warm look doesn't leave him aroused through a whole evening out.
            if (publicScene(m.mes, PUBLIC_FACTS.some(id => (st.moods?.[id] ?? 0) > 0)) && !EXPLICIT_WORDS.test(m.mes))
                for (const x of list) if (x.delta > 0 && BY_ID[feelingId(x.name)]?.category === 'desire') x.delta = Math.ceil(x.delta / 2);
            // A reply that's plainly physical (kissing, mouths on skin) with no desire named still warms them a little.
            if (st.moodAuto !== false && !list.some(x => BY_ID[feelingId(x.name)]?.category === 'desire')) for (const [name, delta] of sceneFeelings(m.mes)) list.push({ name, delta: paceDelta(delta, pace) });
            // The scene touching what they're into (Facts \u203a Into) puts them a little in their element, never past strong.
            if (st.moodAuto !== false && (st.moods.in_their_element ?? 0) < 41 && !list.some(x => feelingId(x.name) === 'in_their_element') && touchesInterest(st, m.mes)) list.push({ name: 'in their element', delta: paceDelta(8, pace) });
            // 3.5.0: sexuality. Attraction and romance toward someone outside who this person is drawn to don't land.
            if (st.orient) { const self = pronounsFor(writer, bondData(writer)).n;
                for (let i = list.length - 1; i >= 0; i--) { const x = list[i]; if (x.delta > 0 && isRomance(BY_ID[feelingId(x.name)]) && !drawnTo(st, self, genderOfName(writer, x.about || playerName()))) list.splice(i, 1); } }
            rec.m = track(moodTarget(st), list, (name, delta) => { const id = resolve(name, delta); if (id) named.add(id); return id && hold?.m?.has(id) ? null : id; });
            // The skip's moves came before this line's, so their starting values are what Undo goes back to.
            for (const [id, [a, z]] of Object.entries(skipped)) rec.m[id] = [a, rec.m[id]?.[1] ?? z];
            aimAt(st, list, rec);
            for (const id of Object.keys(rec.m)) if (st.moods[id] > 0 && st.cut?.[id] !== undefined) { (rec.cu ??= {})[id] = st.cut[id]; delete st.cut[id]; }
            let fromBoard = new Set();
            const relation = userRelation(st, Boolean(w.toward.length || w.feels.length));
            if (relation) {
                const before = { ...relation.moods };
                track(relTarget(relation), w.toward, name => { const id = relationId(name, playerName()); return !id || asMeter(writer, id) || hold?.r?.has(id) ? null : id; });
                // Older lines named feelings without numbers ("feels: wary, drawn").
                if (w.feels.length) { const fed = fedOf(meta, writer); rec.fed = structuredClone(fed); feedValues(relation.moods, {}, fed.rel, relationsFromBoard({ toward: w.feels.join(', ') }, playerName()).filter(x => !asMeter(writer, x.id))); }
                rec.r = diff(before, relation.moods);
            }
            // The board's State words fill in feelings the hidden line didn't name. The line wins for
            // anything it names, and those stop being the board's to fade.
            if (settings().boardWithWeave && board?.state) {
                const named = Object.fromEntries(w.moods.map(x => [feelingId(x.name), true]).filter(([id]) => id));
                const fed = fedOf(meta, writer); rec.fed ??= structuredClone(fed);
                const before = { ...st.moods };
                // Only feelings that are off and weren't ended by hand: the board mostly echoes these notes, so letting it
                // hold up a live feeling kept one (giddy) going forever.
                feedValues(st.moods, { ...st.pins, ...named }, fed.moods, feelingsFromBoard(board).filter(x => !named[x.id] && !(before[x.id] > 0) && st.cut?.[x.id] === undefined));
                const boardMoved = diff(before, st.moods); Object.assign(rec.m, boardMoved); fromBoard = new Set(Object.keys(boardMoved));
            }
            facts(st.moodAuto !== false);
            // Feelings nobody mentioned for a while fade, on the character's pace. Pinned ones and
            // traits never do. Recorded with the reply, so a swipe or Undo puts them back.
            if (st.moodAuto !== false && st.moodFade !== false) {
                for (const id of Object.keys(rec.m)) if (!fromBoard.has(id)) named.add(id);
                const values = {};
                for (const [id, v] of Object.entries(st.moods)) if (v > 0 && !st.pins?.[id] && analysed(BY_ID[id]) && !hold?.m?.has(id)) values[id] = v;
                rec.q = structuredClone(st.moodQuiet ?? {});
                const keep = heldBy(lastDynamic.get(writer.avatar)), held = new Set(Object.keys(values).filter(id => keep.has(BY_ID[id].category)));
                const { faded, quiet } = fadeStep(values, named, st.moodQuiet ?? {}, movePace(writer), held);
                st.moodQuiet = quiet;
                const target = moodTarget(st);
                for (const [id, v] of Object.entries(faded)) { rec.m[id] = [values[id], v]; target.set(id, v); rec.f = [...(rec.f ?? []), id]; }
            }
            notes.push(...Object.keys(rec.m).filter(id => !rec.f?.includes(id) && rec.fx?.[id] !== 'wearing off').map(id => labelOf(st, id)), ...Object.keys(rec.r).map(id => labelOf(st, id)),
                ...Object.entries(w.needs).map(([k, v]) => `${k} ${needWord(v).toLowerCase()}`));
        }
        if (settings().boardMemories) rec.mem = remember(writer, rec.k, w.remember);
    } else {
        // No weave line: the board's State and Toward words nudge feelings instead.
        if (board && b.feed) {
            const fed = fedOf(meta, writer); rec.fed = structuredClone(fed);
            const before = { ...st.moods };
            feedValues(st.moods, st.pins, fed.moods, feelingsFromBoard(board).filter(x => st.cut?.[x.id] === undefined));
            rec.m = diff(before, st.moods);
            if (board.toward !== undefined) {
                const readings = relationsFromBoard(board, playerName()).filter(x => !asMeter(writer, x.id)), relation = userRelation(st, readings.length > 0);
                if (relation) { const was = { ...relation.moods }; feedValues(relation.moods, {}, fed.rel, readings); rec.r = diff(was, relation.moods); }
            }
            notes.push(...Object.keys(rec.m).filter(id => st.moods[id] > 0).slice(0, 4).map(id => labelOf(st, id)));
        }
        if (board && settings().boardMemories && board.remember !== undefined) rec.mem = remember(writer, rec.k, board.remember);
        facts(st.moodAuto !== false);
    }
    for (const id of Object.keys(rec.m)) if (st.moods[id] > 0) listAuto(st, id);
    pruneAuto(st);
    for (const [id, [a, z]] of Object.entries(trimFeelings(st))) rec.m[id] = [rec.m[id]?.[0] ?? a, z];
    if (rec.mem) notes.push('remembered a moment');
    // Your facts: what the hidden line's "you" list names comes on (and what it put on and then leaves off comes
    // off), then they run their course on the same clock. The list keeps the ones it names going.
    const me = getUserState();
    if (me?.enabled && b.feed) {
        const meHot = heated(me, w?.seems), listed = new Set((w?.you ?? []).flatMap(x => [...factsIn(x, meHot, true)])), seems = new Set((w?.seems ?? []).map(feelingId).filter(Boolean));
        const ufx = {}, sf = structuredClone(me.fromStory ?? []), fc = structuredClone(me.factClock ?? {});
        const skipped = fadeOf(me); for (const id of Object.keys(skipped)) ufx[id] = skipWords(skipH);
        // 3.14: merged step by step, so each value keeps where it was before this reply (a swipe puts that back).
        const um = { ...skipped }, keep = moved => { for (const [id, [a, z]] of Object.entries(moved ?? {})) um[id] = [um[id]?.[0] ?? a, z]; };
        if (w?.you) keep(fromStory(me, listed, ufx, { full: true }));
        if (w?.seems) keep(fromStory(me, seems, ufx, { kind: 'mood', full: true }));
        const r = runFacts(me, hours, new Set([...listed, ...factsIn(board?.physical, meHot)]), false, null, dialEffects(getStoryState(writer)).heal);
        for (const [id, [a]] of Object.entries(skipped)) if (um[id]) um[id][0] = a;
        for (const [id, [a, z]] of Object.entries(r.m)) um[id] = [um[id]?.[0] ?? a, z];
        for (const [id, [a, z]] of Object.entries(trimFeelings(me))) um[id] = [um[id]?.[0] ?? a, z];
        Object.assign(ufx, r.fx);
        if (Object.keys(um).length) { rec.um = um; rec.ufx = ufx; me.revision = (me.revision || 0) + 1; notes.push(...Object.keys(um).filter(id => /^(the story|how the story)/.test(ufx[id] ?? '')).map(id => `${playerName()}: ${labelOf(me, id).toLowerCase()}${me.moods[id] ? '' : ' off'}`)); }
        if (rec.um || JSON.stringify(fc) !== JSON.stringify(me.factClock ?? {})) rec.uc = fc;
        if (JSON.stringify(sf) !== JSON.stringify(me.fromStory ?? [])) rec.usf = sf;
    }
    // The cast in the scene (1.87): the hidden line's "cast" list moves one feeling and one fact each, feelings the
    // story gave them fade when it stops naming them, and their facts run their course on the same clock. Anyone
    // out of the scene is left exactly as they are. Recorded per person, so a swipe or Undo puts it all back.
    if (w && b.feed && settings().castAuto !== false) {
        const pace = movePace(writer), said = w.cast ?? [];
        for (const p of getCast(writer).filter(p => p.inScene && p.state?.enabled !== false)) {
            const castNames = getCast(writer).map(x => x.name), ps = p.state, line = said.find(c => namedIn(c.name, p.name, castNames) || namedIn(p.name, c.name)), r = { m: {}, q: structuredClone(ps.moodQuiet ?? {}), fc: structuredClone(ps.factClock ?? {}), sf: structuredClone(ps.fromStory ?? []) };
            const psHot = heated(ps), named = new Set(), fx = {};
            if (ps.moodAuto !== false) Object.assign(r.m, fadeOf(ps));
            let feel = null, fact = null;
            for (const x of line?.items ?? []) {
                const fid = factId(x.name, psHot, true);
                if (fid && !fact) fact = { id: fid, off: x.delta !== null && x.delta < 0 };
                else if (!fid && x.delta !== null && !feel) { const id = feelingId(x.name); if (id) feel = { id, delta: x.delta }; }
            }
            if (feel && !ps.pins?.[feel.id]) {
                // 3.14: merged, so the value from before the time-skip fade stays the one a swipe puts back.
                mergeMoved(r, track(moodTarget(ps), [{ name: feel.id, delta: feel.delta <= -100 ? -100 : paceDelta(feel.delta, pace) }], id => id));
                named.add(feel.id);
                if ((ps.moods[feel.id] ?? 0) > 0) ps.fromStory = [...new Set([...(ps.fromStory ?? []), feel.id])]; else ps.fromStory = (ps.fromStory ?? []).filter(id => id !== feel.id);
            }
            if (fact?.off) { if ((ps.moods[fact.id] ?? 0) > 0 && !ps.pins?.[fact.id] && (ps.fromStory ?? []).includes(fact.id)) { r.m[fact.id] = [ps.moods[fact.id], 0]; ps.moods[fact.id] = 0; ps.fromStory = ps.fromStory.filter(id => id !== fact.id); } }
            else if (fact) { named.add(fact.id); for (const [id, [a, z]] of Object.entries(fromStory(ps, new Set([fact.id]), fx))) r.m[id] = [r.m[id]?.[0] ?? a, z]; }
            // Facts with a course (drunk, bleeding) wear off for them too, and feelings the story gave them fade.
            for (const [id, [a, z]] of Object.entries(runFacts(ps, hours, named, false, null, dialEffects(getStoryState(writer)).heal).m)) r.m[id] = [r.m[id]?.[0] ?? a, z];
            const values = Object.fromEntries((ps.fromStory ?? []).filter(id => BY_ID[id]?.kind !== 'state' && (ps.moods[id] ?? 0) > 0 && !ps.pins?.[id]).map(id => [id, ps.moods[id]]));
            const { faded, quiet } = fadeStep(values, named, ps.moodQuiet ?? {}, pace);
            ps.moodQuiet = quiet;
            for (const [id, v] of Object.entries(faded)) { r.m[id] = [r.m[id]?.[0] ?? values[id], v]; ps.moods[id] = v; if (!v) ps.fromStory = ps.fromStory.filter(x => x !== id); }
            const moved = Object.keys(r.m).filter(id => r.m[id][0] !== r.m[id][1]);
            if (!moved.length && JSON.stringify(r.q) === JSON.stringify(ps.moodQuiet) && JSON.stringify(r.fc) === JSON.stringify(ps.factClock ?? {})) continue;
            (rec.cs ??= {})[p.id] = r; ps.revision = (ps.revision || 0) + 1;
            if (feel && r.m[feel.id]) notes.push(`${shortName(p.name)}: ${labelOf(ps, feel.id).toLowerCase()}${ps.moods[feel.id] ? '' : ' off'}`);
            if (fact && r.m[fact.id]) notes.push(`${shortName(p.name)}: ${labelOf(ps, fact.id).toLowerCase()}${ps.moods[fact.id] ? '' : ' off'}`);
        }
    }
    // Skills grow with use: the character's from this reply (and what its hidden line says was used), yours
    // from the message it answers.
    rec.sk = growSkills(st, stripWeave(m.mes), usedBy(w?.used, writer.name));
    const you = asked ? getUserState() : null;
    // Yours (2.0.31) also from what the hidden line says you used, by your name: speech it read as a skill counts.
    if (you?.enabled) rec.su = growSkills(you, stripWeave(asked.mes), usedBy(w?.used, playerName(), true));
    for (const [who, r] of [[shortName(writer.name), rec.sk], [playerName(), rec.su]]) for (const [id, [a, z]] of Object.entries(r?.levels ?? {})) notes.push(`${who}'s ${SKILL_BY_ID[id].label.toLowerCase()} ${z > a ? 'up' : 'down'} to ${z}`);
    if (Object.keys(rec.m).length || Object.keys(rec.r).length || rec.mem) st.revision = (st.revision || 0) + 1;
    // 2.3.3: what weighs on them as things stand this reply, kept with the reply for stress (engine/stress.js).
    if (settings().stress !== false) { const ss = standingStrain(st, { text: `${stripWeave(m.mes)} ${asked?.mes ?? ''}`, group: lastDynamic.get(writer.avatar) ?? '', needs: liveFor(writer)?.needs ?? [] }); if (ss.v) { rec.ss = ss.v; rec.sw = ss.why.slice(0, 4); }
        // 4.11.1: story time this reply covers (a skip in words or the board clock), so stress can ease with time.
        if (skipH >= 3) rec.hr = Math.round(Math.min(skipH, 24 * 30));
        // 3.13.9: what in your message got to them (their fears) and seeing you hurt (you as their touchstone).
        const ps = pressureFrom(st, inStory(stripWeave(asked?.mes ?? '')), (w?.seems ?? []).map(feelingId).filter(Boolean), playerName()); if (ps.v) { rec.ps = ps.v; rec.pw = ps.why; } }
    return { rec, notes: [...new Set(notes)] };
}
// 3.14: an edited reply further back: its own moves come off by how much they moved, and the memory it saved goes.
// Fades, fact clocks and what the story put on stay as later replies left them.
function undoMiddle(writer, st, rec) {
    untrackBy(moodTarget(st), rec.m);
    const relation = userRelation(st); if (relation) untrackBy(relTarget(relation), rec.r, v => Math.max(-100, Math.min(100, v)));
    if (rec.mem) forget(writer, rec.mem);
    st.revision = (st.revision || 0) + 1;
}
function undoReply(meta, writer, st, rec) {
    const backM = untrack(moodTarget(st), rec.m);
    for (const id of Object.keys(rec.m ?? {})) if (st.moods[id] > 0) listAuto(st, id);
    if (rec.q) st.moodQuiet = structuredClone(rec.q);
    if (rec.fc) st.factClock = structuredClone(rec.fc);
    if (rec.uc || rec.usf) { const me = getUserState(); if (me) { if (rec.um) { untrack(moodTarget(me), rec.um); for (const id of Object.keys(rec.um)) if (me.moods[id] > 0) listAuto(me, id); } if (rec.uc) me.factClock = structuredClone(rec.uc); if (rec.usf) me.fromStory = structuredClone(rec.usf); me.revision = (me.revision || 0) + 1; } }
    if (rec.sf) st.fromStory = structuredClone(rec.sf);
    if (rec.cs) for (const p of getCast(writer)) {
        const r = rec.cs[p.id], ps = p.state; if (!r || !ps) continue;
        untrack(moodTarget(ps), r.m); ps.moodQuiet = structuredClone(r.q); ps.factClock = structuredClone(r.fc); ps.fromStory = structuredClone(r.sf); ps.revision = (ps.revision || 0) + 1;
    }
    for (const [id, was] of Object.entries(rec.ab ?? {})) { st.about ??= {}; if (was) st.about[id] = was; else delete st.about[id]; }
    for (const [id, at] of Object.entries(rec.cu ?? {})) (st.cut ??= {})[id] = at;
    for (const [id, at] of Object.entries(rec.inv ?? {})) { const item = (st.inventory ?? []).find(i => i.id === id); if (item && !item.where) { if (at) item.at = at; else delete item.at; } }
    const relation = userRelation(st), backR = relation ? untrack(relTarget(relation), rec.r) : [];
    const kept = { m: new Set(Object.keys(rec.m ?? {}).filter(id => !backM.includes(id))), r: new Set(Object.keys(rec.r ?? {}).filter(id => !backR.includes(id))) };
    if (rec.fed) (meta.boardFed ??= {})[`char:${writer.avatar}`] = structuredClone(rec.fed);
    if (rec.mem) forget(writer, rec.mem);
    ungrowSkills(st, rec.sk); if (rec.su) ungrowSkills(getUserState(), rec.su);
    st.revision = (st.revision || 0) + 1;
    return kept;
}
// "w|send time" names one swipe whatever its hidden line says now.
const swipeOf = key => String(key).startsWith('w|') ? key.split('|').slice(0, 2).join('|') : '';
// Brings the chat's own state into line with the chat. Runs after every change to the chat and right
// before every reply is written, so the reply always sees what's actually there.
export function reconcile(type = '') {
    const c = ctx(), ch = target();
    if (run.suspended || !ch || !c.chatId || !getState(ch)) return { changed: false, notes: [] };
    const meta = c.chatMetadata[KEY];
    const chat = effectiveChat(c.chat, type), notes = [];
    let changed = migrateChat(meta, chat);
    // 2.3.1: messages deleted from the end put back everything they changed (engine/rewind.js).
    const rewound = rewind(meta, c.chat, settings().rewindOn !== false);
    if (rewound) { changed = true; notes.push('Messages deleted: moods, meters and the scene are back to how they were after the last message still there.'); }
    const b = cleanBoardMeta(meta.board), found = latestBoard(chat);
    // Corrections from older versions are tied to the newest board now. A correction that a later board
    // has carried on, and whose own board is gone, can't come back, so it's dropped.
    const boardsHere = new Set(chat.slice(-40).map(m => readOf(m).boardKey).filter(Boolean));
    for (const [k, f] of Object.entries(b.fix)) {
        if (f.on === '?') { f.on = found?.key ?? NO_BOARD; f.pos = found?.index ?? chat.length; changed = true; }
        else if (!fixActive(f, found) && (f.on === NO_BOARD || !boardsHere.has(f.on))) { delete b.fix[k]; changed = true; }
    }
    // The newest board moves the cast in and out of the scene, and lets go of cut phrases it no longer says.
    if ((found?.key ?? '') !== b.syncedKey) {
        if (found) {
            const text = `${found.board.state ?? ''} ${found.board.physical ?? ''}`.toLowerCase();
            for (const kind of ['state', 'physical']) b.mute[kind] = b.mute[kind].filter(p => text.includes(p.toLowerCase()));
            const moved = [];
            if (settings().boardPresent && found.board.present !== undefined) for (const person of getCast(ch)) {
                const here = namedIn(found.board.present, person.name, getCast(ch).map(x => x.name));
                if (here !== person.inScene) { person.inScene = here; moved.push(`${person.name} ${here ? 'in' : 'out'}`); }
            }
            if (moved.length) notes.push(`Board: ${moved.join(', ')}.`);
        }
        b.syncedKey = found?.key ?? ''; changed = true;
    }
    meta.board = b;
    // Each character's replies: undo the ones that are gone from the end, then apply any new ones.
    meta.applied ??= {};
    const recent = [];
    for (let i = chat.length - 1; i >= 0 && recent.length < 4; i--) { const m = chat[i]; if (m && !m.is_user && !sysMsg(m)) recent.unshift([i, m]); }
    const moved = [];
    let undone = 0;
    // Only characters who have something to settle: a record, or a reply near the end.
    for (const writer of members().filter(w => meta.applied[`char:${w.avatar}`]?.length || recent.some(([, m]) => writes(w)(m)))) {
        // 5: a character on Moodweaver 5 is never read by the classic engine (app/v5/world.js folds the chat instead),
        // so the classic state stays exactly where it was for going back.
        if (isV5(writer)) continue;
        const st = getState(writer); if (!st) continue;
        const wkey = `char:${writer.avatar}`, mine = writes(writer), here = new Set();
        for (const m of chat) if (mine(m) && !leftOut(m)) for (const k of keysOf(m)) here.add(k);
        const held = new Map();
        // 3.14: a reply further back whose text was edited (same send time, new words) has its own changes taken out
        // and is read again below, so the edit counts.
        const stamps = new Map(), outs = new Set(); chat.forEach((m, i) => { if (mine(m) && !sysMsg(m) && readOf(m).wkey) stamps.set(swipeOf(readOf(m).wkey), i); else if (mine(m) && leftOut(m) && readOf(m).wkey) outs.add(swipeOf(readOf(m).wkey)); });
        const settled = settle(meta.applied[wkey], k => here.has(k), rec => { const kept = undoReply(meta, writer, st, rec); if (swipeOf(rec.k)) held.set(swipeOf(rec.k), kept); },
            k => stamps.has(swipeOf(k)) || outs.has(swipeOf(k)), rec => undoMiddle(writer, st, rec));
        const redo = (settled.redo ?? []).map(k => stamps.get(swipeOf(k))).filter(i => i !== undefined);
        if (settled.undone || settled.forgot) changed = true;
        undone += settled.undone;
        const list = settled.kept;
        if (!writingNow()) {
            const known = new Set(list.map(r => r.k));
            const newestKnown = Math.max(-1, ...recent.filter(([, m]) => mine(m) && keysOf(m).some(k => known.has(k))).map(([i]) => i));
            const todo0 = recent.filter(([i, m]) => mine(m) && i > newestKnown && !keysOf(m).some(k => known.has(k)));
            // A character with nothing recorded yet starts from their newest reply only.
            const todo = [...(list.length ? todo0 : todo0.slice(-1))];
            // 4.0: a reply put back into the story (Story log) is read again wherever it is.
            chat.forEach((m, i) => { if (m?.extra?.moodweaver_redo && mine(m) && !sysMsg(m)) { delete m.extra.moodweaver_redo; if (!redo.includes(i)) redo.push(i); } });
            for (const i of redo) if (!todo.some(([j]) => j === i) && !keysOf(chat[i]).some(k => known.has(k))) todo.push([i, chat[i]]);
            todo.sort((a, b) => a[0] - b[0]);
            const lastOwn = chat.findLastIndex(x => mine(x) && !sysMsg(x));
            for (const [i, m] of todo) {
                const prev = chat.slice(0, i).findLast(x => mine(x) && !sysMsg(x)) ?? null;
                const done = applyReply(meta, writer, st, m, b, held.get(swipeOf(readOf(m).wkey)), chat[i - 1]?.is_user ? chat[i - 1] : null, prev); if (!done) continue;
                list.push(done.rec); moved.push(...done.notes); changed = true;
                // 4.0: the values this reply left go on its swipe (Story log, swipe compare).
                if (i === lastOwn) { recordPoint(writer, m, chat); }
            }
        }
        // Oldest first, by where each reply sits in the chat, so an edited reply read again goes back in its place.
        if (redo.length) { const at = new Map(); chat.forEach((m, i) => { for (const k of keysOf(m)) at.set(k, i); }); list.sort((a, b) => (at.get(a.k) ?? -1) - (at.get(b.k) ?? -1)); }
        meta.applied[wkey] = list.slice(-40);
    }
    if (!writingNow() && checkpoint(meta, c.chat)) changed = true;
    if (undone && !rewound) notes.push(`Took back what ${undone === 1 ? 'the replaced reply' : `${undone} replaced replies`} changed.`);
    if (moved.length) notes.push(`${bondData(ch).on ? 'Weave' : 'Board'}: ${[...new Set(moved)].slice(0, 5).join(', ')}.`);
    if (run.migrationNote) { notes.unshift(run.migrationNote); run.migrationNote = ''; }
    return { changed, notes };
}
// ---- Moving a chat from 1.35 and earlier ----
// Older versions kept what replies did by message number. Once per chat this:
// - records the newest replies as already applied, so nothing is applied twice;
// - keeps the newest reply's exact changes where the old record still matches it, so swiping it undoes it;
// - removes board memories whose reply isn't in the chat any more (left behind by swipes and deletes);
// - drops the stored needs (they're read from the chat now) and the old meter steps (bondData moves those);
// - turns old board pins into one-time corrections on the newest board.

const zip = (before = {}, after = {}) => Object.fromEntries(Object.keys(after).map(id => [id, [before[id] ?? 0, after[id]]]));
function migrateChat(meta, chat) {
    if (meta.ledger === 2) return false;
    meta.applied ??= {};
    let cleaned = 0;
    const oldPins = Object.keys(meta.board?.pins ?? {}).filter(k => String(meta.board.pins[k] ?? '').trim()).length;
    for (const writer of members().filter(w => chat.some(writes(w)))) {
        const st = getState(writer); if (!st) continue;
        const wkey = `char:${writer.avatar}`, mine = writes(writer), bond = bondData(writer), led = meta.weave?.[wkey];
        const recs = [];
        chat.forEach((m, i) => { if (mine(m) && !sysMsg(m)) { const r = readOf(m), k = bond.on && r.wkey ? r.wkey : r.boardKey ? `b|${r.boardKey}` : ''; if (k) recs.push({ k, m: {}, r: {}, fed: null, mem: '', i }); } });
        const seeded = recs.slice(-6), newest = seeded.at(-1), w = newest ? weaveOf(chat[newest.i]) : null;
        if (newest && w && led?.moods?.index === newest.i && led.moods.sig === JSON.stringify(w.moods)) newest.m = zip(led.moods.before, led.moods.after);
        if (newest && w && led?.rel?.index === newest.i && led.rel.sig === JSON.stringify(w.toward)) newest.r = zip(led.rel.before, led.rel.after);
        if (led) { delete led.moods; delete led.rel; }
        // Board memories: keep the ones whose reply is still in the chat and link them to it.
        const pair = getPair(wkey, 'user');
        if (pair?.memories?.length) {
            const said = new Map();
            const norm = raw => isNone(raw) ? '' : String(raw).replace(/^[\[(\u201c"]+|[\])\u201d"]+$/g, '').trim().slice(0, 160).toLowerCase();
            chat.forEach((m, i) => {
                if (!mine(m)) return;
                for (const text of [norm(weaveOf(m)?.remember), norm(parseBoard(m.mes)?.remember)]) if (text) said.set(text, i);
            });
            pair.memories = pair.memories.filter(mem => {
                if (!untouchedMemory(mem)) { delete mem.boardIndex; return true; }
                const at = said.get(mem.text.toLowerCase());
                if (at === undefined) { cleaned++; return false; }
                const rec = seeded.find(r => r.i === at); if (rec && !rec.mem) rec.mem = mem.id;
                mem.src = rec?.k ?? ''; delete mem.boardIndex; return true;
            });
        }
        meta.applied[wkey] = seeded.map(({ i, ...rec }) => rec);
    }
    // Old pins become corrections waiting for the newest board (reconcile ties them to it).
    if (meta.board) meta.board = cleanBoardMeta(meta.board);
    meta.ledger = 2;
    const bits = [cleaned ? `${cleaned} memor${cleaned === 1 ? 'y' : 'ies'} from replies that are gone were removed` : '', oldPins ? `your ${oldPins} board edit${oldPins === 1 ? ' is' : 's are'} now a one-time correction for the next reply` : ''].filter(Boolean);
    run.migrationNote = `Updated this chat for 1.36: swipes and deletes now undo exactly${bits.length ? `; ${bits.join('; ')}` : ''}.`;
    return true;
}
export async function editBond(mutate, ch = target()) {
    const bond = bondData(ch); if (!ch) return;
    const list = bondList(ch);
    mutate(bond, list);
    // Until the first reply moves anything, a start you didn't pick follows who they are (a role added on Dynamics or
    // from the lorebook chips on Scene).
    if (!list.length && bond.start?.by !== 'you') autoStart(ch, bond, list); ctx().chatMetadata[KEY].bond[`char:${ch.avatar}`] = cleanBond(bond, settings().bondTrack);
    renderSoon(); await persist(); await syncPrompt();
}
// Memories the board or hidden line saved (and nobody has edited since) between this character and you.
export const boardMemoryCount = ch => (getPair(`char:${ch?.avatar}`, 'user')?.memories ?? []).filter(untouchedMemory).length;
// People the Present line can point at: tap to open their panel.
export function boardPeople(ch) {
    const list = [{ name: ch.name, attrs: 'data-who="char"' }, { name: playerName(), attrs: 'data-who="user"' },
        ...getCast(ch).map(p => ({ name: p.name, attrs: `data-who="cast" data-cast-id="${esc(p.id)}"`, away: !p.inScene }))];
    return list.map(p => ({ ...p, match: fragment => namedIn(fragment, p.name, list.map(x => x.name)) }));
}
export const queueBoard = () => { clearTimeout(run.boardTimer); run.boardTimer = setTimeout(() => void boardChanged(), 150); };

// Arcs (2.0, engine/arcs.js): the running arc's stage, read back from the hidden lines after it began, and an arc
// the newest reply says the story has begun, offered when none is running.
export function arcNow(ch, chat = liveChat()) {
    const story = getStoryState(ch); if (!story?.arc || !ch) return null;
    const mine = writes(ch), steps = [];
    (chat ?? []).forEach((m, pos) => { if (!mine(m) || sysMsg(m)) return; const w = weaveOf(m); if (w?.arc) steps.push({ pos, arc: w.arc }); });
    return arcState(story.arc, steps);
}
export function arcOffer(ch, chat = liveChat()) {
    const story = getStoryState(ch); if (!story || story.arc || settings().arcOffers === false) return null;
    const last = [...(chat ?? [])].reverse().find(writes(ch)), a = arcNamed(weaveOf(last)?.arc);
    return a && !(story.arcSkip ?? []).includes(a.id) ? a : null;
}
// A landed arc leaves its line behind (at most four kept) and steps aside; a fizzled one just steps aside and isn't
// offered again in this chat. Called before the note is built, so the next reply already knows.
// 3.14: the settling remembers which reply did it. If that reply is swiped, regenerated or deleted, the arc comes back
// and its mark or skip comes off, and the new reply's own line decides again.
export function settleArc(ch, chat = liveChat()) {
    const story = getStoryState(ch), done = story?.arcSettled;
    if (done && !(chat ?? []).some(m => !sysMsg(m) && msgKey(m) === done.k)) {
        story.arc = done.arc ?? null;
        if (done.mark) { const i = (story.arcMarks ?? []).lastIndexOf(done.mark); if (i >= 0) story.arcMarks = story.arcMarks.filter((_, j) => j !== i); }
        if (done.skip && !done.skipHad) story.arcSkip = (story.arcSkip ?? []).filter(id => id !== done.skip);
        delete story.arcSettled; persist(story);
    }
    const now = arcNow(ch, chat); if (!now || !(now.landed || now.fizzled)) return now;
    const by = [...(chat ?? [])].reverse().find(m => !sysMsg(m) && !m.is_user);
    story.arcSettled = { k: msgKey(by), arc: structuredClone(story.arc ?? null), mark: now.landed ? now.def.end : '', skip: now.landed ? '' : now.def.id, skipHad: (story.arcSkip ?? []).includes(now.def.id) };
    if (now.landed) story.arcMarks = [...(story.arcMarks ?? []), now.def.end].slice(-4);
    else story.arcSkip = [...new Set([...(story.arcSkip ?? []), now.def.id])];
    story.arc = null; persist(story);
    return null;
}
