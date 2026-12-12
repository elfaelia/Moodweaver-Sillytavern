// Building the hidden note sent with each reply, and holding it steady while a reply is written.
import { lift5, withLift, tagsAsFeelings } from './v5/meters5.js';
import { fillPoint } from './storylog.js';
import { historyLine as ownHistoryLine, reasonLine, isPinned, ledgerAdd, noteLedger, noteLines, resetLedger, seedGate, tension, things as trackedThings } from './model.js';
import { pickIntervention } from '../engine/interventions.js';
import { pacing } from '../engine/pacing.js';
import { skillLinkLines, skillMeetings } from '../engine/skill-links.js';
import { typePairLine } from '../engine/typepairs.js';
import { castForNote, isFull } from '../engine/cast.js';
import { meterTies } from '../engine/relationships.js';
import { getCast, getPair, getState, getStoryState, getUserState, identity, migratePairs, pairExtras, pairId, playerName, resolveRelationName, target } from './chat.js';
import { sceneText, wakes } from '../engine/v5/wake.js';
import { natureFor5, askAlready, refreshStart, autoWantsNow, settleArc, boardMeta, boardSend, bondAxes, bondData, chatSigns, knowledgeNow, bondList, bondOverlaps, liveChat, liveFor, userNeedsFor, opinionsNow, pronounsFor, reactions, crimesNow, genderOfName, secretsNow, stressNow, userStressNow, userRelation, weaveOf, writes } from './replies.js';
import { actBreak } from '../engine/act-break.js';
import { evidenceLines, evidenceNear, keepsTrophies } from '../engine/evidence.js';
import { BREAKS, copeLabels, easyFor, stressLines, youStressLines } from '../engine/stress.js';
import { opinionLines } from '../engine/opinions.js';
import { near as secretNear, secretLines } from '../engine/secrets.js';
import { crimeLines, crimeName, near as crimeNear } from '../engine/crimes.js';
import { settingsFor as settings } from './settings.js';
import { GUIDE_KEY, KEY, PROMPT_KEY, TAIL_KEY, clearNotes, ctx, run, tintLauncher } from './state.js';
import { moodTone } from '../engine/tone.js';
import { boardPromptLines, cleanBoardMeta, feelingId, latestBoard, skipIn } from '../engine/board.js';
import { SLOW_ONLY, noteBeen, bondBetween, bondStanding, cleanDesire, computeBond, dynamicRows, paceOf, rolesOf, underPlan } from '../engine/bond.js';
import { BY_ID, MOODS, analysed, sectionOf } from '../data/catalogue.js';
import { CYCLE_DEFAULT, ROTATE_KINDS, budgetPrompt, rotating, wildcardNow } from '../engine/prompt.js';
import { callName, keyName, shortName, sysMsg, turnOf } from '../engine/util.js';
import { drawnTo, hiddenToward, isRomance, orientLine } from '../engine/orientation.js';
import { knowledgeEntry } from '../engine/state.js';
import { fill as fillDynamic } from '../engine/dynamics.js';
import { DOM_TRAITS, DOM_TURNS, MEDICINE_PAIRS, MEDICINE_ROLES, POWER_PAIRS, POWER_ROLES, ROMANCE_PAIRS, SCENE, SUB_TRAITS, SUB_TURNS, UNDER_ROLES, periodLines } from '../engine/period.js';
import { effectiveChat } from '../engine/ledger.js';
import { clashAll, coreLinks, moodClash, moodLink, roleLink, tieLink } from '../engine/links.js';
import { natureLine, oppositesLine, oppositesOf } from '../engine/nature.js';
import { TURN_BY_ID, cleanAge, heightCm } from '../engine/turns.js';
import { cleanMore, computeMore, meterWeaveNames } from '../engine/meters.js';
import { MOOD_PACE, RESTRAINT_BREAK, SHORT_FUSE, SNAP_COOL, restraintLine, restraintOdds, snapLine, snapOdds, snapRoll, snapped, temperPace } from '../engine/moodpace.js';
import { droppedIds } from '../engine/overlap.js';
import { renderPreview, renderStatus } from '../panel/render.js';
import { TIC_RES, craftHits, findContrasts, findPatterns } from '../engine/patterns.js';
import { britishIn, folksyIn } from '../engine/locale.js';
import { cleanVoice, voiceText } from '../engine/voice.js';
import { familyMembers, petNames, sayings } from '../engine/turns.js';
import { AFFAIR_WORDS, affairLines, autoHold, autoStage, craveKind, hiddenKind, hiddenLines, isAffair, jobOf, knowsMarried, spouseNameIn, spouseOf, stakesLine, underOf, watchersOf } from '../engine/affair.js';
import { sharedSecret } from '../engine/secrets.js';
import { ROLE_BY_ID } from '../data/catalogue/roles.js';
import { knowsOf } from './model.js';
import { liveState } from './v5/view.js';
import { publicScene } from '../engine/scene-words.js';
import { storyLog } from './storylog.js';
import { offstage, offstageLine } from '../engine/offstage.js';
import { setPlaceContext } from '../engine/inventory.js';
import { lorePlaces, loreYear } from './lore.js';
// 4.9.1: the year the period rule names, the same way Music finds it (its own year, the board's date, a Setting entry).
function yearOfStory() {
    try {
        const own = Number(ctx().extensionSettings?.[KEY]?.music?.storyYear); if (own >= 1800 && own <= 2100) return own;
        const y = String(liveFor()?.date ?? '').match(/\b(1[89]\d\d|20\d\d)\b/); if (y) return Number(y[1]);
        return loreYear()?.year ?? '';
    } catch { return ''; }
}
import { compulsionLine, outsideLine, outsidePressure } from '../engine/pressure.js';
import { pronounize } from '../engine/pronouns.js';
import { COERCIVE, insightLines, insightMeetings, litSkills, skillLines, skillListLine, skillsOf, touchedMind, usedBy } from '../engine/skills.js';
import { abilityLines, checkLevels, checkLines, sideLit } from '../engine/checks.js';
import { dialEffects, speechStartLine, stepOf, stuckAt } from '../engine/dials.js';
import { hasWeave, stripWeave, weavePrompt } from '../engine/weave.js';
import { inStory, oocOf } from '../engine/ooc.js';
import { computeSides, sideWords, undertows, dialWord, DIALS } from '../engine/sides.js';
import { ALREADY_WORDS, START_BY_ID, historyLine } from '../engine/starts.js';
// 4.3.1: an outside pressure that would have come but the gate held it back goes in the ledger instead.
// 4.4.0: what the habit checks leave alone (motifs: things in play, planted details, their own pet names, sayings
// and sample lines), how sensitive they are, and which families are off (Settings > Tokens and the note).
function habitOpts(ch, state, history) {
    const words = t => String(t ?? '').toLowerCase().match(/[a-z']{4,}/g) ?? [];
    const ex = new Set();
    try { for (const t of trackedThings(ch, history)) for (const w of words(`${t.name} ${t.where}`)) ex.add(w); } catch { /* nothing tracked */ }
    for (const t of [...petNames(state), ...sayings(state), ...cleanVoice(state.voice, state.speechLines).map(voiceText)]) for (const w of words(t)) ex.add(w);
    try { for (const r of storyLog(ch, history).slice(-40)) for (const e of r.events) if (e.k === 'planted') for (const w of words(e.text.replace(/^planted:\s*/, ''))) ex.add(w); } catch { /* no log */ }
    const sens = ['gentle', 'normal', 'strict'].includes(settings().habitSensitivity) ? settings().habitSensitivity : 'normal';
    return { exempt: ex, sensitivity: sens, off: settings().habitOff && typeof settings().habitOff === 'object' ? settings().habitOff : {} };
}
export const habitBudget = () => ({ gentle: 3, normal: 4, strict: 6 })[settings().habitSensitivity] ?? 4;
// 4.4.0: the intervention record per reply position lives in the chat (chatMetadata.moodweaver.interv), so a swipe
// or a regenerate of the same reply picks the same way, and a deleted reply's record goes with it.
function interventionFor(ch, pos, cands, stillValid) {
    const meta = ctx().chatMetadata?.[KEY]; if (!meta) return pickIntervention(cands, null, pos, stillValid);
    const rec = meta.interv && typeof meta.interv === 'object' ? meta.interv : {}, key = `char:${ch.avatar}`, mine = rec[key] && typeof rec[key] === 'object' ? rec[key] : {};
    for (const k of Object.keys(mine)) if (Number(k) >= pos) delete mine[k];
    const before = Object.keys(mine).map(Number).filter(k => k < pos).sort((a, b) => b - a)[0];
    const out = pickIntervention(cands, before === undefined ? null : mine[before], pos, stillValid);
    mine[pos] = { kind: out.send?.kind ?? '', waiting: out.waiting };
    for (const k of Object.keys(mine).map(Number).sort((a, b) => a - b).slice(0, -12)) delete mine[k];
    rec[key] = mine; meta.interv = rec;
    for (const l of out.left) ledgerAdd('left', { kind: l.kind === 'wild' ? 'wildcard' : l.kind, text: l.text, why: l.why, token: '' });
    if (out.send && out.send.kind !== 'clock') ledgerAdd('sent', { kind: out.send.kind === 'wild' ? 'wildcard' : 'outside', text: `${out.send.text}${out.send.from === 'waited' ? ' (waited its turn)' : ''}` });
    return out;
}
const heldOutside = (what, gate) => { if (what) ledgerAdd('left', { kind: 'outside', text: what, why: gate.off ? 'things from outside are off for this character' : gate.hold ? 'Hold normal life is on' : 'held back after a run of danger', token: '' }); return ''; };
const START_LABEL = id => START_BY_ID[id]?.label ?? 'Where they stand';
// 4.2.0: words for objects that could matter (asked about on replies that name one).
const THING_RX = /\b(?:keys?|letters?|notes?|pass(?:es)?|passports?|guns?|pistols?|revolvers?|knife|knives|blades?|photos?|photographs?|pictures?|rings?|necklaces?|lockets?|watch|wallets?|purses?|money|cash|envelopes?|files?|folders?|papers?|documents?|diary|journal|tapes?|camera|phone|bottles?|pills?|vials?|syringes?|badges?|cards?|maps?|gifts?|boxes?|bags?)\b/i;
import { rejectedTakes, swipeLine } from '../engine/swipes.js';
import { readScene } from '../engine/scene.js';
import { affairClock, clocksNow, cyclesNow, movesNow, pointsNow, dropOrphanClocks, shapeClockFor, shelfNow, stringsNow, webClockFor } from './story-threads.js';
import { msgKey } from '../engine/rewind.js';
import { webNow } from './web.js';
import { awayLine, webLines } from '../engine/web.js';
import { stringLines } from '../engine/strings.js';
import { clockLines, clockTouched } from '../engine/clocks.js';
import { consequenceLine, cycleLine } from '../engine/cycle.js';
import { echoLine, echoOf, payoffLine, pointsLine } from '../engine/milestones.js';
import { SHAPE_BY_ID, VAMPIRE_NAMES, shapeLine } from '../data/catalogue/shapes.js';
import { ARCS, arcLines } from '../engine/arcs.js';
import { aftermathLines, contagionLine } from '../engine/echoes.js';
import { DANGER_SCENE } from '../engine/inventory.js';
import { isV5, v5Meta } from './v5/engine.js';
import { SENSUAL_SCENE } from '../engine/v5/bed.js';
import { memoriesOf, pickMemory, memoryUsed, memoryLine } from '../engine/memories.js';
import { comboLevel, feelingIdOf, kindThemes, meetMeta, meetPara5, periodThemes, pickMeetings, themeOf as themeOfMeet } from '../engine/v5/meet.js';
import { person5, view5 } from './v5/view.js';
import { AFTER5, soreHits, trackFor, worldFor } from './v5/world.js';
import { recordTray } from './v5/dicelog.js';
import { discoveries5, sendMode5 } from './v5/discover.js';
import { liveLinks } from './v5/weave.js';
import { keptList } from './v5/keep.js';
import { discoveryLine } from '../engine/v5/discover.js';
// A scene at its peak (sex or a fight in full swing): fallout waits for the next lull.
const CLIMAX = /\b(?:orgasm\w*|climax\w*|thrust\w*|gunfire|shoots|shooting|stabs|stabbing|grappl\w*|chok(?:es|ing))\b/i;
import { spareDraws, trayLine, falloutDue, falloutLine, ATTEMPT } from '../engine/v5/dice.js';
import { faceStrain } from '../engine/v5/faces.js';
import { sameName } from '../engine/report.js';
import { VIVID_KEYS } from '../engine/dials.js';
// 5: the Feelings dial (Story dials), per character: subtle, measured or vivid.
const vividOf = story => VIVID_KEYS[story?.enabled ? stepOf(story, 'vivid') : 1] ?? 'measured';
import { bodyMoment, bodyMomentLine, herNeedsLine } from '../engine/v5/body.js';
import { SKIP_LINE_MIN, skipLine } from '../engine/v5/skip.js';
// 5: the lead author changes with the scene, not on a reply count: a skip of SCENE_HOURS story hours or more starts a
// new scene, and a very long scene still moves on every SCENE_LONG replies. Swipe-safe (read from the chat each time).
const SCENE_HOURS = 3, SCENE_LONG = 14;
export function sceneLead(ch, history) {
    let scene = 0, since = 0, fresh = false;
    for (const [, e] of trackFor(ch, history) ?? []) { if ((e?.h ?? 0) >= SCENE_HOURS) { scene++; since = 0; fresh = true; } else { since++; fresh = false; if (since % SCENE_LONG === 0) { scene++; fresh = true; } } }
    return { seed: scene, fresh };
}
import { sidesOf, sideNow, twoSidesLine } from '../engine/v5/twosides.js';
// 5.1.55: words that wake a deceive roll from a standing mood on 5 (lying, hiding, secrets, trust).
// 5.1.57: the moment is about getting someone to agree to something (her message or his last reply).
// 5.1.58 (her ask: Claude's reading leads, not word lists): what Claude's own report said about the last moment (what
// happened, what it meant, the feelings that landed and why), in plain words. Subtle writing rarely names a thing; the
// report does ("she pushed him away", "jealous at the orderly").
const reportText = moment => [moment?.text, ...(moment?.meant ?? []), ...[...(moment?.feelings ?? []), ...(moment?.her ?? [])].map(f => `${f.feeling ?? ''} ${f.about ?? ''} ${f.cause ?? ''}`)]
    .map(x => typeof x === 'string' ? x : x && typeof x === 'object' ? Object.values(x).join(' ') : '').filter(Boolean).join('. ');
const lastReplyText = (ch, history) => stripWeave([...(history ?? [])].reverse().find(m => m && !sysMsg(m) && writes(ch)(m))?.mes ?? '');
const PERSUADE_WAKE = /\b(persuad\w*|convinc\w*|talk(?:s|ed|ing)? (?:her|him|me|you) into|chang\w* (?:her|his|my|your) mind|coax\w*|wheedl\w*|cajol\w*|plead\w*|beg(?:s|ged|ging)?|bargain\w*|make a deal|win (?:her|him|me|you) over|won'?t you|say yes|agree(?:s|d)? to|go along with|give(?:s)? in|reluctan\w*|refus\w*|insist\w*|don'?t want to|i won'?t|sweet-?talk\w*)\b/i;
const LIE_WAKE = /\b(lie|lies|lying|lied|liar|pretend\w*|secret\w*|hid(?:e|es|ing|den)|truth\w*|honest\w*|believ\w*|trust\w*|cover(?:ing)? (?:for|up)|alibi|fool(?:ed|ing)?|deceiv\w*|suspic\w*)\b/i;
import { feelLine, liveLine, wantsLine, soreLine, herAimsLine, imprintLine, faceLine, powerLines, profileLine, storyLine, stressLines5, cravingLine5, mannerLine, weaveLine, keptLine } from '../engine/v5/lines.js';
// 3.4.0: words that mean a crime, a hold over someone or a planted detail could come up this reply.
const CRIME_RX = /\b(?:kill\w*|murder\w*|dead|corpse|body|steal\w*|stole|rob\w*|theft|thief|drugs?|dealer|dealing|bribe\w*|blackmail\w*|kidnap\w*|hostage|poison\w*|arson|smuggl\w*|break(?:s|ing)? in|broke in|police|cops?|detective|evidence|alibi|crime|illegal|fraud|forg\w*|launder\w*|bury|buried|hide the|cover(?:ed)? up|witness\w*|confess\w*)\b/i;
const STRING_RX = /\b(?:secret\w*|owe[sd]?|debt|blackmail\w*|leverage|favou?r|rescue\w*|saved|caught|weakness|knows? about|found out|promise\w*|threat\w*|tell anyone|hold over|photos?|pictures?|letter|confess\w*)\b/i;

// The note is built in full right before every reply (forGeneration). Taps in the panel only ask for a preview
// rebuild, and a burst of taps is folded into one, a moment after the last, so the panel stays quick.
let previewTimer = null;
export const CONTINUE_LINE = 'This is a Continue: carry the last reply on from its last word with new story (what happens and what people say and do next), without repeating any of it. The hidden line goes after the new part, as usual.';
export function syncPrompt(forGeneration = false, chat = null, type = '') {
    clearTimeout(previewTimer); previewTimer = null;
    // 5.1.30: a continue's history has the started reply in it; its dice are seeded from where that reply began.
    if (forGeneration) { run.diceBack = type === 'continue' ? 1 : 0; return buildNote(true, chat, type); }
    run.diceBack = 0;
    previewTimer = setTimeout(() => { previewTimer = null; void buildNote(false); }, NOTE_SETTLE_MS);
    return Promise.resolve();
}
const NOTE_SETTLE_MS = 1200;
// 3.5.1: a preview build gives the phone back between its big steps, so a tap that lands mid-build is answered at
// once (and makes this build stop, since a newer one is coming) instead of waiting for the whole build.
const breathe = () => new Promise(r => (globalThis.scheduler?.yield ? globalThis.scheduler.yield().then(r) : setTimeout(r, 0)));
// Straight away, for a chat being opened or a reply that just arrived (not a tap in the panel).
export function syncPromptNow() { clearTimeout(previewTimer); previewTimer = null; return buildNote(false); }
// What SillyTavern already sends about them (2.0): the card (description, personality, scenario) and your persona.
// Who-they-are facts these already state aren't repeated in the note.
const cardText = ch => String([ch?.description, ch?.personality, ch?.scenario, ch?.data?.description, ch?.data?.personality, ch?.data?.scenario].filter(Boolean).join('\n')).replace(/\{\{char\}\}/gi, ch?.name ?? '').slice(0, 20000);
const personaText = () => { const pu = ctx().powerUserSettings ?? globalThis.power_user ?? {}; return String(pu.persona_description ?? '').slice(0, 8000); };
async function buildNote(forGeneration = false, chat = null, type = '') {
    // The note for a reply in progress stays as it was built; redraw it once that reply is done.
    if (!forGeneration && writingNow()) { run.resyncAfter = true; return; }
    const version = ++run.promptVersion;
    const c = ctx(), ch = target(forGeneration), id = identity(ch), story = getStoryState(ch);
    // 5: on Moodweaver 5 the people are read through the version 5 world (feelings and the story's facts from the reports),
    // and none of the classic engine's reading or scheduling below runs for them.
    const V5 = isV5(ch), h5 = effectiveChat(c.chat ?? [], type);
    const state = V5 && getState(ch) ? view5(getState(ch), 'char', ch, h5) : getState(ch), mine = V5 && getUserState() ? view5(getUserState(), 'user', ch, h5) : getUserState();
    if (run.suspended || !state) {
        clearNotes(c);
        run.promptInfo = { prompt: '', tokens: 0, omitted: 0 }; renderPreview(); return;
    }
    if (!forGeneration) tintLauncher(moodTone(state.moods).lead);
    try {
        migratePairs(ch);
        // 4.0.8: before the first reply, where they stand follows the intro and her setup message.
        refreshStart(ch);
        const name = String(ch.name).slice(0, 100), player = playerName().slice(0, 100);
        // Always the real chat (the generation copy has boards stripped and skips hidden messages), minus a
        // swipe in progress: the reply being replaced must not shape the one replacing it.
        const history = effectiveChat(c.chat ?? [], type);
        // 4.10.2: "every other reply", "one in four" and the like count replies, not chat messages (engine/util.js turnOf).
        const turn = turnOf(history);
        const n = V5 ? callName(name, state) : shortName(name), u = V5 ? callName(player, mine) : shortName(player), bond = bondData(ch), bm = cleanBoardMeta(boardMeta());
        const memories = settings().boardMemories;
        const liveNow = liveFor(ch, history);
        // Feelings ended by hand in the last few replies, so the board and the scene drop them too.
        const ended = Object.entries(state.cut ?? {}).filter(([id, at]) => !(state.moods?.[id] > 0) && history.length - at < 12 && BY_ID[id]).map(([id]) => BY_ID[id].label.split('/')[0].trim().toLowerCase());
        const split = settings().splitNote !== false;
        // 4.11.0: the New note test (per character, off by default). Off, everything below is exactly as in 4.10.2.
        const NEW = settings().newNote === true || V5;
        const board = boardPromptLines({ send: boardSend(), live: liveNow, char: name, user: player, n, u, stripped: settings().boardStrip, remember: memories && !bond.on, ended, split });
        const react = reactions(ch, history, liveNow), live = (state.wants ?? []).filter(w => !w.done && w.value > 0 && w.text && !react.done.has(w.id));
        // The current dynamic, worked out once. The story is asked to rename it when it shifts, and
        // both-ways or story lines it already says are left out of this note.
        const bondList0 = bond.on && !V5 ? bondList(ch, history) : [], bd = bond.on && bond.extra && !V5 ? computeBond(bond, history.length, n, u, bondAxes(ch), bondList0) : null;
        // 5.1.36: on 5 the bars follow his feelings toward her, so closeness, who leads and romance read them too (bd5).
        let bd5 = bd; if (V5 && bond.on) { try { bd5 = computeBond(withLift(ch, bond, history), history.length, n, u, bondAxes(ch), bondList(ch, history), true); } catch { bd5 = null; } }
        lastDynamic.set(ch.avatar, bd?.dynamic.group ?? '');
        if (bd) fillPoint(ch, history, bd);
        // 2.5.1: counts toward later chapters (AFTERMATH) opening up; once per reply, so a rebuild doesn't count twice.
        if (bd) noteBeen(bond, [bd.dynamic?.name, bd.under?.name], history.length);
        // 3.1: which shape held from here on (for the shape's own clock), and that clock, the first time.
        if (bd?.dynamic?.shape && bd.dynamic.key !== 'Strangers') {
            const at = Object.keys(bond.shapeAt ?? {}).map(Number).sort((a, b) => a - b).at(-1);
            if ((bond.shapeAt ?? {})[at] !== bd.dynamic.shape) bond.shapeAt = { ...(bond.shapeAt ?? {}), [history.length]: bd.dynamic.shape };
            const mk = msgKey([...history].reverse().find(m => !sysMsg(m)));
            dropOrphanClocks(bond, history);
            shapeClockFor(bond, bd.dynamic.shape, history.length, mk);
            // 3.2: a web shape's own clock (an affair's Found out, a triangle's Forced to choose), for the people in it.
            for (const sh of webNow(ch, history)?.shapes ?? []) webClockFor(bond, sh, history.length, mk);
        }
        // 5.1.38: on 5 there is no classic dynamic, so the cast web's own clocks (a triangle's Forced to choose, rivals)
        // were never made. An affair keeps its own clock (affairClock), so the web's Found out isn't added beside it.
        if (V5 && bond.on && settings().clocks !== false) {
            const mk = msgKey([...history].reverse().find(m => !sysMsg(m)));
            dropOrphanClocks(bond, history);
            for (const sh of webNow(ch, history)?.shapes ?? []) if (!(sh.kind === 'affair' && settings().affairs !== false)) webClockFor(bond, sh, history.length, mk);
        }
        if (!forGeneration) { await breathe(); if (version !== run.promptVersion) return; }
        const threads = bond.on || V5 ? storyThreads(ch, history, n, u, state, mine, turn, V5) : { between: [], lines: [], rules: [], clocks: [] };
        // Wants from the meters (1.79), sent like hand-written ones while they last.
        const autoW = NEW ? { live: [] } : autoWantsNow(ch, history, bd); live.push(...autoW.live);
        // Picks are listed in the hidden line only up to 25 (about 3 tokens each). Past that the line names it in a
        // few words and the closest of your picks is used, so a big pick list costs nothing extra.
        const allowed = bd && bond.blocked?.length ? dynamicRows().map(r => r[0]).filter(x => x !== 'Strangers' && !bond.blocked.includes(x) && !SLOW_ONLY.has(x)) : [];
        // 4.1.1: Strangers is the fallback when nothing fits, not a reading: the story isn't told they're strangers.
        // On the first reply or two of a new chat the story is asked where they already stand (app/replies.js).
        // 5: asked on the first three replies at most (the classic engine's list, which kept it open, isn't kept).
        const firstRead = V5 ? turn <= 3 && askAlready(ch, { ...bond, on: true }, []) : askAlready(ch, bond, bondList0), fallback = bd?.dynamic?.key === 'Strangers' && !(bond.start?.id === 'strangers' && bond.start?.by === 'you');
        // 4.4.0: the dynamic's name is for the player's page; Claude isn't asked to name one unless names are set to all.
        const storyNames = bd && bond.mode === 'story' && !bond.fixed && settings().dynamicNames === 'all' ? { now: fallback || firstRead ? '' : bd.dynamic.name.toLowerCase(), pool: allowed.length && allowed.length <= 25 ? allowed.map(name => fillDynamic(name, n, u)) : (bd.fits ?? []).filter(x => x.key !== bd.dynamic.key).map(x => x.name), fits: !(allowed.length && allowed.length <= 25) } : null;
        const covered = new Set(bd?.dynamic.covers ?? []);
        // One idea, one line. Whatever's doubled up is sent once, from the most specific place.
        // 5.1.35: on Moodweaver 5 nothing is dropped as a "duplicate" of a classic dynamic or meter, since neither is sent.
        // 5.1.40: on 5, a Bonds tag that is a feeling already held (Trusts, Hates...) is said once, as the feeling, and a tag a
        // picked Bonds role already stands for (Boss of, Married) is said once, as the role.
        const roleTied = new Set(V5 ? (bond?.roles ?? []).flatMap(x => ROLE_BY_ID[x.id]?.[5] ?? []) : []);
        const dropped = V5 ? { shared: roleTied, story: new Set(), rel: new Set([...roleTied, ...tagsAsFeelings(ch, 'char', userRelation(state)?.moods ?? {}, history)]) } : droppedIds(bondOverlaps(ch, history, bond, bondList0, bd));
        const pairDrop = new Set([...covered, ...dropped.shared]), storyDrop = new Set([...covered, ...dropped.story]);
        const zero = (moods, ids) => Object.fromEntries(Object.entries(moods ?? {}).map(([id, v]) => [id, ids.has(id) ? 0 : v]));
        const youRel = dropped.rel.size ? userRelation(state) : null;
        const stateRel = youRel ? { ...state, relationships: state.relationships.map(r => r === youRel ? { ...r, moods: zero(r.moods, dropped.rel) } : r) } : state;
        const stateNote = autoW.live.length ? { ...stateRel, wants: [...(stateRel.wants ?? []), ...autoW.live] } : stateRel;
        const knows = knowledgeNow(ch, history), notice = Object.entries(mine?.enabled ? mine.prefs ?? {} : {}).some(([id, v]) => v && knowledgeEntry(knows[`turn:${id}`]).mode !== 'known');
        // Secrets (1.79): the hidden line names one only when it moves, so it's listed by short title.
        if (!forGeneration) { await breathe(); if (version !== run.promptVersion) return; }
        // 3.13.13: lorebook places lend their keys and the Info board's Location counts, for things, evidence and off-stage.
        setPlaceContext(lorePlaces(), latestBoard(history)?.board?.location ?? '');
        const crimeNow = crimesNow(ch, history);
        const sec = secretsNow(ch, history);
        const affairLines5 = affairNow(ch, history, state, mine, bond, n, u, turn, story, sec, react);
        // Arcs (engine/arcs.js): while one runs the hidden line says when a stage is reached; otherwise, unless turned
        // off, it can name one the story has clearly begun, offered on Scene as a chip.
        const arc = story?.enabled !== false ? settleArc(ch, history) : null, arcOn = arc && !arc.landed && !arc.fizzled;
        // 4.11.0 New note: the list of arcs the story could begin isn't sent (asking Claude to watch for an arc invites one).
        const arcAsk = arcOn ? { running: true } : !NEW && settings().arcOffers !== false && !story?.arc ? { names: ARCS.filter(a => !(story.arcSkip ?? []).includes(a.id)).map(a => a.label.toLowerCase()) } : null;
        // 3.4.0: which situational hidden-line fields this scene can fill (engine/weave.js, now). Generous on purpose:
        // a field missing for a reply costs nothing, while one asked for every reply costs tokens every reply.
        const sceneNow = skillScene(ch, history).scene;
        const saidNow = stripWeave([...(history ?? [])].reverse().find(m => m?.is_user && !m.is_system)?.mes ?? '');
        // 4.10.2: what the scene touches is read from the story only; OOC notes and hypotheticals don't count. Pacing
        // still reads the raw message, because "(OOC: skip to morning)" is an ask it should hear.
        const saidStory = inStory(saidNow);
        // 3.4.1: crimes are asked for when the player's message or the newest reply raises one (not older replies, so a
        // callback doesn't keep the field coming back).
        const sceneNew = (history ?? []).filter(m => m && !m.is_system).slice(-2).map(m => inStory(stripWeave(m.mes))).join('\n');
        // 3.6.7: the ask names a stored crime only when the player's message touches it. Listing them all (Kidnapped
        // Chloe Price...) every time a fight or a knife came up kept her in mind through a dance and a blanket scene.
        // 3.6.8: the secrets ask names only the secrets the player's message touches, for the same reason as crimes;
        // with none touched it still asks, by a few of the secret's own words.
        const secNear = l => l.filter(x => secretNear(x, saidStory)), secTitles = sec ? !(sec.mine.length || sec.yours.length) ? 'Name it by a few of its own words.'
            : ([[n, secNear(sec.mine)], [u, secNear(sec.yours)]].some(([, l]) => l.length) ? `Secrets: ${[[n, secNear(sec.mine)], [u, secNear(sec.yours)]].filter(([, l]) => l.length).map(([who, l]) => `${who}'s: ${l.map(x => x.title).join('; ')}`).join('. ')}.` : 'Name it by a few of its own words.') : null;
        const crimeListed = (crimeNow?.crimes ?? []).filter(c => c.state !== 'caught' && crimeNear(c, saidStory));
        const askNow = settings().weaveOnDemand === false ? null : {
            crimes: DANGER_SCENE.test(sceneNow) || CRIME_RX.test(sceneNew) || (crimeNow?.evidence ?? []).some(e => evidenceNear(e, sceneNew)),
            strings: STRING_RX.test(sceneNow) || DANGER_SCENE.test(sceneNow) || turn % 4 === 0,
            // 3.6.8: running clocks are named in the ask only when the player's message touches one (or it's full);
            // otherwise the ask comes one reply in four without names, like crimes.
            clocks: (threads.clocks?.length ?? 0) > 0 || turn % 4 === 0,
            // 3.6.6: asked one reply in three or when the scene turns dangerous. SHELF_RX words (later, camera, photo) came up
            // nearly every reply for a photographer, and the ask itself pulled old promises (the cake for Chloe) back in.
            shelf: turn % 3 === 0 || DANGER_SCENE.test(sceneNow),
            // 4.2.0: things are asked for when the newest messages name an object or one already tracked, else one reply in three.
            things: THING_RX.test(sceneNew) || trackedThings(ch, history).some(t => sceneNew.toLowerCase().includes(t.name.split(' ').at(-1))) || turn % 3 === 0,
            skills: true, arcOffer: turn % 3 === 0 };
        const stressCur = stressNow(ch, history);
        // 4.3.0: what the six kinds of tension allow: nothing new from outside after a run of danger or while Hold
        // normal life is on, and a quiet stretch only when every kind stayed low.
        const gate0 = seedGate(ch, history), gate = settings().seeds === false ? { ...gate0, open: false, off: true } : gate0; resetLedger(history.length);
        const settleNow = state.moodAuto !== false ? lingering(ch, history, state) : null;
        // 5.1.35: the hidden line asks for lines crossed only while a secret relationship is on.
        let linesAsk = false; try { linesAsk = V5 && settings().affairs !== false && !!affairRead(ch, history, sec); } catch { linesAsk = false; }
        // 5.1.35: the bed: field only while the scene is intimate or sensual (a massage counts).
        const lastTwo = history.filter(m => m && !sysMsg(m)).slice(-2).map(m => stripWeave(m.mes ?? '')).join('\n');
        const bedAsk = V5 && (SENSUAL_SCENE.test(lastTwo) || /\b(naked|nude|undress\w*|sex\w*|kiss(?:ed|es|ing)?|moan\w*|aroused|climax\w*)\b/i.test(lastTwo));
        const weave = bond.on || V5 ? weavePrompt({ bed: bedAsk, lines: linesAsk, v5: V5, readLvl: readLevel(state), tray: V5 && settings().diceOn !== false, did: NEW, people: settings().deepPeople !== false, now: askNow, sides: bond.sides?.user ?? 'auto', arc: arcAsk, notice, n, u, bond: true, extra: bond.extra, pace: bond.pace, dynamic: storyNames, moods: bm.feed, feelings: state.moodAuto !== false, moodPace: movePace(ch), moodNames: state.moodScope === 'list' ? listedFeelings(state) : null, remember: memories || settings().turningPoints !== false, already: firstRead ? ALREADY_WORDS : null, things: settings().things !== false && settings().deepPeople !== false, wants: live.some(w => ['want', 'goal'].includes(w.kind)),
            fears: live.some(w => w.kind === 'fear'), buttons: live.some(w => w.kind === 'button'), suggest: settings().wantSuggest && settings().wantsTab !== false && live.filter(w => w.kind === 'want').length < 3, you: settings().youTrack, stress: settings().stress !== false && { conds: (stressCur?.conditions ?? []).map(x => x.id), copes: copeLabels(state), easy: easyFor(settledOf(state)).what, slip: settings().copeSlip !== false, escalate: settings().copeEscalate !== false }, secrets: secTitles, crimes: crimeNow ? (crimeListed.length ? `Listed: ${crimeListed.slice(-6).map(c => `${crimeName(c).toLowerCase()}, ${c.what}`).join('; ')}.` : true) : null, desire: bond.desire?.on === true ? cleanDesire(bond.desire).scales : false, meters: meterWeaveNames(cleanMore(bond.more).on), skills: skillPeople(ch, state, mine).some(p => skillsOf(p.st).length), settle: settleNow, split,
            web: settings().web !== false && (split ? getCast(ch).some(p => p.name) : getCast(ch).some(p => p.inScene)), castOn: settings().castAuto !== false && bm.feed && getCast(ch).some(p => p.name && p.state?.enabled !== false), strings: settings().strings !== false, clocks: settings().clocks !== false ? threads.clocks : null, shelf: settings().shelf !== false, cast: settings().castAuto !== false && bm.feed ? getCast(ch).filter(p => p.inScene && p.state?.enabled !== false).map(p => shortName(p.name)).filter(Boolean) : [] }) : [];
        // 2.0.48: the hidden line's instructions, kept for the short "Add the hidden line" request (app/fill-in.js).
        if (!forGeneration) run.weaveAsk = { avatar: ch.avatar, lines: [...weave, ...(weave.live ?? [])], n, u, feelings: Object.entries(state.moods ?? {}).filter(([id, v]) => v >= 21 && BY_ID[id]?.kind === 'mood').sort((a, b) => b[1] - a[1]).slice(0, 14).map(([id, v]) => `${BY_ID[id].label.split('/')[0].trim().toLowerCase()} ${v}`) };
        // Every skill goes as a short names-and-levels line; the full description only when the scene calls for it.
        // 3.6.8: skills and insight light from what the player just wrote and who is here (plus what the hidden line says
        // was used), not from the character's own replies, which kept one skill lit because he'd just used it.
        const touchNow = [saidStory, ...getCast(ch).filter(p => p.inScene && p.name).map(p => p.name)].join('\n');
        const skillScene0 = skillScene(ch, history), skillCtx = skillContext(ch, history, [state, mine, story, ...getCast(ch).filter(p => p.inScene).map(p => p.state)], bd5);
        // 5.1.51: someone's own Mind settings never light their own skills from context (a psychiatrist's own narcissism
        // kept psychology and psychiatry "called on" in every reply); someone else's still do.
        if (V5) { try { if (twoSidesNow(ch, history)?.now?.side === 'power') skillCtx.add('defied'); } catch { /* two sides is optional */ } }
        const ctxStates = [state, mine, story, ...getCast(ch).filter(p => p.inScene).map(p => p.state)], ctxFor = st => skillCtx.has('mind') && !skillContext(ch, history, ctxStates.filter(x => x !== st), bd5).has('mind') ? new Set([...skillCtx].filter(t => t !== 'mind')) : skillCtx;
        // 5.1.58 (her pick: Claude's reading leads): on 5 the skills in play for him and anyone else Claude writes come from
        // Claude's own report of the last reply (used:), plus a darker one after true defiance; no word list calls them,
        // and none is only "to hand" (their whole lists are in the guide, with the spare dice for any new attempt).
        // Hers still come from her message: what she writes she tries.
        const youName = shortName(playerName()), litFor = p => { const all = litSkills(p.st, V5 && p.name !== youName ? '' : touchNow, usedBy(skillScene0.usedList, p.name), 5, ctxFor(p.st));
            return !V5 ? all : all.filter(x => p.name === youName ? x.why === 'scene' || x.why === 'used' : x.why === 'used' || (x.why === 'context' && COERCIVE.has(x.id))); };
        const skillFolk = skillPeople(ch, state, mine).map(p => ({ name: p.name, all: skillsOf(p.st), lit: litFor(p), mind: mindOf(p.st), moods: p.st.moods ?? {}, core: p.st.core ?? [], masked: Boolean(p.st.mask?.ids?.length), prefs: p.st.prefs ?? {} }));
        // Dice for the skills in play (Settings \u203a What is sent \u203a Dice checks): rolled once per reply, swipes keep them.
        sideLit(skillFolk);
        // 3.5.5/3.5.6: the story's dials set how hard checks are and whose side the odds are on (engine/dials.js).
        const rep5 = V5 ? reportText(worldFor(ch, history)?.moments?.at(-1)) : '';
        const fx = dialEffects(story, { v5: V5 }), herRolls = !V5 || settings().rollHer !== false, hard = { ...fx, player: shortName(playerName()), char: n, v5: V5, noDo: herRolls ? '' : shortName(playerName()), moodWake: !V5 || LIE_WAKE.test(`${touchNow}\n${rep5}`), persuadeWake: !V5 || PERSUADE_WAKE.test(`${touchNow}\n${lastReplyText(ch, history)}\n${rep5}`) };
        // 5: a check goes out only for a skill the player's message or the story plainly calls on (or the hidden line
        // says was used), never for one lit only by who someone is; the rest stay unrolled until it comes up.
        const diceFolk = V5 ? skillFolk.map(p => ({ ...p, lit: (p.lit ?? []).filter(x => x.why === 'scene' || x.why === 'used') })) : skillFolk;
        const diceAt = Math.max(0, history.length - (forGeneration ? run.diceBack ?? 0 : 0));
        const dice = settings().diceOn !== false ? checkLines(checkLevels(diceFolk), (diceAt * 7919 + (run.diceSalt ?? 0)) | 0, hard) : { by: {}, rolls: [] };
        // 5.1.57: the Odds dial (Theirs / Stacked: "he's a step ahead, the threat shows in what he's arranged") goes only when
        // the two of them are actually set against each other this reply: a contest between them, or she defied him.
        const atOdds = !V5 || skillCtx.has('defied') || dice.rolls.some(r => r.kind === 'contest' && [r.a, r.d].includes(n) && [r.a, r.d].includes(shortName(playerName())));
        // 3.5.2: physical and mental checks for what nobody has a skill for, from traits and state (Settings \u203a What is sent).
        if (settings().diceOn !== false && settings().abilityChecks !== false) {
            const chatNow = (history ?? []).filter(m => m && !m.is_system), mineSaid = stripWeave([...chatNow].reverse().find(m => m.is_user)?.mes ?? ''), replyNow = stripWeave([...chatNow].reverse().find(m => !m.is_user)?.mes ?? '');
            const sts = skillPeople(ch, state, mine), you = shortName(playerName());
            const ab = abilityLines(skillFolk.map((f, i) => ({ ...f, likes: `${sts[i]?.st?.interests ?? ''} ${sts[i]?.st?.hobbies ?? ''}`,
                scene: f.name === you ? mineSaid : f.name === n ? replyNow : replyNow.split(/(?<=[.!?\n])\s+/).filter(x => x.includes(f.name)).join(' ') })).filter(f => herRolls || f.name !== you), (diceAt * 7919 + (run.diceSalt ?? 0) + 3301) | 0, hard);
            for (const [who, lines] of Object.entries(ab.by)) (dice.by[who] ??= []).push(...lines); dice.rolls.push(...ab.rolls); }
        run.rolls = { avatar: ch.avatar, list: dice.rolls };
        // Each person's skills, insight and dice results, by name, for their own paragraph.
        // 5.1.44: on 5 the reading of a Mind and the skill meetings go to the combo picker (combosFor5); only the contests stay.
        const insight = V5 ? {} : insightLines(skillFolk, touchNow, history.length), skillLinks = V5 || settings().skillCombos !== false ? skillLinkLines(skillFolk, history.length, Number(settings().skillCap) || 1, dice.rolls ?? [], { v5: V5, player: shortName(playerName()), contestsOnly: V5 }) : {};
        // 5: at most one line of reading someone (insight or a skill combo) a reply, and none when a check already says it.
        const oneRead = parts => { if (!V5) return parts; let left = Object.values(dice.by).some(l => l.length) ? 0 : 1; return parts.map(part => Object.fromEntries(Object.entries(part).map(([who, l]) => { const keep = l.slice(0, left); left -= keep.length; return [who, keep]; }))); };
        const [insight1, links1] = oneRead([insight, skillLinks]);
        const skills = {}; for (const part of [skillLines(skillFolk, u, history.length, n, settings().skillCombos !== false && !V5), insight1, links1, ...(NEW ? [] : [dice.by])]) for (const [who, lines] of Object.entries(part)) (skills[who] ??= []).push(...(V5 && name !== n ? lines.map(l => String(l).split(name).join(n)) : lines));
        // 4.11.0 New note: dice outcomes are what actually happens this reply, so they go in the foreground.
        const fore = NEW ? Object.entries(dice.by).flatMap(([who, lines]) => lines.map(l => `${who}: ${l}`)) : [];
        // 5: the dice tray. Spare dice for anything uncertain the checks don't cover, kept on the reply when it's done
        // (app/v5/dicelog.js) so the hidden line's use of them can be checked and logged.
        // 5.1.58: every reply, so any attempt Claude writes has a real die waiting (it was only when attempt words showed).
        if (V5 && settings().diceOn !== false) {
            const salt = (diceAt * 7919 + (run.diceSalt ?? 0) + 5501) | 0, draws = spareDraws(salt), dcNow = fx.dc ?? 12;
            fore.push(trayLine(draws, { dc: dcNow, her: u, herRolls, herShift: fx.tiltDc ?? 0 }));
            if (forGeneration) run.trayGen = { s: `${run.diceSalt ?? 0}|${diceAt}`, draws, dc: dcNow, rolls: (dice.rolls ?? []).map(r => ({ kind: r.kind, a: r.a, skill: r.skill, level: r.level, roll: r.roll, total: r.total, tier: r.tier ?? '', win: r.win ?? null })) };
        }
        const skillsSet = skillFolk.some(p => p.all?.length);
        const skillExtra = Object.fromEntries(Object.entries(skillLines(skillFolk, u, history.length, n, settings().skillCombos !== false)).map(([who, l]) => [who, l.filter(x => !/^(Skills the scene calls on|Skills to hand|Bad at):?/.test(x))]));
        // Pattern breaker: the character's last five replies, read here, no extra request.
        const scene = readScene(history, writes(ch), ch.avatar);
        const tics = story?.enabled && (story.moods?.prose_no_signposts ?? 0) > 0 ? findContrasts(scene.own, 3, TIC_RES) : [];
        const contrasts = story?.enabled && (story.moods?.prose_no_not_but ?? 0) > 0 ? findContrasts(scene.own) : [];
        // 3.0: the sameness alarm. Pattern breaker's check runs on every reply now (it costs nothing), and its line only goes when it catches repetition.
        const patterns = (story?.enabled && (story.moods?.pattern_breaker ?? 0) > 0) || settings().samenessAlarm !== false ? findPatterns(scene.own, { names: [name, player], ...habitOpts(ch, state, history) }) : [];
        // 3.7.0: the house style's guard: which Cleaner writing habits turned up in the last replies (quotes of the
        // player's own words don't count).
        const herWords = (history ?? []).filter(m => m?.is_user && !m.is_system).slice(-6).map(m => stripWeave(m.mes ?? '')).join('\n');
        const craftNow = story?.enabled && settings().houseStyle !== false ? craftHits(scene.ownLong ?? scene.own, herWords) : new Map();
        // 3.7.0: what the guard and the pattern breaker caught, for the Story page's "Caught lately" card.
        if (!forGeneration) run.caught = { avatar: ch.avatar, at: history.length, rows: [...craftNow.entries()].map(([id, h]) => ({ id, ...h })), habits: patterns.map(p => ({ label: p.label, examples: p.examples ?? [] })) };
        // 3.7.0: the pattern breaker drops quotes that are really the player's own words, echoed back.
        const herLow = herWords.toLowerCase().replace(/[\u2019\u2018]/g, "'").replace(/[\u201c\u201d]/g, '"');
        for (const p of patterns) p.examples = (p.examples ?? []).filter(e => { const core = String(e).replace(/\u2026/g, '').toLowerCase().trim().slice(0, 40); return core.length < 12 || !herLow.includes(core); });
        // The count is only a report, so a tokenizer that can't be reached falls back to an estimate
        // instead of pausing the whole note for that reply.
        const count = async text => { try { const n = await c.getTokenCountAsync(text); return Number.isFinite(n) ? n : Math.ceil(text.length / 3.6); } catch { return Math.ceil(text.length / 3.6); } };
        const pairs = pairExtras(ch).map(p => pairDrop.size && p.names[0] === name && p.names[1] === player ? { ...p, moods: zero(p.moods, pairDrop) } : p);
        const storyNote = story && [...storyDrop].some(id => story.moods?.[id] > 0) ? { ...story, moods: zero(story.moods, storyDrop) } : story;
        const links = sceneLinks({ ch, state, mine, story, bond, bd: bd5, n, u, turn, said: saidStory, noDyn: NEW, v5: V5, react, history, hideDyn: ((firstRead && !/^the intro/.test(bond.start?.why ?? '')) || fallback) && !bond.fixed });
        // 2.3.1: every combo line going out this reply, by kind and whose, for the Scene page's "Combos now".
        run.combosNow = { avatar: ch.avatar, items: [
            ...(bd && settings().layerCombos !== false && settings().dynamicNames === 'all' ? (bd.combos ?? []).slice(0, Number(settings().layerCap) || 2).map(c => ({ kind: 'Dynamic layers', text: `${c.name}: ${c.line}` })) : []),
            ...links.tagged,
            ...Object.entries(skillExtra).flatMap(([who, l]) => l.map(text => ({ kind: 'Skill combo', who, text }))),
            ...Object.entries(skillLinks).flatMap(([who, l]) => l.map(text => ({ kind: 'Skill meets the other person', who, text }))),
            ...Object.entries(insight).flatMap(([who, l]) => l.map(text => ({ kind: 'Mind read', who, text: text.split('. It needn\u2019t')[0].split(". It needn't")[0] }))),
            ...(react?.combos ?? []).map(c => ({ kind: 'Turn-on combo', text: `${c.name}: ${c.text}` })),
            ...links.lenses.map(text => ({ kind: 'Period line', text }))] };
        // Aftermath of a strong feeling that just ended, and the player's feeling rubbing off (Settings \u203a What is sent).
        const newestW = [...history].reverse().find(m => !sysMsg(m) && writes(ch)(m)), seemsIds = (newestW ? weaveOf(newestW)?.seems ?? [] : []).map(feelingId).filter(Boolean);
        const close = Boolean(bd5 && (bd5.f >= 41 || bd5.r >= 41));
        // Snaps (2.0.11): a strong hot or hard feeling gets one roll this reply for breaking at once if the moment is a shock.
        const snap = V5 ? null : snapNow(ch, state, bd, bond.pace), snapAt = snap ? snapLine(snap, snapRoll((history.length * 7919 + (run.diceSalt ?? 0) + 4099) | 0), n) : '';
        // Restraint giving way (2.0.18): one roll while the Restraint meter is strong.
        const held = V5 ? null : restraintNow(ch, state, bond, bondList0), heldAt = held ? restraintLine(held, snapRoll((history.length * 7919 + (run.diceSalt ?? 0) + 7121) | 0), n, u) : '';
        // 5: faces are never broken by a rule; a strong feeling straining one goes in the face line as "may show through".
        const actNow = V5 ? null : settings().actBreaks === false ? null : actBreak(state, stressCur, c.chatMetadata?.[KEY]?.applied?.[`char:${ch.avatar}`] ?? []);
        // 3.13.10: off-stage, where their dark side lives, the act and the warm traits step back.
        const offNow = settings().offstage === false ? { on: false } : offstage(state, { scene: sceneNew, crimes: (crimeNow?.crimes ?? []).filter(c => c.by !== 'you' || c.pos >= 0).length,
            places: [...new Set([...(crimeNow?.evidence ?? []).map(e => e.where).filter(w => w && !['carried', 'in the car', 'at home'].includes(w)), ...(state.places ?? []).filter(p => (state.inventory ?? []).some(i => i.place === p && ['weapon', 'substance'].includes(i.kind)))])],
            captor: ['captor'].includes(lastDynamic?.get?.(ch.avatar) ?? '') });
        const actUse = offNow.on && actNow?.mode !== 'drop' ? { ...(actNow ?? { feel: '', stress: false }), mode: 'off' } : actNow;
        lastAct.set(ch?.avatar, actNow);
        const face5 = V5 ? { present: [player, ...getCast(ch).filter(p => p.inScene && p.name).map(p => p.name)], off: offNow.on, strain: settings().actBreaks === false ? null : faceStrain(state, stressCur) } : null;
        // 4.4.0: one Moodweaver intervention a reply (engine/interventions.js), and quiet versus stuck (engine/pacing.js).
        const outsideNow = stressCur && !stressCur.breaking && gate.open && !(V5 && settings().seeds !== true) ? outsidePressure(state, Math.min(stressCur.quiet, gate.flat), turn) : '';
        if (stressCur && !stressCur.breaking && !gate.open) heldOutside(outsidePressure(state, stressCur.quiet, turn), gate);
        const landing = (threads.clocks ?? []).find(c => c.lands && c.mode === 'auto');
        const iv = interventionFor(ch, history.length, [landing && { kind: 'clock', text: landing.label }, { kind: 'outside', text: outsideNow }, { kind: 'wild', text: gate.open ? wildcardNow(story, history.length) : '' }].filter(Boolean),
            kind => gate.open && (kind !== 'outside' || Boolean(stressCur && !stressCur.breaking && stressCur.quiet >= 3)));
        const pace = pacing({ own: scene.own, said: saidNow, tension: tension(ch, history), names: [name, player, ...getCast(ch).map(p => p.name)] });
        // 5: the Time dial decides what counts as stuck (Slow: only when the player asks).
        if (V5) { pace.stuck = stuckAt(pace, story?.enabled ? stepOf(story, 'time') : 1); if (pace.stuck && !pace.why) pace.why = pace.repeat ? 'the last replies keep doing the same things' : 'the scene has stayed on the same beat'; }
        // 4.11.0 New note: what happens this reply (a snap, restraint giving way, pressure from outside) goes in the
        // foreground; your character's feelings read from her messages (contagion, your stress) aren't sent back as fact.
        const settledNew = [], tagged = NEW ? noteLines(ch, history, { tagged: true }) : [];
        // 5: a small body moment now and then (the Body dial sets how often), and her needs from her own words.
        if (V5) {
            const hrs = [...trackFor(ch, history).values()].map(r => Number(r?.h) || 0);
            const bodyNow = bodyMomentLine(bodyMoment(liveNow?.needs ?? [], hrs, dialEffects(story, { v5: true }).bodyEvery), n); if (bodyNow) fore.push(bodyNow);
            const herBody = mine?.enabled !== false ? herNeedsLine(userNeedsFor(ch, history), u) : ''; if (herBody) settledNew.push(herBody);
            // 5.1.44: her message skips ahead: the time has already passed in what this note says; this tells the reply so.
            const lastMsg = history.at(-1), skipH = lastMsg?.is_user ? skipIn(lastMsg.mes ?? '') : 0;
            if (skipH >= SKIP_LINE_MIN) {
                const kept = st => Object.entries(st?.moods ?? {}).filter(([id, v]) => v > 0 && BY_ID[id]?.kind === 'state' && ['body', 'substances'].includes(BY_ID[id]?.category) && (!(BY_ID[id].lasts > 0) || BY_ID[id].lasts >= 24)).map(([id]) => BY_ID[id].label.split('/')[0].trim().toLowerCase());
                const notes = st => String(st?.profile5?.health ?? '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 2);
                fore.push(skipLine(skipH, { carried: [{ name: n, items: [...kept(state), ...notes(state)] }, ...(mine?.enabled !== false ? [{ name: u, items: [...kept(mine), ...notes(mine)] }] : [])] }));
            }
            // 5: fallout a past roll set up, once it's due, while the scene isn't at a peak.
            if (settings().diceOn !== false && !CLIMAX.test(sceneNew)) { const W5 = worldFor(ch, history), due = falloutDue(W5.fallout, history.length, W5.hours); const fl = falloutLine(due, x => sameName(x, ch.name) || sameName(ch.name, x) ? n : sameName(x, playerName()) ? u : shortName(x)); if (fl) fore.push(fl); }
        }
        if (NEW) { fore.push(...[snapAt, heldAt, stressCur && !stressCur.breaking ? outsideLine(iv.send?.kind === 'outside' ? iv.send.text : '', n) : ''].filter(Boolean));
            for (const x of tagged) if (['freedom', 'beliefs', 'things', 'side', 'changed'].includes(x.kind)) settledNew.push(x.line); }
        // 5.1.35: a breaking point is never trimmed to save tokens (echo lines can be); it goes with the fresh notes.
        const stressSay = NEW ? V5 ? stressLines5(stressCur, n, { dial: vividOf(story), breakLabels: ids => ids.map(id => BREAKS.find(b => b[0] === id)?.[1] ?? id), hobby: state.profile5?.hobbyCopes && String(state.hobbies ?? '').trim() ? String(state.hobbies).trim() : '' }) : stressLines(stressCur, n) : [];
        if (NEW && stressCur?.breaking) fore.push(...stressSay);
        const echoes = NEW ? [...(settings().aftermath !== false ? (V5 ? aftermathLines([...trackFor(ch, history).values()], state, n, AFTER5) : aftermathLines(c.chatMetadata?.[KEY]?.applied?.[`char:${ch.avatar}`] ?? [], state, n)) : []),
            ...(offNow.on ? [offstageLine(offNow, n, (state?.mask?.ids ?? []).length > 0)] : []), ...(V5 ? [speechStartLine(story, n, seedOf(`${c.chatId ?? ''}|${turnOf(history)}`))] : []), ...(stressCur?.breaking ? [] : stressSay), ...(stressCur && !stressCur.breaking && !V5 ? [compulsionLine(state, stressCur.level, n, u)].filter(Boolean) : []), ...(gate.hold ? [`The player has asked for ordinary life for now: nothing new comes in from outside (no calls, visitors, discoveries, threats, accidents or bad news) unless the player brings it in. Whatever is already between them can still run under the everyday.`] : []), ...opinionLines(opinionsNow(ch, history), n, touchNow),
            ...tagged.filter(x => !['freedom', 'beliefs', 'things', 'side', 'changed'].includes(x.kind)).map(x => x.line),
            ...(sec ? secretLines({ ...sec, n, u, scene: saidStory, present: getCast(ch).filter(p => p.inScene && p.name).map(p => p.name), turn: turnOf(history) }) : []),
            ...affairLines5,
            ...(crimeNow ? crimeLines({ ...crimeNow, n, u, scene: skillScene0.scene, said: saidStory, pressure: settings().crimePressure === 'story' || V5 ? fx.pressure : settings().crimePressure, st: state }) : []),
            ...(crimeNow?.evidence?.length ? evidenceLines({ items: crimeNow.evidence, crimes: crimeNow.crimes, n, u, said: saidStory, scene: sceneNew, now: crimeNow.now, stressLevel: stressCur?.level ?? 0, keeper: keepsTrophies(state, state.trophyPick) }) : [])].filter(Boolean) : [snapAt, heldAt, ...(settings().aftermath !== false ? aftermathLines(c.chatMetadata?.[KEY]?.applied?.[`char:${ch.avatar}`] ?? [], state, n) : []),
            contagionLine({ seems: seemsIds, st: state, close, n, u, seed: turn, mode: settings().contagion }),
            // Stress and breaking points, and how they've come to feel about people the scene brings up (1.79).
            ...(offNow.on ? [offstageLine(offNow, n, (state?.mask?.ids ?? []).length > 0)] : []), ...stressLines(stressCur, n), ...(stressCur && !stressCur.breaking ? [compulsionLine(state, stressCur.level, n, u), outsideLine(iv.send?.kind === 'outside' ? iv.send.text : '', n)].filter(Boolean) : []), ...(gate.hold ? [`The player has asked for ordinary life for now: nothing new comes in from outside (no calls, visitors, discoveries, threats, accidents or bad news) unless the player brings it in. Whatever is already between them can still run under the everyday.`] : []), ...youStressLines(userStressNow(ch, history), u), ...opinionLines(opinionsNow(ch, history), n, touchNow),
            ...noteLines(ch, history),
            ...(sec ? secretLines({ ...sec, n, u, scene: saidStory, present: getCast(ch).filter(p => p.inScene && p.name).map(p => p.name), turn: turnOf(history) }) : []),
            ...affairLines5,
            ...(crimeNow ? crimeLines({ ...crimeNow, n, u, scene: skillScene0.scene, said: saidStory, pressure: settings().crimePressure === 'story' || V5 ? fx.pressure : settings().crimePressure, st: state }) : []),
            ...(crimeNow?.evidence?.length ? evidenceLines({ items: crimeNow.evidence, crimes: crimeNow.crimes, n, u, said: saidStory, scene: sceneNew, now: crimeNow.now, stressLevel: stressCur?.level ?? 0, keeper: keepsTrophies(state, state.trophyPick) }) : [])].filter(Boolean);
        // 3.0: swipe memory, only while a swipe is being written.
        const swiped = settings().swipeMemory !== false && history.length < (c.chat ?? []).length ? swipeLine(rejectedTakes(c.chat.at(-1))) : '';
        // 4.3.4: a budget kind pinned from the Note page (kind|period...) counts as always sent and never rests its turn.
        const always = ROTATE_KINDS.map(([k]) => k).filter(k => settings()[`always${k[0].toUpperCase()}${k.slice(1)}`] || isPinned(`kind|${k}`));
        // 5.1.44: on 5 the period lines never take turns: what's left of them (a world line, a line kept by hand) is already
        // rare, and cycling dropped the paragraph every other reply.
        const cycle = settings().cycle === false ? [] : ROTATE_KINDS.map(([k]) => k).filter(k => !(V5 && k === 'period') && (settings()[`cycle${k[0].toUpperCase()}${k.slice(1)}`] ?? CYCLE_DEFAULT.includes(k)) && !isPinned(`kind|${k}`));
        if (!forGeneration) { await breathe(); if (version !== run.promptVersion) return; }
        // 3.5.0: sexuality. Stored attraction toward someone outside it stays out of the note, warmth toward them reads as
        // friendship, and attraction a closeted person hides is marked hidden.
        const gs = pronounsFor(ch, bond), aims = new Map();
        const aimFor = (st, self) => { const out = {}; if (!st?.orient) return out;
            for (const [id, v] of Object.entries(st.moods ?? {})) { if (!(v > 0)) continue; const m = BY_ID[id], who = st.about?.[id], tg = genderOfName(ch, who || player);
                if (!drawnTo(st, self, tg)) out[id] = isRomance(m) ? 'drop' : who && m?.category === 'closeness' ? 'friend' : '';
                else if (who && isRomance(m) && hiddenToward(st, self, tg)) out[id] = 'hidden'; }
            return out; };
        const dropOut = (st, marks) => Object.values(marks).includes('drop') ? { ...st, moods: Object.fromEntries(Object.entries(st.moods).map(([id, v]) => [id, marks[id] === 'drop' ? 0 : v])) } : st;
        const markC = aimFor(stateNote, gs.n), markU = aimFor(mine, gs.u), noteC = dropOut(stateNote, markC), noteU = mine ? dropOut(mineOnce(ch, mine, history, V5), markU) : mine;
        aims.set(noteC, markC); if (noteU) aims.set(noteU, markU);
        const orients = [orientLine(state, n, gs.n), mine?.enabled !== false ? orientLine(mine, u, gs.u) : '', ...getCast(ch).filter(p => p.inScene && p.state?.orient).map(p => orientLine(p.state, shortName(p.name), p.state.gender || genderOfName(ch, p.name)))].filter(Boolean);
        const result = await budgetPrompt(noteC, name, settings().tokenBudget, count, { dynNames: settings().dynamicNames ?? 'one', trim: settings().budgetMode !== 'warn', always, cycle, sceneAware: settings().sceneAware === true, swiped, woven: settings().wovenMoods !== false, act: actUse, face5, aims, player: { state: noteU, name: player, knowledge: knows, condition: settings().youTrack ? react.condition : [] }, story: storyNote, cast: castForNote(getCast(ch)), pairs, board, blendPlan: settings().blendPlan, lit: react, patterns, craftHits: craftNow, british: story?.enabled ? britishIn(scene.ownLong ?? scene.own) : [], folksy: folksyIn(scene.ownLong ?? scene.own, [state.speech ?? '', ...cleanVoice(state.voice, state.speechLines).map(voiceText)].join(' ')), houseStyle: settings().houseStyle !== false, contrasts, tics, showsMode: settings().showsMode,
            standing: V5 ? null : firstRead && !bond.fixed && bond.start?.by !== 'you' && !/^the intro/.test(bond.start?.why ?? '') ? null : bondStanding({ bond, chatLength: history.length, n, u, axes: bondAxes(ch), list: bondList0, mood: { moods: state.moods, about: state.about, family: id => BY_ID[id]?.category ?? '', aimed: { c: aimedAt(state, userRelation(state)), u: aimedAt(mine, yourRelation(ch, mine)) }, player: mine?.enabled !== false }, plain: NEW && (settings().freedom === false || settings().deepPeople === false ? true : 'nopower') }),
            between: [...betweenLines(ch, bond, bd, n, u, links.links, bondList0, story, firstRead, turn, NEW ? settledNew : null), ...(settings().history !== false && !firstRead && !V5 ? [ownHistoryLine(ch, history, [...threads.lines, ...threads.between].join(' '))].filter(Boolean) : []), ...(!firstRead && !V5 ? [reasonLine(ch, 'c', history, '', NEW ? fromOoc(history) : null), !NEW && mine?.enabled !== false && bond.sides?.user !== 'steer' ? reasonLine(ch, 'u', history) : ''].filter(Boolean) : []), ...threads.between], threads: NEW ? threads.lines.filter(l => !/ lands this reply:/.test(l)) : threads.lines, newNote: NEW, settled: settledNew, v5: V5, v5under: V5 ? [...v5Under(ch, history, n, u, saidStory, react, forGeneration), ...combosFor5({ ch, state, mine, react, skillFolk, name, player, n, u, turn, history, eraAll: links.eraAll ?? [], touchNow, forGeneration })] : [], done: NEW ? doneLately(ch, history, n) : '', fore: NEW ? [...fore, ...threads.lines.filter(l => / lands this reply:/.test(l))] : [], threadRules: threads.rules, weave, skills, skillsSet, lenses: links.lenses, away: awayNames(ch, saidStory), year: yearOfStory(), pronounLine: [whoLine(ch, n, u, saidStory), pronounLine(ch, bond, n, u), ...orients].filter(Boolean).join(' '), signs: chatSigns(ch, bond), seed: history.length, combosOn: V5 ? comboLevel(settings().combos5?.[`char:${ch.avatar}`]) !== 'off' : settings().combosOn !== false, ...proseFor(V5, story, turn), lead: V5 ? sceneLead(ch, history) : null, atOdds, skillList5: V5 ? skillListLine(skillPeople(ch, state, mine)) : '', turn, scene: skillScene0.scene, touch: touchNow, factsWhenRelevant: settings().factsWhenRelevant !== false, turnsWhenRelevant: settings().turnsWhenRelevant !== false, turnsSend: settings().turnsSend, turnsStrong: settings().turnsStrong === true, turnsEvery: settings().turnsEvery, turnsNudge: settings().turnsNudge, traitFocus: settings().traitFocus !== false, split, echoes, order: settings().noteOrder, card: cardText(ch), persona: personaText(), arcLines: arcLines(arcOn ? arc : null, story?.arcMarks ?? []), bondOn: bond.on || V5, wantsOn: settings().wantsTab !== false, lingering: settleNow ?? [], habitBudget: habitBudget(), noSeeds: !gate.open, wild: iv.send?.kind === 'wild' ? iv.send.text : '', pace, continuing: type === 'continue' && !c.chat?.at(-1)?.is_user && hasWeave(c.chat?.at(-1)?.mes) });
        if (version !== run.promptVersion || id !== identity(target(forGeneration))) return;
        // Music \u203a "Let the story feel the music": one line on the music's feel, sent fresh (off by default).
        const musicLine = run.musicLine?.() ?? '';
        if (musicLine) { result.prompt = result.prompt ? `${result.prompt}\n${musicLine}` : musicLine; result.tokens = (result.tokens ?? 0) + Math.ceil(musicLine.length / 4); }
        // 5.1.16 (her report: Continue "instantly not continuing"): on Continue the note still said every reply ends with
        // the hidden line, and the reply being continued reaches Claude with its own hidden line taken off. Opus read the
        // story part as finished and wrote only a new hidden line, which ST hides, so nothing seemed to happen.
        if (type === 'continue') { const go = CONTINUE_LINE; result.prompt = result.prompt ? `${result.prompt}\n${go}` : go; if (result.tail) result.tail = `${result.tail}\n${go}`; }
        // In-chat, user role. After your message: the note at depth 0, after the latest chat message. Around or before
        // it: depth 1, just before it, so the player's message is read last, and a short reminder follows it at depth
        // 0 (Settings \u203a Tokens and the note \u203a Where the notes sit). Preset instructions outside chat history can still
        // come after both. 2.0.7: the separate depth number is gone; it could put the note before your message while
        // the note itself said it came after.
        const before = settings().noteOrder === 'before' || settings().noteOrder === 'rules';
        // 5: a trimmed copy of what this note said, kept on the reply it's for (app/v5/dicelog.js) for "Why did he do that?".
        if (forGeneration && V5) run.sentGen = { s: `${run.diceSalt ?? 0}|${history.length}`, lines: String(result.prompt ?? '').split('\n').map(l => l.trim()).filter(l => l.length > 3 && !/^<\/?[a-z_]+[^>]*>$/i.test(l)).map(l => l.length > 220 ? `${l.slice(0, 219)}\u2026` : l).slice(0, 50) };
        c.setExtensionPrompt(PROMPT_KEY, result.prompt, 1, before ? 1 : 0, false, 1);
        c.setExtensionPrompt(TAIL_KEY, before ? result.tail ?? '' : '', 1, 0, false, 1);
        // The guide sits in the prompt above the chat (system role), so it stays the same text reply after reply and
        // can be cached along with everything before it.
        c.setExtensionPrompt(GUIDE_KEY, result.fixed ?? '', 0, 0, false, 0);
        // 3.0: the caching check. The guide is only cheap when it's the same as last reply's, so count how long it's held.
        const g = run.guideCheck ?? { text: '', held: 0, changed: 0 };
        run.guideCheck = result.fixed === g.text ? { ...g, held: g.held + 1 } : { text: result.fixed, held: 0, changed: g.text ? g.changed + 1 : 0 };
        // 4.3.1: the ledger for the Note page: what the budget left out this reply, and what's resting its turn.
        const KIND_LABEL = Object.fromEntries(ROTATE_KINDS);
        for (const k of result.trimmed ?? []) ledgerAdd('left', { kind: 'budget', text: KIND_LABEL[k] ?? k, why: 'over your token target, so it took its turn off', token: `kind|${k}` });
        for (const k of result.rested ?? []) ledgerAdd('left', { kind: 'cycle', text: KIND_LABEL[k] ?? k, why: 'takes turns: resting this reply', token: `kind|${k}` });
        if (firstRead && bond.start?.id && bond.start.id !== 'strangers' && bond.start.by !== 'you' && !/^the intro/.test(bond.start?.why ?? '') && !bond.fixed) ledgerAdd('left', { kind: 'start', text: START_LABEL(bond.start?.id), why: "a guess from the card, held back while the first reply reads the intro", token: '' });
        Object.assign(noteLedger(), { tokens: result.tokens, liveTokens: result.liveTokens, fixedTokens: result.fixedTokens });
        run.noteLedger = noteLedger();
        run.promptInfo = result; renderPreview();
    } catch (err) {
        console.error('[Moodweaver] could not build the note', err);
        clearNotes(c);
        run.promptInfo = { prompt: '', tokens: 0, omitted: 0 };
        renderPreview();
        run.status = `The mood note couldn't be built, so nothing was sent this time: ${err?.message ?? err}`; renderStatus();
    }
}
// True while a reply is being written. SillyTavern also marks <body data-generating> for exactly that
// time, so if our own end-of-reply event were ever missed, this still lets go.
export function writingNow() {
    if (!run.generating) return false;
    if (typeof document === 'undefined' || document.body?.dataset?.generating === 'true') return true;
    run.generating = false; clearTimeout(run.genTimer); return false;
}
export function startGenerating() {
    run.generating = true; clearTimeout(run.genTimer);
    // GENERATION_ENDED always follows, but never hold the note forever if something swallows it.
    run.genTimer = setTimeout(stopGenerating, 10 * 60 * 1000);
    run.genTimer?.unref?.(); // only matters under Node's test runner
}
export function stopGenerating() {
    const was = run.generating; run.generating = false; clearTimeout(run.genTimer);
    if (was) { try { recordTray(); } catch (e) { console.warn('[Moodweaver] dice', e); } }
    if (was && run.resyncAfter) { run.resyncAfter = false; void syncPrompt(); }
}
// ---- The story moves moods ----
// The hidden line at the end of each reply moves feelings for free. This card switches it on or off per
// character, sets how fast it moves and fades, and shows (and can undo) what the last reply did.
export const FEELINGS_COUNT = MOODS.filter(analysed).length;
// The dynamic group each character's last note was sent with, so the next reply's fading can follow it.
export const lastDynamic = new Map();
// Snaps (2.0.11): the odds of a strong feeling breaking at once in a shock, for the note and the Moods tab. Replies
// since the last snap come from the applied records, so a swipe or Undo takes one back.
export function snapNow(ch, st = getState(ch), bd = null, pace = bondData(ch).pace) {
    if (settings().snaps === false || !st?.enabled || st.moodAuto === false) return null;
    const recs = ctx().chatMetadata?.[KEY]?.applied?.[`char:${ch?.avatar}`] ?? [];
    const back = recs.slice(-SNAP_COOL).reverse().findIndex(r => Object.entries(r?.m ?? {}).some(([id, [a, b]]) => snapped(id, a, b)));
    const odds = snapOdds(st, { pace, bond: bd ? { f: bd.f, r: bd.r, group: bd.dynamic?.group } : null, recent: back < 0 ? Infinity : back });
    lastSnap.set(ch?.avatar, odds);
    return odds;
}
export const lastSnap = new Map();
export const lastAct = new Map();
export const lastRestraint = new Map();
// 3.13.15: a new chat starts fresh. These remember the last reply by character, so the first reply of a new chat with
// the same bot was still faded by the old chat's dynamic; the per-reply caches go too.
export function forgetLastChat() {
    for (const m of [lastDynamic, lastSnap, lastAct, lastRestraint]) m.clear();
    for (const k of ['weaveAsk', 'rolls', 'caught', 'eraNow', 'combosNow']) run[k] = null;
}
export function restraintNow(ch, st = getState(ch), bond = bondData(ch), list = bondList(ch)) {
    if (settings().snaps === false || !bond?.on || !st?.enabled) return null;
    const more = cleanMore(bond.more); if (!more.on.includes('rt')) return null;
    const v = computeMore(bond.more, list, paceOf(bond).cap, isV5(ch) ? lift5(ch).more : null).values;
    const back = list.slice(-SNAP_COOL).reverse().findIndex(x => (x.s?.m?.rt ?? 0) <= -RESTRAINT_BREAK);
    const odds = restraintOdds(st, { pace: bond.pace, rt: v.rt ?? 0, lust: v.lu ?? 0, guilt: v.gu ?? 0, recent: back < 0 ? Infinity : back });
    lastRestraint.set(ch?.avatar, odds);
    return odds;
}
// One pace per character and chat, set on the Moods card (or the Bonds tab): feelings, meters and desire all move at it.
export const scenePace = ch => MOOD_PACE[ctx().chatMetadata?.[KEY]?.bond?.[`char:${ch?.avatar}`]?.pace] ?? MOOD_PACE.steady;
// The pace this character's feelings actually move at: the chat's pace, shifted by their temper (volatile swings
// harder, stoic holds steadier; engine/moodpace.js).
// Low hunger, energy or comfort on the info board make feelings quicker to flare (\u2699 Settings \u203a Panel can turn it off).
const lowNeeds = ch => settings().needsMood === false ? [] : (liveFor(ch)?.needs ?? []).filter(nd => nd.known && nd.value <= 35 && SHORT_FUSE.includes(nd.id)).map(nd => nd.label.toLowerCase());
export const movePace = ch => temperPace(scenePace(ch), getState(ch)?.moods, lowNeeds(ch));
// What the period does to what's switched on, and how the dynamic meets roles and the strongest feeling.
const strongIn = (moods, ids, min = 41) => ids.some(id => (moods?.[id] ?? 0) >= min);
// 3.3.1: who is who and who is here, said plainly once, so a name from the story (someone missing, someone talked
// about) never gets taken for the player's character or put in the room. The cast's in/out comes from the newest board.
// 3.4.3: people out of the scene are named only when the player's newest message mentions them. Naming them every
// reply (Chloe, kidnapped, off in a barn) kept her in front of Opus 5.5, and the narration cut away to her mid slow dance.
const nameIn = (name, text) => { const w = String(shortName(name) ?? '').toLowerCase().trim(); return w.length >= 2 && new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(String(text ?? '')); };
export const awayNames = (ch, said = '') => getCast(ch).filter(p => String(p.name ?? '').trim() && !p.inScene).map(p => shortName(p.name)).filter(nm => !nameIn(nm, said));
function whoLine(ch, n, u, said = '') {
    const cast = getCast(ch).filter(p => String(p.name ?? '').trim()), here = cast.filter(p => p.inScene).map(p => shortName(p.name)), out = cast.filter(p => !p.inScene), away = out.filter(p => nameIn(p.name, said)).map(p => shortName(p.name)).slice(0, 5);
    const list = a => a.length < 3 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
    // 5.1.42 (her ask): said once, in the guide. This line repeated it every reply on top of the guide's rule, the needs
    // line, the stress line and the dice line, and the reply grew shy of anything touching her.
    return `${u} is the player's character; ${n} is yours.${here.length ? ` Also in the scene: ${list(here)}.` : ''}${away.length ? ` Elsewhere right now, out of this scene: ${list(away)}.` : ''}${out.length > away.length ? ` Everyone else is out of this scene, and the reply stays with the people in it.` : ''}${here.length || away.length ? ` What these notes say about ${n}'s feelings toward someone, the bond, the dynamic, desire, turn-ons and pet names is about ${u} alone: ${list([...here, ...away])} ${here.length + away.length > 1 ? 'each stand' : 'stands'} with ${n} as ${here.length + away.length > 1 ? 'their own people' : 'their own person'}, and none of what ${n} has with ${u} carries over to them.` : ''}`;
}
// "Doctor Easterman is he/him; Lamb is she/her." Only the ones that are known.
function pronounLine(ch, bond, n, u) {
    // "they" goes only when chosen (Non-binary under Info \u203a Profile \u203a Gender), not when Auto couldn't tell.
    const g = pronounsFor(ch, bond), word = { he: 'he/him', she: 'she/her', they: 'they/them' };
    const parts = [[n, g.n, bond.pn], [u, g.u, bond.pu]].filter(([, p, set]) => p !== 'they' ? word[p] : set === 'they').map(([name, p]) => `${name} is ${word[p]}`);
    return parts.length ? `${parts.join('; ')}.` : '';
}
// 3.0: feelings aimed at the other person, for each side's undertows: their relationship sliders toward them, and
// their own feelings that aren't aimed at anyone else.
function aimedAt(st, rel) {
    if (!st) return {};
    const own = Object.fromEntries(Object.entries(st.moods ?? {}).filter(([id, v]) => v > 0 && !st.about?.[id]));
    return { ...own, ...(rel && rel.enabled !== false ? rel.moods ?? {} : {}) };
}
function yourRelation(ch, mine) {
    const name = String(ch?.name ?? '').toLowerCase();
    return (mine?.relationships ?? []).find(r => r.target === '{{char}}' || String(r.target ?? '').toLowerCase() === name) ?? null;
}
// 2.0.51: "Between them", first in the relationships block: who they are (always, once set), the scene's dynamic,
// the one underneath, then the links about them (roles, ties, core traits, a mood clash, their natures). The last line
// asks for the scene's dynamic to decide something in this reply.
// 3.1: strings (they go with Between them), trauma bonds, clocks, turning points, an echo and a payoff (their own
// lines), and the standing rules for them, which go in the cached guide.
// 5.1.32: a steady number from text (Where talk starts > Varies picks by it, so a rebuild of the same reply agrees).
const seedOf = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
// 5.1.33 affairs (engine/affair.js). One read shared by the note and the Profile page: the spouse (card, first
// message, Family boxes, cast, the Married/Separated facts), whether it's an affair (start, card words, Bonds tags
// both ways and shared, the Having an affair fact, secrets, warmth), what the player's character knows of the
// marriage (Who knows what, secrets, Bonds tags, card and persona), and where the affair's secret stands.
const INVOLVED_TAGS = ['affair', 'secret_relationship', 'lovers', 'situationship', 'friends_with_benefits', 'casual', 'one_night_stand', 'dating', 'on_off', 'above_spouse', 'hides_life_from', 'in_deeper', 'wants_ruined_by'];
function affairRead(ch, history, sec) {
    const state = getState(ch), mine = getUserState(); if (!ch || !state) return null;
    const u = playerName(), card = cardText(ch), first = stripWeave((history ?? []).find(m => m && !m.is_user && !sysMsg(m))?.mes ?? '').slice(0, 3000), persona = personaText();
    const pair = getPair(`char:${ch.avatar}`, 'user')?.moods ?? {}, relN = userRelation(state)?.moods ?? {};
    const relU = ((mine?.relationships ?? []).find(r => sameName(resolveRelationName(r.target), ch.name) || r.target === '{{char}}')?.moods) ?? {};
    // Roles on Bonds \u203a Dynamics (who they are to each other): "married to someone else, and Lamb knows it", affair, kept,
    // married to each other; and the roles' own ties (doctor of, teacher of...) for what's at stake.
    const bondR = bondData(ch), picks = bondR?.roles ?? [], roleOn = (id, dir = '') => picks.some(x => x.id === id && (!dir || x.dir === dir));
    const roleTies = new Set(picks.filter(x => x.dir === 'n').flatMap(x => ROLE_BY_ID[x.id]?.[5] ?? []));
    const tagOn = id => [pair, relN, relU].some(m => (m?.[id] ?? 0) > 0) || roleTies.has(id);
    // 5.1.35: who is under whom is read from his side only (his ties and roles where he is the first person); her own
    // tags about him (her "doctor_of" for a role she plays) used to make him the patient.
    const hisTie = id => [pair, relN].some(m => (m?.[id] ?? 0) > 0) || roleTies.has(id);
    if (tagOn('married') || roleOn('married')) return null; // married to each other
    const live = liveState('char', ch, history) ?? state, fact = id => (live?.moods?.[id] ?? state.moods?.[id] ?? 0) > 0;
    const cast = getCast(ch), castLite = cast.map(x => ({ name: x.name, role: x.role ?? '', rel: x.rel ?? x.relation ?? '', about: String(x.about ?? x.info ?? '').slice(0, 200) }));
    let sp = spouseOf({ text: `${card}\n${first}`, family: familyMembers(state), cast: castLite, u });
    if (!sp && (roleOn('married_away', 'n') || fact('married_status') || fact('separated_spouse'))) sp = { name: '', role: 'spouse', where: '', away: fact('separated_spouse') };
    if (!sp) return null;
    if (!sp.name) sp = { ...sp, name: spouseNameFromStory(ch, history, { role: sp.role, u, cast: castLite }) };
    const secs = [...(sec?.mine ?? []), ...(sec?.yours ?? [])], secretText = secs.map(x => x.text);
    const W = isV5(ch) ? worldFor(ch, history) : null, p = W ? person5(W, 'char') : null, uk = keyName(u);
    const warm = Math.max(0, ...Object.entries(p?.feel ?? {}).filter(([k]) => /^(desire|aroused|love|in_love|infatuated|attached|longing|obsessed|tender)\b/.test(k) && k.endsWith(`>${uk}`)).map(([, f]) => f?.v ?? 0));
    const on = INVOLVED_TAGS.some(tagOn) || roleOn('married_away', 'n') || roleOn('affair') || roleOn('kept', 'n') || fact('having_an_affair') || isAffair({ spouse: sp, start: bondData(ch)?.start?.id ?? '', text: `${card}\n${first}`, secrets: secretText, warm });
    if (!on) return null;
    // The affair's own secret (one that names the affair or the other one) and any secret about the marriage itself.
    const affairSecret = secs.find(x => AFFAIR_WORDS.test(x.text) || sharedSecret(x.text, u) || /\bbetween (?:us|them)\b/i.test(x.text));
    const marriageSecret = secs.find(x => /\b(married|wife|husband|marriage)\b/i.test(x.text) && x !== affairSecret);
    const knows = secs.filter(x => x === affairSecret).flatMap(x => x.knows ?? []);
    let herKnows = knowsMarried({ claims: isV5(ch) ? knowsOf(ch, u, history) : [], secretState: marriageSecret?.state ?? '', text: `${card}\n${first}\n${persona}`, u, n: ch.name });
    if (!herKnows && (roleOn('married_away', 'n') || ['affair', 'above_spouse'].some(tagOn))) herKnows = 'knows';
    const UNDER_TIE = { doctor_of: 'patient', teacher_of: 'student', boss_of: 'employee', employs_in_house: 'servant', guardian_of: 'ward', captor_of: 'captive' };
    const roleUnder = Object.entries(UNDER_TIE).find(([t]) => hisTie(t))?.[1] ?? '', cut = tagOn('captor_of') || tagOn('captive_of');
    const hold = relN.above_spouse > 0 ? 'duty' : autoHold({ feel: p?.feel ?? {}, spouse: sp, cardText: card, principles: String(state?.profile5?.principles ?? '') });
    return { sp, card, first, persona, p, knows, herKnows, secretState: affairSecret?.state ?? '', auto: hold, stage: stageFromStory(ch, history), mine, state, roleUnder, cut, herMarriedAway: roleOn('married_away', 'u') };
}
// 5.1.40: how well he reads people (the better of Reading people and Psychology), for learning her turn-ons.
export const readLevel = st => Math.max(Number(st?.skills?.reading_people) || 0, Number(st?.skills?.psychology) || 0);
// 5.1.40: on 5, her side's tags that are feelings she already holds toward him go out once, as her feelings.
function mineOnce(ch, mine, history, V5) {
    if (!V5 || !mine?.relationships?.length) return mine;
    const rel = mine.relationships.find(r => r.target === '{{char}}' || sameName(resolveRelationName(r.target), ch.name));
    const drop = rel ? tagsAsFeelings(ch, 'user', rel.moods ?? {}, history) : new Set();
    if (!drop.size) return mine;
    return { ...mine, relationships: mine.relationships.map(r => r === rel ? { ...r, moods: Object.fromEntries(Object.entries(r.moods ?? {}).map(([id, v]) => [id, drop.has(id) ? 0 : v])) } : r) };
}
// For the Profile page: the character's spouse and what Auto reads, when this looks like an affair.
// 5.1.35: lines crossed so far, from the hidden lines still in the chat (a swipe takes its own with it), newest last.
// Ones you took off on the Profile (x) stay off.
export function linesCrossed(ch, history = liveChat()) {
    const mine = writes(ch), out = [], drop = new Set(getState(ch)?.affairLineDrop ?? []);
    (history ?? []).forEach((m, i) => { if (!m || sysMsg(m) || !mine(m)) return; for (const x of weaveOf(m)?.lines ?? []) {
        const key = lineKey(x.text);
        if (drop.has(key) || out.some(o => overlapWords(o.text, x.text) >= 0.6)) continue;
        out.push({ ...x, pos: i, key }); } });
    return out;
}
export const lineKey = t => { let h = 0; for (const c of String(t).toLowerCase().replace(/[^a-z]/g, '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'l' + h.toString(36); };
const overlapWords = (a, b) => { const A = new Set(String(a).toLowerCase().match(/[a-z]{3,}/g) ?? []), B = new Set(String(b).toLowerCase().match(/[a-z]{3,}/g) ?? []); if (!A.size || !B.size) return 0; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size); };
// 5.1.35: how far it has gone when left on Auto: started once the story has them kissing or sleeping together.
const feelAt = (p, who, rx) => { const k = `>${keyName(who ?? '')}`; return Math.max(0, ...Object.entries(p?.feel ?? {}).filter(([key]) => key.endsWith(k) && rx.test(key.split('>')[0])).map(([, f]) => f?.v ?? 0)); };
const stageCache = new Map();
function stageFromStory(ch, history) {
    const msgs = (history ?? []).filter(m => m && !sysMsg(m)), key = `${ch?.avatar}|${msgs.length}|${String(msgs.at(-1)?.mes ?? '').length}`;
    if (!stageCache.has(key)) { if (stageCache.size > 20) stageCache.clear(); stageCache.set(key, autoStage(msgs.map(m => stripWeave(m.mes ?? '')).join('\n'))); }
    return stageCache.get(key);
}
// 5.1.35: the spouse's name from the story when the card only says "his wife" (cached per chat length).
const spouseNameCache = new Map();
function spouseNameFromStory(ch, history, { role = '', u = '', cast = [] } = {}) {
    const msgs = (history ?? []).filter(m => m && !sysMsg(m)), last = msgs.at(-1);
    const key = `${ch?.avatar}|${msgs.length}|${String(last?.mes ?? '').length}|${role}`;
    if (spouseNameCache.has(key)) return spouseNameCache.get(key);
    let holds = []; try { holds = (stringsNow(ch, history) ?? []).map(h => h.text); } catch { holds = []; }
    const text = [cardText(ch), ...msgs.slice(-150).map(m => stripWeave(m.mes ?? '')), ...holds].join('\n');
    const name = spouseNameIn(text, { role, u, n: ch?.name ?? '', cast });
    if (spouseNameCache.size > 20) spouseNameCache.clear();
    spouseNameCache.set(key, name);
    return name;
}
// 5.1.35: a kept-secret relationship that isn't an affair: { kind, desire } or null. Read from the Bonds roles and the
// both-ways and per-side tags; a work or school role counts only with romance beside it (tags, roles or his desire).
export function hiddenRead(ch, history = liveChat()) {
    const state = getState(ch), mine = getUserState(); if (!ch || !state) return null;
    const u = playerName(), pair = getPair(`char:${ch.avatar}`, 'user')?.moods ?? {}, relN = userRelation(state)?.moods ?? {};
    const relU = ((mine?.relationships ?? []).find(r => sameName(resolveRelationName(r.target), ch.name) || r.target === '{{char}}')?.moods) ?? {};
    const tags = [...new Set([pair, relN, relU].flatMap(m => Object.entries(m ?? {}).filter(([, v]) => v > 0).map(([id]) => id)))];
    const roles = (bondData(ch)?.roles ?? []).map(x => x.id);
    let desire = 0; try { const W = isV5(ch) ? worldFor(ch, history) : null; desire = W ? feelAt(person5(W, 'char'), u, /^(horny|heated|kiss_hungry|starved_for_them|forbidden_want|desperate_for_it|craving|guilty_lust|conflicted_attraction|sensual|flirty|touchy|yearning|lovesick|butterflies_kiss|limerent|infatuated)$/) : 0; } catch { desire = 0; }
    const romance = tags.some(id => ROMANCE_PAIRS.includes(id)) || roles.some(id => ['love', 'secret'].includes(ROLE_BY_ID[id]?.[1]) || ROLE_BY_ID[id]?.[4] === 'romance') || desire >= 25;
    const kind = hiddenKind({ roles, tags, romance });
    return kind ? { kind, desire } : null;
}
export function affairInfo(ch, history = liveChat()) {
    const r = affairRead(ch, history, secretsNow(ch, history));
    return r ? { spouse: r.sp, auto: r.auto, herKnows: r.herKnows, stage: r.stage } : null;
}
function affairNow(ch, history, state, mine, bond, n, u, turn, story, sec, react = null) {
    // 5.1.36: a craving (a strong turn-on gone unmet) leans the next small step toward its kind and adds to desire.
    const crave = craveKind([...(react?.craving?.keys?.() ?? [])].map(id => TURN_BY_ID[id])), lift = crave ? 15 : 0;
    if (!ch || state?.enabled === false || settings().affairs === false) return [];
    const story5 = (history ?? []).filter(m => m && !sysMsg(m)), recent = story5.slice(-30).map(m => stripWeave(m.mes)).join('\n'), newest = story5.filter(m => m.is_user).slice(-1).map(m => inStory(stripWeave(m.mes))).join('\n');
    // 5.1.35: "near" is read from her newest message only; his own last reply naming the ring kept it coming back.
    const g = pronounsFor(ch, bond), climax = CLIMAX.test(newest), seed = seedOf(`${ctx().chatId ?? ''}|aff|${turn}`);
    const inScene = getCast(ch).filter(x => x.inScene && x.name).map(x => x.name), out = [];
    const r = affairRead(ch, history, sec);
    // 5.1.35: no spouse, but a relationship kept secret (family, work or school, sides, everyone) or one with no name yet.
    if (!r) { const hk = hiddenRead(ch, history); if (hk) out.push(...hiddenLines({ n, u, kind: hk.kind, hold: state.affairHold ?? 'auto', g: g.n, turn, newest, stage: (state.affairStage ?? 'auto') === 'auto' ? stageFromStory(ch, history) : state.affairStage,
        size: state.affairSize ?? 'quiet', crossed: linesCrossed(ch, history).map(x => x.text), desire: hk.desire + lift, guilt: 0, crave, seed, traces: state.affairTraces ?? 'some', climax, stakes: state.affairStakes ?? 'auto' })); }
    if (r) {
        const { sp, card, first, persona, knows } = r;
        const spouseHere = !!sp.name && inScene.some(x => keyName(x) === keyName(sp.name));
        // 5.1.36: Who knows what counts too: someone who knows or believes the affair isn't kept in the dark, and someone
        // who suspects it is watched more carefully.
        const aboutIt = c => AFFAIR_WORDS.test(c) || new RegExp(`\\b${keyName(u)}\\b`, 'i').test(c) && /\b(sleep|slept|sleeping|seeing|together|lovers?|close|involved|kiss|between)\b/i.test(c);
        const heard = name => { try { return isV5(ch) ? knowsOf(ch, name, history).filter(c => aboutIt(c.claim ?? '')) : []; } catch { return []; } };
        const others = inScene.filter(x => !(sp.name && keyName(x) === keyName(sp.name)) && keyName(x) !== keyName(u) && keyName(x) !== keyName(n));
        const inOnIt = others.filter(x => heard(x).some(c => ['knows', 'believes'].includes(c.stance))), suspects = others.filter(x => !inOnIt.includes(x) && heard(x).some(c => c.stance === 'suspects'));
        const watchers = watchersOf({ present: others.filter(x => !suspects.includes(x)), knows: [...knows, ...inOnIt], isPublic: publicScene(newest) });
        const era = story?.enabled ? MOODS.filter(m => m.category === 'era' && (story.moods?.[m.id] ?? 0) > 0).sort((a, b) => story.moods[b.id] - story.moods[a.id])[0]?.id ?? '' : '';
        const year = Number(yearOfStory()) || 0, decade = year ? Math.floor(year / 10) * 10 : Number(String(era).match(/(1[89]\d0|20\d0)s/)?.[1] ?? 0) || Number((`${card}\n${first}`).match(/\b(19[0-6]\d)\b/)?.[1] ?? 0);
        const stakes = stakesLine({ spouse: sp, decade, job: jobOf(card), under: r.roleUnder || underOf(`${card}\n${persona}\n${first}`, u), level: state.affairStakes ?? 'auto' });
        out.push(...affairLines({ n, u, spouse: sp, hold: state.affairHold ?? 'auto', autoPick: r.auto, g: g.n, stakes, watchers, turn, recent, newest, traces: state.affairTraces ?? 'some', climax, seed, spouseHere,
            spouseKnows: !!sp.name && knows.some(k => keyName(k) === keyName(sp.name)), card: `${card}\n${first}`, cut: r.cut, herKnows: r.herKnows, secretState: r.secretState,
            stage: (state.affairStage ?? 'auto') === 'auto' ? r.stage : state.affairStage, talk: state.affairTalk ?? 'subtle', size: state.affairSize ?? 'quiet',
            crossed: linesCrossed(ch, history).map(x => x.text), desire: feelAt(r.p, u, /^(horny|heated|kiss_hungry|starved_for_them|forbidden_want|desperate_for_it|craving|guilty_lust|conflicted_attraction|dominant_hunger|wants_to_take|sensual|flirty|seductive|touchy|yearning|lovesick)$/) + lift,
            crave, suspects, guilt: feelAt(r.p, sp.name || sp.role, /^(guilty|ashamed|remorseful|guilt_sick)$/) }));
        affairClock(ch, sp);
    }
    // Her character married to someone else: only the fact, on the same turns.
    const hers = mine?.enabled !== false ? spouseOf({ text: personaText(), family: familyMembers(mine), cast: [], u: n }) ?? ((bondData(ch)?.roles ?? []).some(x => x.id === 'married_away' && x.dir === 'u') ? { name: '', role: 'spouse', where: '' } : null) : null;
    if (hers && (turn % 10 === 0 || /\b(wife|husband|married|ring|affair)\b/i.test(newest))) out.push(`${pt(u)} is married to ${pt(hers.name || 'someone else')}${hers.where ? `, who is in ${pt(hers.where)}` : ''}; on ${pt(u)}\u2019s side this is an affair too. What ${pt(u)} feels and does about it is the player\u2019s to write.`);
    return out.slice(0, 3);
}
function storyThreads(ch, history, n, u, state, mine, turn = turnOf(history), v5 = false) {
    const now = history.length, between = [], lines = [], rules = [];
    const strings = stringsNow(ch, history);
    // 3.6.8: a hold comes near only through the player's newest message (the character's own mention looped it), and
    // the background reminder is every 12 replies, not every 4.
    const saidLast = stripWeave([...(history ?? [])].reverse().find(m => m?.is_user && !m.is_system)?.mes ?? '');
    between.push(...stringLines({ list: strings, n, u, scene: saidLast, now, turn, every: 12 }));
    // 5: no trauma-bond cycle on version 5 (no recipe: imprints grow on their own, engine/v5/fold.js).
    const cyc = v5 ? null : cyclesNow(ch, history), level = settings().consequences ?? 'body';
    if (cyc) { lines.push(cycleLine(cyc.c, n, u, { response: cyc.c.response })); lines.push(cycleLine(cyc.u, u, n, { player: true, consequences: level, response: cyc.u.response })); }
    const clocks = clocksNow(ch, history);
    // 3.6.4: only the player's newest message counts as touching a clock, so the character's own mention can't loop it.
    lines.push(...clockLines(clocks, n, u, { scene: saidLast, now, turn }));
    const points = pointsNow(ch, history);
    // 3.6.8: the turning points went every reply, so the story kept circling back to them. Now they go when one just
    // happened, when the player's message calls one up (the echo below), and otherwise one reply in six.
    const freshPoint = points.some(p => p.pos >= 0 && now - p.pos <= 2);
    if (points.length && (freshPoint || turn % 6 === 0)) lines.push(pointsLine(points, now));
    // 3.6.6: only the player's newest message calls up an echo, so the character's own callback can't loop it.
    const echo = settings().echoes !== false ? echoOf(points, saidLast, now) : null;
    if (echo) lines.push(rotating('echoes', echoLine(echo, cyc?.u?.on ? u : cyc?.c?.on ? n : '')));
    // 3.2: the web's shapes with a third person in the scene (two at most), and offscreen news the reply after a skip.
    const wn = webNow(ch, history);
    if (wn) { lines.push(...webLines(wn.shapes, wn.present, wn.named)); const away = wn.away.at(-1);
        // 5.1.38: a skip in her newest message is told now, with the reply that covers it; one already told isn't sent again.
        if (wn.pending?.length) lines.push(awayLine(wn.pending)); else if (away && !away.fromHer && away.pos >= now - 2) lines.push(awayLine(away.items)); }
    const bond = bondData(ch), pay = bond.payoff && bond.payoff.pos >= now - 1 ? shelfNow(ch, history).find(x => x.key === bond.payoff.key) : null;
    if (pay) lines.push(payoffLine(pay));
    // 3.14: sent while holds or clocks are switched on, not from the first one, so the cached guide holds.
    if (settings().strings !== false || settings().clocks !== false || strings.length || clocks.length) rules.push(`A hold is something one of them has over the other; it shifts the balance between them and can be kept, hinted at or spent. A coming clock builds through small signs and lands only when told it lands.`);
    const conseq = consequenceLine(u, level); if (conseq && settings().consequences !== 'off') rules.push(conseq);
    return { between: between.filter(Boolean), lines: lines.filter(Boolean), rules, clocks: clocks.filter(c => c.mode !== 'off' && c.landed === null && (c.full || clockTouched(c, saidLast))).map(c => c.label) };
}
export { movesNow };
// 4.11.0 New note: a reason Claude gave in the reply right after an out-of-character note, that only repeats what the note
// said ("fear up because she wants others" after "he's always let her talk to the girls"), is a correction read as an
// event, so it's left out. Words of five letters or more, stemmed to their first five, two in common (one for a short reason).
const STEM = w => w.toLowerCase().replace(/[^a-z]/g, '').slice(0, 5);
const OOC_STOP = new Set(['becau', 'about', 'there', 'their', 'which', 'would', 'could', 'shoul', 'after', 'befor', 'again', 'still', 'never', 'alway', 'reply', 'story']);
const wordsOf = t => new Set(String(t ?? '').split(/[^A-Za-z']+/).filter(w => w.length >= 5).map(STEM).filter(w => !OOC_STOP.has(w)));
function fromOoc(history) {
    const after = new Map(); let ooc = '';
    (history ?? []).forEach((m, i) => { if (!m || m.is_system) return; if (m.is_user) { ooc = oocOf(m.mes); return; } if (ooc) after.set(i, wordsOf(ooc)); ooc = ''; });
    if (!after.size) return null;
    return r => { const w = after.get(r.pos); if (!w) return false; const mine = wordsOf(r.why); const hits = [...mine].filter(x => w.has(x)).length; return mine.size > 0 && hits >= (mine.size <= 3 ? 1 : 2); };
}
// 4.11.0 New note: the hidden line's did: (escalating or explaining again) from the character's last six replies, so the
// note can say it's already been done. Routines and habits are never reported there, so they carry on as usual.
// 5.0 (Moodweaver 5 switch): the causes behind feelings the character still has, from the report's "landed" lines
// (newest first, at most three, only feelings still above nothing), and what the last report said is still live.
// Both are context underneath: Claude's own reading carried forward, never an order to show anything.
// 5: what the version 5 world adds underneath (engine/v5/lines.js): feelings with their causes, what is still open,
// wants on the ladder, what experience taught them, the face shown to who is here, power and what the two of them
// have where the scene touches them. Each idea once.
// What someone is regardless of the moment (traits, Mind, facts; no feelings), for lines in the cached guide, which must
// stay the same reply to reply (a feeling rising past a line would change the guide and miss the cache).
const settledOf = st => st ? { ...st, moods: Object.fromEntries(Object.entries(st.moods ?? {}).filter(([id]) => !analysed(BY_ID[id]))) } : st;
// 5: every kind of combo under one cap ("Combos at once", per character), only what the scene touches, resting
// COMBO_REST replies after it goes out, sent as one paragraph (engine/v5/combos.js).
// 5: the player's writing samples. Always: in the cached guide every reply. First N: in the guide for the first N
// replies (the guide changes once, at N). Every N: in the note on those replies only, so the guide never changes.
function proseFor(V5, story, turn) {
    const p = story?.prose; if (!V5 || !story?.enabled || !p?.list?.length) return {};
    return { proseExamples: p.send === 'always' || (p.send === 'first' && turn <= p.n) ? p.list : [], proseNow: p.send === 'every' && (turn <= 1 || turn % p.n === 0) ? p.list : [] };
}
// 5.1.44: combos, rebuilt (engine/v5/meet.js has the rules). Every kind offers what this moment woke, each with the two
// halves that meet and their themes; the picker chooses by what's quiet and fresh, never by kind.
function combosFor5({ ch, state, mine, react, skillFolk = [], name, player, n, u, turn, history = [], eraAll = [], touchNow = '', forGeneration }) {
    const key = `char:${ch.avatar}`, level = comboLevel(settings().combos5?.[key]);
    if (level === 'off') { if (!forGeneration) run.combosNow = { avatar: ch.avatar, level, items: [] }; return []; }
    // 5.1.49 (her ask: only when it makes sense right now): a trait pair or an opposite wakes on a telling word of its
    // own, never on everyday ones (tell, look, smile, time), which woke about nineteen pairs in an ordinary scene.
    // 5.1.58: and on what Claude's own report says happened (subtle writing rarely names the thing; the report does).
    const W0 = worldFor(ch, history), scene = readScene(effectiveChat(ctx().chat ?? []), () => false, 'all').lastTwo ?? '', t = sceneText(`${scene}\n${reportText(W0?.moments?.at(-1))}`);
    const touched = words => wakes(words, t);
    const swap = l => String(l).split(name).join(n).split(player).join(u), say = l => pronounize(swap(l), n, u), cands = [];
    const word = id => (BY_ID[id]?.label ?? id).split('/')[0].trim().toLowerCase();
    // What landed this reply: his feelings from the newest moment, her readings from it.
    const W = worldFor(ch, history), moment = W?.moments?.at(-1), me5 = person5(W, 'char');
    // 5.1.49: a feeling that landed at someone else (anger at a guard) doesn't wake a combo between these two.
    const atPair = f => !f.about || [u, player, n, name].some(x => x && String(f.about).toLowerCase().includes(keyName(x)));
    const landed = { n: new Set((moment?.feelings ?? []).filter(f => f.delta > 0 && (!me5 || f.who === me5.name) && atPair(f)).map(f => feelingIdOf(f.feeling)).filter(Boolean)),
        u: new Set((moment?.her ?? []).map(f => feelingIdOf(f.feeling)).filter(Boolean)) };
    const landedThemes = new Set([...landed.n].map(id => themeOfMeet(id)).filter(Boolean));
    // Turn-ons: a turn-on of hers lit this reply, meeting a feeling or trait of his.
    for (const c of react?.combos ?? []) cands.push({ strength: 3, key: `turn:${c.name}`, kind: 'Turn-on', text: swap(c.text), themes: c.themes ?? [], halves: c.halves ?? [], why: `${c.halves?.[0]?.label ?? 'a turn-on'} lit this reply` });
    // Skills: a skill the scene calls on meeting the other person's skill, or a part of her Mind that shows.
    if (settings().skillCombos !== false) {
        for (const c of skillMeetings(skillFolk, { seed: turn, touched: m => touchedMind({ mind: [m] }, touchNow).length > 0 })) cands.push({ ...c, strength: 2, kind: 'Skill', text: say(c.text) });
        for (const c of insightMeetings(skillFolk, touchNow, turn)) cands.push({ ...c, strength: 2, kind: 'Reading someone', text: say(c.text) });
    }
    // Natures: two traits that fit or rub, when the scene's words touch them.
    if (settings().natureFit !== false && mine?.enabled) for (const p of natureFor5(ch, state, mine, { n, u })) if (touched(p.words) && (!p.mind || Number(settings().mindCap ?? 1) > 0))
        cands.push({ strength: 1, key: `nature:${p.name}`, kind: 'Natures', text: say(p.line), themes: kindThemes(p.group), halves: (p.uses ?? []).map(x => ({ id: `trait:${x}`, label: word(x.split(':')[1]) })), why: 'the scene touched it' });
    // Feelings: two live feelings (or a trait and a feeling) that meet, when one of them just landed.
    if (mine?.enabled && settings().moodClash !== 'off') {
        for (const cl of clashAll({ n: state.moods ?? {}, u: mine.moods ?? {} }, { n, u }, word)) {
            const just = [[cl.a, cl.x], [cl.b, cl.y]].filter(([k, id]) => landed[k].has(id));
            if (!just.length) continue;
            cands.push({ strength: 3, key: `feel:${cl.name}:${cl.x}:${cl.y}`, kind: cl.nature ? 'Nature and feeling' : 'Feelings', text: say(cl.line), themes: kindThemes(cl.group),
                halves: [[cl.a, cl.x], [cl.b, cl.y]].map(([k, id]) => ({ id: `${k === 'n' ? 'feel' : 'her'}:${id}`, label: word(id) })), why: `${word(just[0][1])} just landed` });
        }
        if (bondData(ch)?.opposites || (getPair(`char:${ch.avatar}`, 'user')?.moods?.opposites_attract ?? 0) > 0) {
            const op = oppositesOf(state.moods ?? {}, mine.moods ?? {});
            if (op && (touched(word(op.x)) || touched(word(op.y)) || [[op.a, op.x], [op.b, op.y]].some(([k, id]) => landed[k].has(id))))
                cands.push({ strength: 1, key: `opp:${op.x}:${op.y}`, kind: 'Opposites', text: say(`${op.a === 'n' ? n : u} is ${word(op.x)} and ${op.b === 'n' ? n : u} is ${word(op.y)}, and the difference is part of the pull between them`), themes: ['desire'],
                    halves: [{ id: `trait:${op.a}:${op.x}`, label: word(op.x) }, { id: `trait:${op.b}:${op.y}`, label: word(op.y) }], why: 'the scene touched it' });
        }
    }
    // The 1960s: a specific period line (a taste, the mind, manners, the body, the bed) this reply woke, joined to what
    // on the cards woke it. World lines go on their own (engine/period.js), not here.
    for (const x of eraAll.filter(e => e.combo)) {
        const who = x.who === 'n' ? n : u, by = x.by;
        cands.push({ strength: x.live || x.touched ? 2 : 1, key: `period:${x.id}:${x.who}`, kind: '1960s', text: by ? `${who}'s ${by.label} meets the 1960s: ${x.text}` : `The 1960s: ${x.text}`, themes: periodThemes(x.cat),
            halves: [{ id: `period:${x.id}`, label: x.label }, ...(by ? [{ id: `${by.kind}:${x.who}:${by.id}`, label: by.label }] : [])], why: x.touched ? 'the scene touched it' : 'woken this reply' });
    }
    const meta = v5Meta(), mm = meta?.meet ?? {};
    const recent = (history ?? []).filter(m => m && !sysMsg(m) && writes(ch)(m)).slice(-2).map(m => stripWeave(m.mes ?? '')).join('\n');
    const picks = pickMeetings(cands, { level, turn, meta: mm, landed: landedThemes, recent, retired: settings().combosRetired?.[key] ?? [] });
    if (forGeneration && meta) meta.meet = meetMeta(mm, picks, turn);
    if (!forGeneration) run.combosNow = { avatar: ch.avatar, level, items: picks.map(p => ({ key: p.key, kind: p.kind, text: p.text, why: p.why })), woke: cands.map(c => ({ key: c.key, kind: c.kind, text: c.text })) };
    return meetPara5(picks);
}
// 5.1.52: two sides of him with her (craving and power), when both run strong: which one the moment presses on.
// The standing part goes every third reply or when the moment touches it, so it never becomes the same gesture.
export function twoSidesNow(ch, history = liveChat(), W = null, p = null) {
    if (!ch || settings().twoSides?.[`char:${ch.avatar}`] === 'off') return null;
    W ??= worldFor(ch, history); p ??= person5(W, 'char'); if (!p) return null;
    const st = getState(ch), me = getUserState(), u = playerName(), same = (a, b) => sameName(a, b) || sameName(b, a);
    const s = sidesOf({ feel: p.feel, traits: st?.moods ?? {}, power: W.power, n: ch.name, u, same });
    if (!s.on) return { ...s, now: null };
    const hers = (history ?? []).filter(m => m && !sysMsg(m) && m.is_user).slice(-4).map(m => inStory(stripWeave(m.mes ?? '')));
    return { ...s, now: sideNow({ hers, feel: p.feel, u, now: W.pos, herBratty: me?.moods?.bratty_defiance ?? 0, same }) };
}
function twoSides5(ch, history, W, p, n, u, turn, touched) {
    const t = twoSidesNow(ch, history, W, p); if (!t?.now) return '';
    if (t.now.side === 'want' && turn % 3 !== 1 && !touched('gift present gives things rules wants his way guides')) return '';
    return twoSidesLine(t, t.now, { n, u, herPro: getUserState()?.gender ?? 'she', hisPro: getState(ch)?.gender ?? 'he', brat: settings().twoSidesBrat?.[`char:${ch.avatar}`] ?? 'encourage' });
}
function v5Under(ch, history, n, u, said, react = null, forGeneration = false) {
    const W = worldFor(ch, history), p = person5(W, 'char'); if (!p) return [];
    const dial = vividOf(getStoryState(ch)), turn = turnOf(history);
    const low = String(said ?? '').toLowerCase(), touched = text => { const w = String(text ?? '').toLowerCase().match(/[a-z']{4,}/g) ?? []; return w.filter(x => low.includes(x)).length >= (w.length > 3 ? 2 : 1); };
    const present = [u, ...getCast(ch).filter(x => x.inScene && x.name).map(x => x.name)];
    const fl = feelLine(p, n, dial, { touched, live: W.stirred, now: W.pos, present, skip: [ch.name, n, u, playerName()] });
    // 5.1.35: wants from the Bonds meters (Wants tab switch) were never sent on Moodweaver 5; they join her set wants here
    // (sent when the scene touches one, else the strongest now and then).
    const meterWants = kindsOn => { try { return kindsOn.includes('want') ? autoWantsNow(ch, history).live : []; } catch { return []; } };
    const st = getState(ch), me = getUserState(), set = kinds => [...(st?.wants ?? []).filter(w => w?.text && !w.done && kinds.includes(w.kind)), ...meterWants(kinds)];
    const sore = soreHits(st, said), offW = new Set((st?.wantsDismissed ?? []).map(t => String(t).toLowerCase()));
    const lines = [fl.line, liveLine(W.stirred, fl.used, dial, n, (p.wants ?? []).map(w => w.text), u, W.pos), wantsLine({ ...p, wants: (p.wants ?? []).filter(w => !offW.has(String(w.text ?? '').toLowerCase())) }, n, dial, touched, set(['want', 'goal']), turn, (history?.length ?? 1) - 1), soreLine(sore, n),
        herAimsLine((me?.wants ?? []).filter(w => w?.text && !w.done && ['want', 'goal'].includes(w.kind)), u, touched), cravingLine5(react, n, touched, turn), imprintLine(p, n, touched, turn), mannerLine(p, n, touched), faceLine(p, n, present.filter(x => !(st?.profile5?.faces ?? []).some(f => sameName(f.to, x) || sameName(x, f.to))), W.pos),
        ...powerLines(W.power, { recentAt: history.length - 4 }, touched), profileLine(W.profile, touched), storyLine(W.stories, n, { touched, turn, now: history.length, same: (a, b) => sameName(a, b) || sameName(b, a) || sameName(a, ch.name) }),
        standLine5(ch, history, n, u),
        twoSides5(ch, history, W, p, n, u, turn, touched),
        discoveryLine(discoveries5(ch, history), sendMode5(ch), W.moments),
        keptLine(keptList(history), { touched, turn, now: history.length }),
        weaveLine(liveLinks(W.links), [ch.name, ...present.slice(1)], { touched, stirred: W.stirred, same: (a, b) => sameName(a, b) || sameName(b, a), call: x => sameName(x, ch.name) || sameName(ch.name, x) ? n : shortName(x) })];
    // Side characters in the scene: their feelings, briefly.
    for (const x of getCast(ch).filter(c => c.inScene && c.name)) { const q = person5(W, x.name); const l = q ? feelLine(q, shortName(x.name), 'subtle', { touched, live: W.stirred }).line : ''; if (l) lines.push(l); }
    // 5.1.16 Memories: one at most, only when her message or the last reply touches it (engine/memories.js).
    const mems = memoriesOf(st);
    if (mems.length) {
        const meta = v5Meta(), shown = { ...(meta?.memShown ?? {}) }, lastReply = [...(history ?? [])].reverse().find(m => m && !sysMsg(m) && writes(ch)(m))?.mes ?? '';
        for (const m of mems) if (shown[m.id] && !shown[m.id].used && memoryUsed(m, lastReply)) shown[m.id] = { at: shown[m.id].at, used: true };
        const pick = pickMemory(st, `${said ?? ''}\n${lastReply}`, { turn, shown, chance: st?.memoryChance });
        if (pick) lines.push(memoryLine(n, pick));
        if (forGeneration && meta) meta.memShown = Object.fromEntries(Object.entries({ ...shown, ...(pick ? { [pick.id]: { at: turn, used: false } } : {}) }).filter(([k, v]) => mems.some(m => m.id === k) && turn - v.at < 60));
    }
    return lines.filter(Boolean);
}
// 5.1.5: where his side of the bond stands after the whole story, in words, only the clear ones. Before this the five
// dials moved on 5 but were never sent, so a trust broken fifty replies ago reached Claude only if a feeling still held it.
function standLine5(ch, history, n, u) {
    const bond = bondData(ch); if (!bond) return '';
    const s = computeSides(bond, bondList(ch, history), paceOf(bond).cap).c;
    const words = DIALS.filter(k => (k === 'x' ? s.x >= 25 : Math.abs(s[k]) >= 30)).map(k => dialWord(k, s[k])).filter(Boolean);
    return words.length ? `${n} toward ${u}, built up over the story: ${words.join(', ')}.` : '';
}
function doneLately(ch, history, n) {
    const mine = (history ?? []).filter(m => m && !sysMsg(m) && writes(ch)(m)).slice(-6).reverse(), items = [];
    mine.forEach((m, ago) => { for (const d of weaveOf(m)?.did ?? []) if (items.length < 4) items.push(`${String(d).replace(/^[^:]{1,40}:\s*/, '')} (${ago === 0 ? 'last reply' : `${ago + 1} replies ago`})`); });
    return items.length ? `Already done lately, so it's background now and only something new needs saying (routines, habits and rituals carry on as usual): ${items.join('; ')}.` : '';
}
// 3.0: the layers. Who they are, then what they're caught in (the shape: what each wants and one move, in place of
// asking the dynamic to decide something), then up to two cards right now (light or dark, any mix), then the slow one.
// A card named in generic words takes its vampire wording back when the card or the story is about vampires.
const vampiric = (ch, story) => (story?.enabled && (story.moods?.vampire_fiction ?? 0) > 0) || /\bvampir/i.test(cardText(ch));
export function holderOf(shape, bd, sides) {
    if (shape.holder === 'control') return (bd?.p ?? 0) < -15 ? 'u' : 'n';
    if (shape.holder === 'want' && sides) return (sides.u.a + sides.u.d) > (sides.c.a + sides.c.d) + 10 ? 'u' : 'n';
    return 'n';
}
// 4.11.0 New note (settledOut given): who they are goes to Settled, and their history only where you set where they
// started (or the first reply read it from the intro). No dynamic, no layer underneath, no reading of your side, no shape
// wants: what's left between them is the scene links that don't name a dynamic.
function betweenLines(ch, bond, bd, n, u, links = [], list = [], story = null, firstRead = false, turn = turnOf(effectiveChat(ctx().chat ?? [])), settledOut = null) {
    if (settledOut) {
        // 5.1.35: on Moodweaver 5 the roles you set on Bonds count whether or not the classic meters are on.
        const on5 = bond?.on || isV5(ch), roles = on5 ? rolesOf(bond, n, u, pronounsFor(ch, bond)) : [];
        if (roles.length) settledOut.push(`Who they are to each other: ${roles.map(r => r.text).join('; ')}.`);
        const own = bond?.start?.by === 'you' || /^the intro/.test(bond?.start?.why ?? '');
        const past = on5 && own && !firstRead ? historyLine(bond.start, n, u, ctx().chat?.length ?? 0) : '';
        if (past) settledOut.push(`Their history: ${past}`);
        return [...links];
    }
    // 4.1.1: a start guessed from words (or none) isn't sent while the first reply reads the intro for itself, and the
    // Strangers fallback is never sent as the dynamic: only a dynamic you picked, or a start you picked, still goes.
    const fromIntro = /^the intro/.test(bond?.start?.why ?? ''), guessed = firstRead && !bond?.fixed && !fromIntro, fallback = bd?.dynamic?.key === 'Strangers' && !bond?.fixed && !(bond?.start?.id === 'strangers' && bond?.start?.by === 'you');
    if (bd && (guessed || fallback)) bd = { ...bd, dynamic: { ...bd.dynamic, key: 'Strangers' }, under: guessed ? null : bd.under, combos: guessed ? [] : bd.combos, second: null, hide: true };
    const vamp = bd && vampiric(ch, story), named = d => d && vamp && VAMPIRE_NAMES[d.key] ? { ...d, name: VAMPIRE_NAMES[d.key] } : d;
    // 4.4.0: names are for the player's page. 'all' sends the old stack (now, a second card, underneath, combos);
    // 'one' sends the dynamic right now by name, and the one underneath only when it is a different kind, one reply in
    // four; 'none' sends no name at all, only what the dynamic right now is like.
    const mode = settings().dynamicNames ?? 'one', all = mode === 'all', at = turn;
    const second = bd && all && settings().secondCard !== false ? named(bd.second) : null;
    // 4.10.0: the layer underneath keeps its substance whatever the names setting. A different kind from the one right
    // now (a sweet scene over something darker) goes every other reply, by name in One mode one reply in four; the
    // same kind one reply in four, without its name. With names off it never has one.
    // 4.10.2: at is the reply number (turnOf), so "every other reply" really is (it was the chat's length, always odd at
    // generation, so the layer underneath was never sent in One or None).
    const plan = underPlan(bd, mode, at), under = plan === 'named' ? named(bd.under) : plan === 'unnamed' ? { ...bd.under, unnamed: true } : null;
    const view = bd ? { ...bd, dynamic: named(bd.dynamic), under, combos: !all || settings().layerCombos === false ? [] : (bd.combos ?? []).slice(0, Number(settings().layerCap) || 2) } : bd;
    const roles = rolesOf(bond, n, u, pronounsFor(ch, bond)), lines = bondBetween(view, n, u, roles, { names: mode !== 'none', at }).filter(l => !(bd?.hide && /^(right now|what they have right now)/.test(l)));
    // 3.13.15: where they started, for the first replies after (so a pair with years behind them isn't played as strangers).
    const past = bond?.on && !(firstRead && bond.start?.by !== 'you' && !fromIntro) ? historyLine(bond.start, n, u, ctx().chat?.length ?? 0) : '';
    if (past) lines.splice(roles.length ? 1 : 0, 0, `their history: ${past}`);
    // The second card goes in right after the first, by name and its own line.
    if (second) lines.splice(lines.findIndex(l => l.startsWith('right now')) + 1, 0, `and also right now, ${second.name.toLowerCase()}: ${second.cue}`);
    // 3.0: the player's side, in words: how they feel toward the character, read from what they write (or held where
    // they steer it). Left out when nothing is strong either way.
    const sides = bond?.on ? computeSides(bond, list, paceOf(bond).cap) : null, mine = getUserState();
    const yours = sides && mine?.enabled !== false && !(guessed && !bond.start?.lean) ? sideWords(sides.u, undertows(sides.u, aimedAt(mine, yourRelation(ch, mine)))) : '';
    if (yours) lines.push(`${u} toward ${n}: ${yours}`);
    lines.push(...links);
    const shape = bd && bd.dynamic.key !== 'Strangers' ? SHAPE_BY_ID[bd.dynamic.shape] : null;
    // 4.10.2: a shape's generic wants go only where she wrote that want herself (Wants tab), for that person.
    const ownWants = st => (st?.wants ?? []).filter(w => w?.text && !w.done && !w.read && (w.value ?? 1) > 0 && (!w.kind || ['want', 'goal'].includes(w.kind))).map(w => w.text);
    const holder = shape ? holderOf(shape, bd, sides) : 'n', wantsOf = { n: ownWants(getState(ch)), u: mine?.enabled !== false ? ownWants(mine) : [] };
    const shaped = shape ? shapeLine(shape.id, n, u, holder, { label: all, named: holder === 'u' ? [wantsOf.u, wantsOf.n] : [wantsOf.n, wantsOf.u] }) : '';
    if (shaped) lines.push(shaped);
    return lines;
}
// Feelings that show someone leading right now, or giving way (catering to her, eager to please, yielding).
const LEADING_MOODS = ['demanding', 'commanding', 'taking_charge', 'controlling', 'assertive', 'power_drunk', 'bratty_defiance', 'dominant_hunger', 'in_control', 'territorial'];
const YIELDING_MOODS = ['submissive_longing', 'fawning', 'performing_obedience', 'wants_to_be_taken', 'indulgent', 'melting', 'worshipful', 'wants_praise', 'pleading', 'cowed', 'desperate_for_approval', 'devotion_quiet', 'helpful', 'soft'];
// Feelings of the desire family, for telling whether a scene is sexual right now.
const DESIRE = MOODS.filter(m => m.category === 'desire').map(m => m.id);
// 5.1.44: what the period lines need on 5 to tell a line this reply woke from one that's merely true: his turn-ons lit
// this reply, the feelings that just landed (his) or were read in her (hers), lines she keeps by hand, whether other
// people are around (for the world lines), and plain names for what woke a line.
const OUTSIDERS = /\b(bar|diner|restaurant|party|street|office|hospital|ward|nurses?|orderl(?:y|ies)|guards?|crowd|church|store|shop|police|neighbou?rs?|waiter|waitress|staff|patients?|colleagues?|visitors?|doctors?)\b/i;
function periodNow5(ch, history, react, said) {
    const W = worldFor(ch, history), moment = W?.moments?.at(-1), me5 = person5(W, 'char'), ids = list => new Set(list.map(f => feelingIdOf(f.feeling)).filter(Boolean));
    const keep = settings().periodKeep?.[`char:${ch.avatar}`] ?? {};
    return { v5: true, said: `${said ?? ''}\n${reportText(moment)}`, lit: { n: react?.lit ?? new Set(), u: new Set() },
        landed: { n: ids((moment?.feelings ?? []).filter(f => f.delta > 0 && (!me5 || f.who === me5.name))), u: ids(moment?.her ?? []) },
        keep: { n: new Set(keep.n ?? []), u: new Set(keep.u ?? []) }, everyReply: settings().periodEvery?.[`char:${ch.avatar}`] === 'every',
        outsiders: getCast(ch).some(p => p.inScene && p.name) || OUTSIDERS.test(String(said ?? '')),
        heatNow: [...ids((moment?.feelings ?? []).filter(f => f.delta > 0))].some(id => BY_ID[id]?.category === 'desire') || SENSUAL_SCENE.test(String(said ?? '')),
        label: id => (BY_ID[id]?.label ?? String(id).replace(/_/g, ' ')).split('/')[0].trim().toLowerCase(),
        noun: id => String(TURN_BY_ID[id]?.noun ?? String(id).replace(/_/g, ' ')).toLowerCase() };
}
function sceneLinks({ ch, state, mine, story, bond, bd, n, u, turn = 1, said = '', hideDyn = false, noDyn = false, v5 = false, react = null, history = [] }) {
    // 5.1.36: the Bonds roles count like the tags they stand for (his boss, her doctor, married to someone else), seen from
    // his side: his half of a two-sided role, both halves of a shared one.
    const roleTies = Object.fromEntries((bond?.roles ?? []).flatMap(x => { const r = ROLE_BY_ID[x.id], t = r?.[5] ?? []; if (!t.length) return []; return r[3] ? t : x.dir === 'u' ? [t[1] ?? t[0], ...t.slice(2)] : [t[0], ...t.slice(2)]; }).map(id => [id, 61]));
    const g = pronounsFor(ch, bond), rel = userRelation(state), relMoods = { ...(bd ? meterTies(bd) : {}), ...roleTies, ...(rel && rel.enabled !== false ? rel.moods ?? {} : {}) };
    // 1.86: feelings that became meters (possessive, trusts) are read back from the meters above, so the links still fire.
    const pair = ctx().chatMetadata?.[KEY]?.pairs?.[pairId(`char:${ch.avatar}`, 'user')], pairMoods = pair && pair.enabled !== false ? pair.moods ?? {} : {};
    const cname = String(ch?.name ?? '').toLowerCase(), side = (mine?.relationships ?? []).find(r => r.target === '{{char}}' || resolveRelationName(r.target).toLowerCase() === cname);
    const yourSide = side && side.enabled !== false ? side.moods ?? {} : {};
    const era = story?.enabled ? MOODS.filter(m => m.category === 'era' && (story.moods?.[m.id] ?? 0) > 0).sort((a, b) => story.moods[b.id] - story.moods[a.id])[0]?.id : '';
    // Who holds the power, for the Power line. Roles they've set between them decide it first, then the Control
    // meter, then who's leading by mood right now (his giving way, or her demanding, tips it to her). Only after
    // that do the period's defaults (a marriage, an age gap) or the dynamic's kind put the man on top, and never
    // against the moods: a period line is pressure from the world, not who they are.
    const leads = st => Math.max(0, ...LEADING_MOODS.map(id => st?.moods?.[id] ?? 0).filter(v => v >= 41)), yields = st => Math.max(0, ...YIELDING_MOODS.map(id => st?.moods?.[id] ?? 0).filter(v => v >= 41));
    const byMood = Math.max(leads(state), yields(mine)) - Math.max(leads(mine), yields(state));
    let top = '';
    if (strongIn(relMoods, POWER_ROLES) || strongIn(yourSide, UNDER_ROLES)) top = 'n';
    else if (strongIn(relMoods, UNDER_ROLES) || strongIn(yourSide, POWER_ROLES)) top = 'u';
    else if (bd && Math.abs(bd.p) >= 30) top = bd.p > 0 ? 'n' : 'u';
    else if (Math.abs(byMood) >= 20) top = byMood > 0 ? 'n' : 'u';
    else if (byMood < 0) top = '';
    else if (strongIn(pairMoods, POWER_PAIRS)) top = g.u === 'he' && g.n !== 'he' ? 'u' : 'n';
    else if (bd && ['power', 'captor'].includes(bd.dynamic.group)) top = 'n';
    const romance = Boolean(bd && (bd.r >= 30 || ['romance', 'heat'].includes(bd.dynamic.group))) || strongIn(pairMoods, ROMANCE_PAIRS) || strongIn(state.moods, ['horny', 'heated', 'craving', 'desperate_for_it']);
    const people = [[n, g.n, state], [u, g.u, mine]];
    const kinky = (st, traits, turns) => strongIn(st?.moods, traits) || turns.some(id => (st?.prefs?.[id] ?? 0) > 40);
    // Darker tags between them (keeping someone, possessiveness, gaslighting, stalking, contempt) put the character
    // in charge when nothing else has decided it.
    const dyn = bd?.dynamic.key ?? '', on = (moods, ids) => strongIn(moods, ids);
    const tints = [
        on(relMoods, ['captor_of', 'keeps_them']) || on(pairMoods, ['held_by_threat', 'gilded_cage', 'captor_captive']) || ['Captor', 'Gilded cage', 'Closing the circle', 'Guilty captor', 'Fixated captor', 'Conditioning captor', 'Locked-room tenderness', 'Breaking in'].includes(dyn),
        on(relMoods, ['possessive', 'theyre_mine', 'wants_to_own', 'controls']) || on(pairMoods, ['mutually_possessive']) || ['Owned', 'Trophy', 'Claimed', 'Marked as theirs', 'Possessive worship'].includes(dyn),
        on(relMoods, ['manipulates']) || on(state.moods, ['gaslighting']) || ['Gaslit', 'Kept small', 'Puppet strings'].includes(dyn),
        on(relMoods, ['stalks', 'watches_over']) || ['Stalker\u2019s courtship', 'Second shadow'].includes(dyn),
        on(state.moods, ['domestic_tyrant', 'womaniser', 'misogynist']),
    ].filter(Boolean);
    if (!top && tints.length && byMood >= 0) top = 'n';
    // Is the scene sexual right now, and who is leading in it? Their moods first (taking charge against giving way),
    // then the Control meter, then a top or bottom bed role, and only then whoever holds power in general. So a man
    // with a submissive streak who is on top in this scene is read as leading it.
    const heat = Boolean(bd && bd.dynamic.group === 'heat') || strongIn(state.moods, DESIRE) || strongIn(mine?.moods, DESIRE);
    const bedRole = (strongIn(state.moods, DOM_TRAITS) ? 1 : 0) + (strongIn(mine?.moods, SUB_TRAITS) ? 1 : 0) - (strongIn(mine?.moods, DOM_TRAITS) ? 1 : 0) - (strongIn(state.moods, SUB_TRAITS) ? 1 : 0);
    const bedTop = !heat ? '' : Math.abs(byMood) >= 20 ? (byMood > 0 ? 'n' : 'u') : bd && Math.abs(bd.p) >= 30 ? (bd.p > 0 ? 'n' : 'u') : bedRole ? (bedRole > 0 ? 'n' : 'u') : top;
    // What else is in play: something either of them carries, holds, feels, or that sits on the Story tab.
    const carried = new Set(people.flatMap(([, , st]) => (st?.inventory ?? []).filter(i => i?.carried).flatMap(i => String(i.text ?? '').toLowerCase().split(/[^a-z]+/))));
    const scene = Object.fromEntries(Object.entries(SCENE).map(([key, t]) => [key, people.some(([, , st]) => (t.turns ?? []).some(id => (st?.prefs?.[id] ?? 0) > 40) || strongIn(st?.moods, t.moods ?? []) || (t.skills ?? []).some(id => (st?.skills?.[id] ?? 0) >= 5))
        || (t.items ?? '').split(' ').some(w => carried.has(w))
        || [relMoods, yourSide, pairMoods].some(m => strongIn(m, t.ties ?? [])) || strongIn(story?.enabled ? story.moods : {}, t.story ?? [], 1)]));
    // Lines switched off on each person's Setting tab.
    const offs = settings().periodOff?.[`char:${ch.avatar}`] ?? {};
    const you = mine?.enabled ? mine : null;
    const eraAll = periodLines({ era, choice: settings().periodSets?.[`char:${ch.avatar}`], n, u, g, top, bedTop, heat, romance,
        wed: strongIn(pairMoods, ['married', 'engaged', 'arranged_marriage', 'marriage_of_convenience']),
        taken: (bondData(ch)?.roles ?? []).some(x => ['married_away', 'affair'].includes(x.id)) || strongIn(pairMoods, ['affair']) || [state, you].some(st => strongIn(st?.moods, ['married_status', 'having_an_affair', 'separated_spouse'])),
        medicine: scene.medicine || strongIn(relMoods, MEDICINE_ROLES) || strongIn(yourSide, MEDICINE_ROLES) || strongIn(pairMoods, MEDICINE_PAIRS),
        sub: { n: kinky(state, SUB_TRAITS, SUB_TURNS), u: Boolean(you) && kinky(you, SUB_TRAITS, SUB_TURNS) },
        dom: { n: kinky(state, DOM_TRAITS, DOM_TURNS), u: Boolean(you) && kinky(you, DOM_TRAITS, DOM_TURNS) },
        scene, dynGroup: bd?.dynamic.group ?? '', moods: { n: state.moods ?? {}, u: you?.moods ?? {} }, prefs: { n: state.prefs ?? {}, u: you?.prefs ?? {} },
        ties: { n: { ...pairMoods, ...relMoods }, u: { ...pairMoods, ...yourSide } },
        needs: { n: (liveFor(ch)?.needs ?? []).filter(nd => nd.known && nd.value <= 35).map(nd => nd.id), u: [] },
        ages: { n: cleanAge(state.age), u: you ? cleanAge(you.age) : 0 }, heights: { n: heightCm(state.height), u: you ? heightCm(you.height) : 0 },
        off: { n: new Set(offs.n ?? []), u: new Set(offs.u ?? []) }, cap: Number(settings().eraLines) || 3, seed: turn, said: [said, n, u].join(' '), ...(v5 ? periodNow5(ch, history, react, said) : {}) })
        .map(x => ({ ...x, text: pronounize(x.text, n, u) }));
    // Every period line that applies, with the ones sent marked, for the Setting tab's "Lines now".
    run.eraNow = { avatar: ch.avatar, lines: eraAll };
    const lenses = eraAll.filter(x => x.sent).map(x => x.text);
    const links = [], tagged = [], add = (kind, text) => { links.push(text); tagged.push({ kind, text }); };
    // 4.11.0 New note (noDyn): no line about how a role, a tie, a trait or a mood meets the dynamic.
    if (bd && !hideDyn && !noDyn) {
        // 4.4.0: unless names are set to all, one line at most about how something meets the dynamic (a stack of them
        // pulls the reply toward it), and with names off it's called what they have.
        const dmode = settings().dynamicNames ?? 'one', dyn = dmode === 'none' ? { ...bd.dynamic, name: 'what they have' } : bd.dynamic;
        let dynLinks = 0; const addDyn = (kind, text) => { if (dmode !== 'all' && dynLinks++) return; add(kind, text); };
        const role = roleLink({ ...pairMoods, ...relMoods }, bd.dynamic, n, u); if (role) addDyn('Who they are', pronounize(role, n, u));
        const tie = tieLink({ ...pairMoods, ...relMoods }, { ...pairMoods, ...yourSide }, bd.dynamic, n, u); if (tie) addDyn('Ties and the dynamic', pronounize(tie, n, u));
        // Starred traits and beliefs bend the dynamic first; with Settings \u203a Combos \u203a "All clear traits", a strong
        // unstarred trait (61+) can when no starred one does. One line at most either way.
        const starred = [...(state.beliefs ?? []), ...(state.core ?? [])].filter(id => (state.moods?.[id] ?? 0) > 0);
        const unstarred = settings().traitCombos === 'starred' ? [] : Object.entries(state.moods ?? {}).filter(([id, v]) => v >= 61 && !starred.includes(id) && !state.about?.[id] && BY_ID[id] && sectionOf(BY_ID[id]) === 'trait').sort((a, b) => b[1] - a[1]).map(([id]) => id);
        const cap = Number(settings().bendCap) || 1, bends = coreLinks(starred, dyn, top, n, u, turn, cap);
        bends.push(...coreLinks(unstarred, dyn, top, n, u, turn, cap - bends.length).filter(x => !bends.includes(x))); for (const b of bends) addDyn('Trait bends the dynamic', pronounize(b, n, u));
        const topMood = MOODS.filter(m => analysed(m) && (state.moods?.[m.id] ?? 0) > 0 && !state.about?.[m.id]).sort((a, b) => state.moods[b.id] - state.moods[a.id])[0];
        const mood = topMood ? moodLink({ label: topMood.label, family: topMood.category, value: state.moods[topMood.id] }, dyn, n) : '';
        if (mood && links.length < 3) addDyn('Mood and the dynamic', pronounize(mood, n, u));
    }
    // 5.1.44: on 5 the feelings, natures, opposites and types meet only through the combo picker (combosFor5); sent
    // here as well, they went out twice (the old Between block).
    if (v5) return { lenses, links, tagged, eraAll };
    // Where their moods don't match right now: one line at most, and only on some replies.
    const word = id => (BY_ID[id]?.label ?? id).split('/')[0].trim().toLowerCase();
    const clash = mine?.enabled ? moodClash({ n: Object.fromEntries(Object.entries(state.moods ?? {}).filter(([id]) => !state.about?.[id])), u: mine.moods }, { n, u }, word, clashFor(settings().moodClash, getStoryState(ch)?.dial), turn) : '';
    if (clash) add('Moods meeting', pronounize(clash, n, u));
    // How their natures fit (2.0.23): only when the scene touches it or every sixth reply.
    const natures = settings().natureFit === false ? [] : bd?.nature ?? bondAxes(ch).nature ?? [];
    if (natures.length) { const nl = natureLine(natures, readScene(effectiveChat(ctx().chat ?? []), () => false, 'all').lastTwo, natures[0]?.picked ? 0 : turn, Number(settings().natureCap) || 1, Number(settings().mindCap ?? 1)); if (nl) add('Natures and Mind', pronounize(nl, n, u)); }
    // 2.5.0: Opposites attract, its own switch on Bond \u203a Dynamics (the old "Opposites attract" tie counts as on).
    if (mine?.enabled && (bond?.opposites || (getPair(`char:${ch.avatar}`, 'user')?.moods?.opposites_attract ?? 0) > 0)) {
        const own = Object.fromEntries(Object.entries(state.moods ?? {}).filter(([id]) => !state.about?.[id]));
        const ol = oppositesLine(oppositesOf(own, mine.moods ?? {}), { n, u }, word, readScene(effectiveChat(ctx().chat ?? []), () => false, 'all').lastTwo, turn);
        if (ol) add('Opposites attract', pronounize(ol, n, u));
    }
    // How their personality types get on (2.3.0): both need a type set; about one reply in three.
    if (settings().typeFit !== false && mine?.enabled) { const tl = typePairLine(state, mine, { n, u }, { seed: turn, text: readScene(effectiveChat(ctx().chat ?? []), () => false, 'all').lastTwo, romance: bd?.r ?? 0 }); if (tl) add('Personality types', pronounize(tl, n, u)); }
    return { lenses, links, tagged, eraAll };
}
// The feelings on a character's list, as the plain names the hidden line uses (first part of the label).
// Feelings the hidden line keeps raising: named rising in 4 or more of the character's last 8 lines, never lowered,
// and still at clear or above. Read from the chat, so swipes and edits count as they are now.
export function lingering(ch, history, st) {
    const lines = history.filter(m => writes(ch)(m) && !sysMsg(m)).map(weaveOf).filter(Boolean).slice(-8), up = {}, down = new Set();
    for (const w of lines) for (const x of w.moods) { const id = feelingId(x.name); if (!id) continue; if (x.delta > 0) up[id] = (up[id] ?? 0) + 1; else down.add(id); }
    return Object.keys(up).filter(id => up[id] >= 4 && !down.has(id) && (st.moods?.[id] ?? 0) >= 41 && !st.pins?.[id] && BY_ID[id]).map(id => BY_ID[id].label.split('/')[0].trim().toLowerCase());
}
// The story dial turns clashes off when Calm and up to often when Volatile or wilder.
const clashFor = (set, dial) => dial === 0 ? 'off' : dial >= 3 ? 'often' : set;
export function listedFeelings(st) {
    const ids = new Set([...(st.loadout ?? []), ...Object.keys(st.moods ?? {}).filter(id => st.moods[id] > 0)]);
    return [...ids].map(id => BY_ID[id]).filter(m => m && analysed(m)).map(m => m.label.split('/')[0].trim().toLowerCase());
}
// ---- Skills ----
// Who can have skills in this reply: the character, your character and the cast in the scene.
// Someone's Mind settings at mild or above, for a mind-reading skill to notice (strongest first).
const mindOf = st => Object.entries(st?.moods ?? {}).filter(([id, v]) => v >= 21 && BY_ID[id] && sectionOf(BY_ID[id]) === 'psyche')
    .map(([id, v]) => { const m = BY_ID[id]; return { id, label: m.label, words: m.words, v, side: m.light && m.dark ? (st.psyLean?.[id] === 'light' ? 'light' : 'dark') : '' }; }).sort((a, b) => b.v - a.v);
function skillPeople(ch, state, mine) {
    return [{ name: shortName(ch?.name ?? ''), st: state }, { name: shortName(playerName()), st: mine },
        ...getCast(ch).filter(p => p.inScene && isFull(p)).map(p => ({ name: shortName(p.name), st: p.state }))].filter(p => p.st?.enabled);
}
// What's happening, as tokens a skill's `when` can match: feel:<mood category> and mind for anyone in the scene
// at mild or above, cat:<fact category> and fact:<id> for facts and settings, dyn:<group> for the dynamic, and
// seems / power when the newest hidden line read the player's feelings or a shift in control.
// The Skills tab's lit list for one person, with the character and you sorted out by who is doing what (sideLit).
export function panelLit(ch, state, who = '') {
    const { scene, usedList } = skillScene(ch, liveChat()), cx = panelSkillContext(ch), lit = (st, name = '') => litSkills(st, scene, usedBy(usedList, name), 5, cx);
    const hisName = shortName(ch?.name ?? ''), myName = shortName(playerName());
    if (!['char', 'user'].includes(who)) return lit(state);
    // 5.1.42: the live view on 5 (what the note reads), so the tab and the note light the same skills.
    const his = who === 'char' ? state : liveState('char', ch) ?? getState(ch), mine = who === 'user' ? state : liveState('user', ch) ?? getUserState();
    if (!his?.enabled || !mine?.enabled) return lit(state, who === 'char' ? hisName : myName);
    const folk = [{ lit: lit(his, hisName), moods: his.moods ?? {} }, { lit: lit(mine, myName), moods: mine.moods ?? {} }];
    sideLit(folk);
    return folk[who === 'char' ? 0 : 1].lit;
}
// The same, for the Skills tab: from the saved states and the dynamic the last note worked out.
export const panelSkillContext = (ch, history = liveChat()) => skillContext(ch, history, [liveState('char', ch, history) ?? getState(ch), liveState('user', ch, history) ?? getUserState(), getStoryState(ch), ...getCast(ch).filter(p => p.inScene).map(p => p.state)], { dynamic: { group: lastDynamic.get(ch?.avatar) ?? '' } });
const HEAT_NOW = ['horny', 'heated', 'desperate_for_it'];
const PUBLIC_PLACES = ['public', 'party', 'bar_club', 'jazz_club', 'fancy_restaurant', 'late_night_diner', 'dance_hall', 'movie_theatre', 'country_club', 'shopping_mall', 'lecture_hall', 'high_school', 'at_work', 'corporate_office', 'hospital_ward', 'police_station', 'funeral', 'graveside', 'internet_cafe', 'laundromat', 'art_gallery', 'bookshop', 'drive_in', 'train', 'parking_lot'];
function skillContext(ch, history, states, bd) {
    const out = new Set(), newest = [...(history ?? [])].reverse().find(m => !sysMsg(m) && writes(ch)(m)), w = newest ? weaveOf(newest) : null;
    if (w?.seems?.length) out.add('seems');
    if (w?.hasPower) out.add('power');
    if (bd?.dynamic?.group) out.add(`dyn:${bd.dynamic.group}`);
    if (bd?.dynamic?.group === 'heat') out.add('heat');
    for (const st of states) {
        if (!st?.enabled) continue;
        for (const [id, v] of Object.entries(st.moods ?? {})) {
            const m = BY_ID[id]; if (!m || !(v >= 21)) continue;
            const where = sectionOf(m);
            // 2.3.1: bed skills come up from context only while things are actually heated, not from a lingering want.
            if (HEAT_NOW.includes(id) && v >= 41) out.add('heat?');
            if (where === 'psyche') out.add('mind');
            // 2.3.1: a feeling lights skills from context only once it's clear (second moon), not a passing trace.
            else if (m.kind === 'mood' && where === 'mood') { if (v >= 41) out.add(`feel:${m.category}`); }
            else if (m.kind === 'state') { out.add(`cat:${m.category}`); out.add(`fact:${id}`); }
            else out.add(`fact:${id}`);
        }
    }
    // 2.3.3: in a public place (a bar, a party, a restaurant) wanting someone isn't enough; only a heat dynamic is.
    if (out.has('heat?') && !PUBLIC_PLACES.some(id => out.has(`fact:${id}`))) out.add('heat');
    out.delete('heat?');
    return out;
}
// What calls for a skill: your latest message and the character's last reply (or more, by the Look back setting),
// plus whatever the newest reply's hidden line says was used. Read from the chat each time, so swipes undo it.
export function skillScene(ch, history = liveChat()) {
    const chat = (history ?? []).filter(m => !sysMsg(m)), mine = writes(ch);
    const lastUser = [...chat].reverse().find(m => m.is_user), replies = chat.filter(m => mine(m));
    const scene = [lastUser, ...replies.slice(-settings().skillLookback)].filter(Boolean).map(m => inStory(stripWeave(m.mes))).join('\n');
    const newest = replies.at(-1), usedList = newest ? weaveOf(newest)?.used ?? [] : [], used = usedList.join(', ');
    return { scene, used, usedList };
}
