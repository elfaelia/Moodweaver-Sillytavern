// Moodweaver 5: the world for this chat, folded from the reports still in it (engine/v5/fold.js).
// Memoised by the chat's stamp; a new reply folds only itself, from the nearest checkpoint, so a long chat stays fast
// on a phone. A swipe, edit or delete changes the messages' keys, and folding restarts from the last checkpoint
// before the change.
import { ctx, KEY } from '../state.js';
import { members, playerName, target } from '../chat.js';
import { keysOf, liveChat, weaveOf, writes } from '../replies.js';
import { parseBoard, replyHours, skipIn, factId } from '../../engine/board.js';
import { REPLY_HOURS } from '../../engine/moodpace.js';
import { chatStamp, sysMsg } from '../../engine/util.js';
import { msgKey } from '../../engine/rewind.js';
import { stripWeave } from '../../engine/weave.js';
import { EXPLICIT_WORDS, publicScene } from '../../engine/scene-words.js';
import { cloneWorld, feelMap, freshWorld, seedWorld, stepWorld, touches } from '../../engine/v5/fold.js';
import { actsIn, easesBody, calms } from '../../engine/resolve.js';
import { factStep } from '../../engine/weave.js';
import { getCast, getState, getUserState } from '../chat.js';
import { herFeelings } from '../../engine/v5/herfeel.js';
import { sameName } from '../../engine/report.js';
import { heaviestGroup, standingStrain } from '../../engine/stress.js';
import { ROLE_BY_ID } from '../../data/catalogue/roles.js';
import { bondData } from '../replies.js';
import { pressureFrom } from '../../engine/pressure.js';
import { inStory } from '../../engine/ooc.js';
import { feelingId } from '../../engine/board.js';
import { settings, settingsFor } from '../settings.js';
import { getStoryState } from '../chat.js';
import { dialEffects } from '../../engine/dials.js';
import { rawState, rawUser, v5Meta } from './engine.js';
import { DICE_KEY } from '../../engine/v5/dice.js';
import { BY_ID, analysed } from '../../data/catalogue.js';
import { secretList } from '../../engine/secrets.js';
const HURT_CAT = new Set(['sad', 'scared', 'angry', 'cold', 'cruel']);
const tempOf = st => { const t = st?.moods ?? {}, on = id => (t[id] ?? 0) >= 41; return on('volatile') || on('impulsive') ? 1.15 : on('even_tempered') || on('reserved') || on('cold_blooded') ? 0.85 : 1; };
const HEALTH_PAIN = [[/\b(chronic pain|bad back|back pain|arthritis|rheumatism|old (?:war )?(?:wound|injury)|bad (?:knee|leg|hip|shoulder)|shrapnel|sciatica)\b/i, 'chronic_pain'], [/\bmigraines?\b/i, 'migraine'], [/\blimp/i, 'limping']];
// Whether a reply comes near a secret: two of its longer words (one for a short secret), or marriage words for an affair.
const STOP5 = new Set(['about', 'their', 'there', 'which', 'while', 'would', 'never', 'other', 'after', 'being', 'knows', 'secret']);
function nearSecret(secret, text) {
    const ws = [...new Set((String(secret).toLowerCase().match(/[a-z]{5,}/g) ?? []).filter(w => !STOP5.has(w)))], t = String(text).toLowerCase();
    if (/\b(affair|married|wife|husband|cheat)/.test(secret.toLowerCase()) && /\b(wife|husband|married|marriage|wedding ring|affair)\b/.test(t)) return true;
    const hit = ws.filter(w => new RegExp(`\\b${w}`).test(t)).length;
    return ws.length ? hit >= Math.min(2, ws.length) : false;
}

const CHECK_EVERY = 25;
// 5.1.1: copying the whole world is most of a cold fold on a long chat, and swipes and edits are nearly always near the
// end, so older stretches keep one checkpoint every CHECK_OLD messages and only the last CHECK_NEAR keep every 25.
const CHECK_OLD = 100, CHECK_NEAR = 100;
const checkAt = (i, len) => i % (i >= len - CHECK_NEAR ? CHECK_EVERY : CHECK_OLD) === 0;
const hash = s => { let h = 2166136261; const t = String(s ?? ''); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const memo = new Map(); // chatId -> { stamp, keys, checks: Map(i -> world), world, track: Map(i -> record) }

// Where the chat stood when it moved to version 5, taken once per character from the classic engine's saved state
// (read, never written). A chat that starts on version 5 takes it from the start.
export function baseFor(ch = target()) {
    const m = v5Meta(); if (!m || !ch) return null;
    const key = `char:${ch.avatar}`;
    if (!m.base[key]) {
        const chat = liveChat(), st = rawState(key), me = rawUser();
        const cast = ctx().chatMetadata?.[KEY]?.cast?.[key] ?? [];
        const auto = id => st?.fromStory?.includes(id);
        // Where the classic engine stopped: just after the newest reply it read for this character. Replies after that
        // (and every reply of a chat that starts on version 5) are folded from their reports.
        const applied = new Set((ctx().chatMetadata?.[KEY]?.applied?.[key] ?? []).map(r => r.k));
        let at = 0; chat.forEach((x, i) => { if (x && !x.is_user && keysOf(x).some(k => applied.has(k))) at = i + 1; });
        m.base[key] = {
            at, when: Date.now(),
            people: [
                // Wants she set stay in her settings and are read live (never copied in here); the old engine's guessed wants
                // aren't carried over, since they were never established.
                { name: ch.name, role: 'char', moods: feelingsOnly(st?.moods), about: { ...(st?.about ?? {}) } },
                { name: playerName(), role: 'user', moods: feelingsOnly(me?.moods), about: { ...(me?.about ?? {}) } },
                ...cast.filter(p => p?.name).map(p => ({ name: p.name, role: 'cast', moods: feelingsOnly(p.state?.moods), about: { ...(p.state?.about ?? {}) } })),
            ],
            auto: Object.keys(st?.moods ?? {}).filter(auto),
        };
    }
    return m.base[key];
}
function feelingsOnly(moods = {}) {
    // Only feelings; traits, facts and settings stay where she saved them.
    return Object.fromEntries(Object.entries(moods ?? {}).filter(([id, v]) => v > 0 && FEELING(id)));
}
const FEELING = id => analysed(BY_ID[id]);

// How fast feelings move for this character (Pace: Slow burn to Volatile), as a multiplier on each step.
const PACE5 = { slow: 0.6, steady: 1, quick: 1.3, volatile: 1.6 };
const paceMul = ch => PACE5[ctx().chatMetadata?.[KEY]?.bond?.[`char:${ch?.avatar}`]?.pace] ?? 1;
// How long passing moods last: bond speed (slow burn lingers, volatile flares and goes) times the Passing moods dial.
const FADE5 = { slow: 1.5, steady: 1, quick: 0.7, volatile: 0.5 };
const fadeMul = ch => (FADE5[ctx().chatMetadata?.[KEY]?.bond?.[`char:${ch?.avatar}`]?.pace] ?? 1) * dialEffects(getStoryState(ch), { v5: true }).fade;

// The world for this chat as it stands for the next reply. ch: the focus character (whose base it starts from).
export function worldFor(ch = target(), chat = liveChat()) {
    if (!ch || !ctx().chatId) return freshWorld();
    const opp = settings().factOpposites !== false, tune = `${paceMul(ch)}|${fadeMul(ch)}|${opp}|${dialEffects(getStoryState(ch), { v5: true }).heal ?? 1}|${settings().rollHer !== false}|${settingsFor(ch).stress !== false}|${settingsFor(ch).youStress !== false}`, id = `${ctx().chatId}|${ch.avatar}`, stamp = `${chatStamp(chat)}|${editsStamp()}|${tune}|${chat.slice(-3).map(m => m?.extra?.[DICE_KEY]?.s ?? '').join(',')}`;
    const hit = memo.get(id);
    if (hit?.stamp === stamp) return hit.world;
    const base = baseFor(ch), names = { char: ch.name, player: playerName(), members: members().map(x => x.name), genders: { char: getState(ch)?.gender ?? '', player: getUserState()?.gender ?? '' } };
    const keys = chat.map(m => m ? `${msgKey(m)}|${hash(m.mes)}|${sysMsg(m) ? 's' : ''}|${m.extra?.[DICE_KEY]?.s ?? ''}` : '');
    // How far the cached fold still holds.
    let same = 0; if (hit) { const n = Math.min(hit.keys.length, keys.length); while (same < n && hit.keys[same] === keys[same]) same++; }
    let start = -1, W = null;
    // A change of bond speed or how long moods last refolds from the start.
    if (hit && hit.baseAt === base.at && hit.tune === tune) for (const [i, w] of hit.checks) if (i < same && i > start) { start = i; W = w; }
    const reuse = hit && hit.baseAt === base.at && hit.tune === tune;
    const checks = new Map(reuse ? [...hit.checks].filter(([i]) => i <= start) : []);
    // What each of the focus character's replies weighed on them (stress), worked out as the reply is folded, with the
    // feelings they had right then. Kept beside the fold, not in it, so checkpoints stay small.
    const track = new Map(reuse ? [...(hit.track ?? [])].filter(([i]) => i <= start) : []);
    const saved = getState(ch), still = saved ? Object.fromEntries(Object.entries(saved.moods ?? {}).filter(([id, v]) => v > 0 && !FEELING(id))) : {};
    W = W ? cloneWorld(W) : seedWorld(freshWorld(), base.people, names);
    const edits = editsByPos(), pace = () => paceMul(ch), fadeNow = fadeMul(ch), healNow = dialEffects(getStoryState(ch), { v5: true }).heal ?? 1;
    let prevBoard = null, prevUser = null, herSkip = 0, preSkip = null;
    const g = x => ['he', 'she'].includes(x) ? x : '';
    const actCtx = { char: { names: [ch.name], pro: g(names.genders.char) }, user: { names: [names.player], pro: g(names.genders.player) }, cast: getCast(ch).map(x => x?.name ?? '').filter(Boolean) };
    // The board before the first message folded (for hours) and the player's message before each reply.
    for (let i = start; i >= 0 && !prevBoard; i--) { const m = chat[i]; if (m && !m.is_user && !sysMsg(m)) prevBoard = parseBoard(m.mes); }
    // 5.1.30: resuming from a checkpoint that sits on her message: the next reply still reads it (skips, easing, pressure).
    for (let i = start; i >= 0; i--) { const m = chat[i]; if (!m || sysMsg(m)) continue; if (m.is_user) { prevUser = m; const k = Math.min(24 * 400, skipIn(m.mes)); herSkip = k >= HER_SKIP_MIN ? k : 0; } break; }
    const needsKnown = {};
    // Resuming from a checkpoint: the last needs reported before it (up to 40 messages back).
    for (let i = start; i >= 0 && i > start - 40; i--) { const m = chat[i]; if (!m || m.is_user || sysMsg(m) || !writes(ch)(m)) continue; for (const [id, v] of Object.entries(weaveOf(m)?.needs ?? {})) if (Number.isFinite(v) && !(id in needsKnown)) needsKnown[id] = { v, at: i }; }
    for (let i = start + 1; i < chat.length; i++) {
        const m = chat[i]; if (!m) continue;
        if (sysMsg(m)) { if (checkAt(i, chat.length)) checks.set(i, cloneWorld(W)); continue; }
        // 5.1.44: a skip in her message ("two weeks later") is lived through at her message, so the note for the reply
        // that covers it already reads the time as passed (needs met, passing moods gone, wounds further along). The
        // reply then counts only time beyond it.
        if (m.is_user) { prevUser = m; herSkip = Math.min(24 * 400, skipIn(m.mes)); preSkip = herSkip >= HER_SKIP_MIN ? charMoods(W) : null; stepWorld(W, { pos: i, key: keys[i], user: true, who: names.player, hours: herSkip >= HER_SKIP_MIN ? herSkip : 0, fade: fadeNow, heal: healNow, text: stripWeave(m.mes) }, names, edits.get(i)); if (herSkip < HER_SKIP_MIN) herSkip = 0; }
        else {
            const board = parseBoard(m.mes), clockH = replyHours(prevBoard, board, REPLY_HOURS);
            const own0 = Math.min(24 * 400, skipIn(m.mes)), said = Math.max(own0, skipIn(prevUser?.mes ?? ''));
            // A board that leaps weeks with no word of a skip in her message or the reply is more likely a slip of the
            // date than a skip: it counts at most two weeks.
            const clock = said ? clockH : Math.min(clockH, 24 * 14);
            const total = Math.max(said, clock), hours = Math.max(0, total - (prevUser ? herSkip : 0));
            const own = members().length < 2 || writes(ch)(m) || members().some(x => writes(x)(m));
            const report = own && i >= base.at ? prepared(weaveOf(m)) : null;
            // A sore spot or fear of his that her message touched: what lands on him this reply lands harder.
            const sore = own && report ? soreHits(saved, inStory(stripWeave(prevUser?.mes ?? ''))) : [];
            // 5.1.36: only hurt lands harder (sad, scared, angry, cold, cruel feelings); a sore spot doesn't make him happier too.
            // 5.1.37: his temperament (volatile or impulsive land harder, even-tempered or reserved softer) and running on empty
            // (hungry or worn out: hurt and anger land a little harder) shape how feelings land on him.
            const temper = tempOf(saved), empty = Object.entries(needsKnown).some(([id, x]) => ['hunger', 'energy'].includes(id) && i - x.at <= 20 && x.v <= 30);
            // 5.1.40: desire builds at half speed in public unless the scene is plainly sexual (the classic rule, lost on 5),
            // and a turn-on this reply set off makes desire and closeness land a little harder (a turn-off, a little softer).
            const prose = stripWeave(m.mes ?? ''), pub = publicScene(prose, false) && !EXPLICIT_WORDS.test(prose);
            const sp = report?.sparked ?? [], spOn = sp.some(x => !x.off), spOff = !spOn && sp.some(x => x.off);
            const paceNow = (who, feel) => { if (!(who && sameName(who, ch.name))) return pace(); const cat = BY_ID[feelingId(feel ?? '') ?? '']?.category, hurt = HURT_CAT.has(cat);
                const warm = cat === 'desire' || cat === 'closeness';
                return (sore.length && hurt ? 1.3 : 1) * (empty && hurt ? 1.1 : 1) * (pub && cat === 'desire' ? 0.5 : 1) * (warm && spOn ? 1.25 : warm && spOff ? 0.8 : 1) * temper * pace(); };
            const mine = writes(ch)(m), before = mine ? preSkip ?? charMoods(W) : null;
            // 5.1.32: what the prose did about needs and the body (engine/resolve.js), for whoever it was done to: eating,
            // sleep, a bath, a rub, untying, a game. Rest, a rub or warmth eases only that person's aches.
            const acts = mine || members().length < 2 ? storyActs(stripWeave(m.mes), inStory(stripWeave(prevUser?.mes ?? '')), actCtx) : null;
            const ease = acts ? { char: easesBody(acts.char), user: easesBody(acts.user) } : false;
            stepWorld(W, { pos: i, key: keys[i], user: false, who: m.name, hours, report, acts, pace: paceNow, fade: fadeNow, heal: healNow, ease, herRolls: settings().rollHer !== false, opposites: opp, dice: m.extra?.[DICE_KEY] ?? null }, names, edits.get(i));
            // 5.1.36: needs last reported stay known for a while (a reply that doesn't list them isn't "all fine").
            if (mine && report?.needs) for (const [id, v] of Object.entries(report.needs)) if (Number.isFinite(v)) needsKnown[id] = { v, at: i };
            // Twenty messages on, an old report is too stale to count.
            const needsNow = Object.fromEntries(Object.entries(needsKnown).filter(([, x]) => i - x.at <= 20).map(([id, x]) => [id, x.v]));
            if (mine) { const rec = weighed(W, saved, still, m, prevUser, report, total, ch, acts, needsNow), drop = dropped(before, charMoods(W)); if (drop) rec.m = drop; track.set(i, rec); }
            prevBoard = board ?? prevBoard; prevUser = null; herSkip = 0; preSkip = null;
        }
        if (checkAt(i, chat.length)) checks.set(i, cloneWorld(W));
    }
    W.base = { at: base.at };
    memo.set(id, { stamp, tune, keys, checks, world: W, baseAt: base.at, track });
    if (memo.size > 6) memo.delete(memo.keys().next().value);
    return W;
}
// The focus character's stress records, by message position: { h: story hours, ss: standing strain, sw: its reasons,
// ps / pw: pressure from the player's message and why }. Same shape as the classic engine's applied records.
export function trackFor(ch = target(), chat = liveChat()) {
    worldFor(ch, chat);
    return memo.get(`${ctx().chatId}|${ch?.avatar}`)?.track ?? new Map();
}
// The focus character's feelings right now, and the strong ones a reply let go of (for Aftermath: was 41 or more,
// which is what "strongly" lands at in v5, and fell by 25 or more), in the classic applied records' shape
// { id: [before, after] }.
// 5.1.44: her skips this long or more are lived through at her message (shorter ones go with the reply as before).
const HER_SKIP_MIN = 8;
export const AFTER5 = { was: 41, drop: 25, still: 25 };
const charMoods = W => feelMap(Object.values(W.people).find(x => x.role === 'char')).moods ?? {};
function dropped(before, after) {
    const out = {};
    for (const [id, v] of Object.entries(before ?? {})) { const now = after[id] ?? 0; if (v >= AFTER5.was && now <= v - AFTER5.drop) out[id] = [v, now]; }
    return Object.keys(out).length ? out : null;
}
// One reply's weight on them, from who they were right then (their saved traits and Mind with the feelings they had).
function weighed(W, saved, still, m, prevUser, report, hours, ch = target(), acts = null, needsKnown = null) {
    const rec = { h: hours };
    // 5.1.32: real relief in the scene (held, a good cry, a night's sleep, a bath, a rub, a game, release) eases stress.
    const rc = acts ? calms(acts.char) : 0, ru = acts ? calms(acts.user) : 0;
    if (rc) rec.relief = rc; if (ru) rec.urelief = ru;
    if (!saved || settingsFor(ch).stress === false) return rec;
    const p = Object.values(W.people).find(x => x.role === 'char'), fm = feelMap(p);
    // 5.1.35: feelings aimed at someone (guilt at his wife, fear of her finding out) weigh too; they all were skipped.
    const st = { ...saved, moods: { ...still, ...fm.moods }, about: {} };
    let group = ''; try { group = heaviestGroup((bondData(ch)?.roles ?? []).map(r => ROLE_BY_ID[r.id]?.[4])); } catch { group = ''; }
    for (const [id, x] of Object.entries(p?.facts?.on ?? {})) if (!(st.moods[id] > 0)) st.moods[id] = x.v;
    for (const id of Object.keys(p?.facts?.off ?? {})) if (!saved.pins?.[id]) st.moods[id] = 0;
    // 5.1.37: health notes on his Profile (a bad back, migraines) weigh when the reply brings pain into it.
    const healthNote = String(saved.profile5?.health ?? ''), sayNow = `${stripWeave(m.mes)} ${stripWeave(prevUser?.mes ?? '')}`;
    if (healthNote && /\b(pain|ache|aching|sore|throb\w*|winc\w*|limp\w*|stiff)\b/i.test(sayNow)) for (const [re, id] of HEALTH_PAIN) if (re.test(healthNote) && !(st.moods[id] > 0)) st.moods[id] = 41;
    const needs = Object.entries(needsKnown ?? report?.needs ?? {}).filter(([, v]) => Number.isFinite(v)).map(([id, value]) => ({ id, value }));
    const said = stripWeave(prevUser?.mes ?? '');
    // 5.1.36: a secret he keeps (an affair too) weighs when the reply comes near it.
    const sayAll = `${stripWeave(m.mes)} ${said}`, kept = secretList(saved).map(x => ({ ...x, state: saved.secretSet?.[x.key]?.state ?? 'hidden' })).filter(x => nearSecret(x.text, sayAll));
    const ss = standingStrain(st, { text: sayAll, group, needs, secrets: kept });
    // 5.1.36: crossing a line (toeing the line) weighs on someone who holds it with guilt, or tells himself nothing happened.
    if (['guilty', 'torn', 'nothing', 'auto'].includes(saved.affairHold ?? 'auto') && (report?.lines ?? []).some(x => !x.who || sameName(x.who, ch.name))) {
        // 5.1.38: principles of faithfulness or faith on his Profile (vows, fidelity, church, sin) count as a conscience too.
        const vows = /\b(faithful|fidelity|vows?|marriage|adulter\w*|church|god|sin|commandments?|honou?r)\b/i.test(String(saved.profile5?.principles ?? ''));
        const guilty = (saved.affairHold ?? 'auto') !== 'auto' || vows || Object.keys(fm.moods ?? {}).some(id => /^(guilty|guilt_sick|ashamed|remorseful|contrite)$/.test(id));
        if (guilty) { ss.v = Math.min(6, Math.round((ss.v + 0.5) * 10) / 10); ss.why.push('crossing a line'); }
    }
    if (ss.v) { rec.ss = ss.v; rec.sw = ss.why.slice(0, 4); }
    // What he read in her, weighing on him too (seeing her hurt).
    const seen = (report?.herReadings ?? []).map(x => feelingId(x.feeling)).filter(Boolean);
    const ps = pressureFrom(st, inStory(said), seen, playerName());
    // Sore spots and fears she touched add their own strain (up to two, the strongest first).
    for (const w of soreHits(saved, inStory(said)).slice(0, 2)) { ps.v = Math.min(10, ps.v + 2 + 4 * Math.min(1, (w.value ?? 50) / 80)); ps.why.push(w.kind === 'fear' ? `a fear brushed (${w.text})` : `a sore spot (${w.text})`); }
    if (ps.v) { rec.ps = Math.round(ps.v * 10) / 10; rec.pw = ps.why; }
    // Her character, from what happened to her and what she wrote, never from his reading of her: what weighs on her
    // right then (pain and illness from her story facts, her Mind meeting the scene, pressing circumstances, feelings she
    // set) and the feelings her own words plainly name.
    const me = getUserState();
    if (me?.enabled && settingsFor(ch).youStress !== false) {
        const q = Object.values(W.people).find(x => x.role === 'user'), her = inStory(said);
        const ust = { ...me, moods: { ...herBase(me) } };
        for (const f of Object.values(q?.feel ?? {})) if ((f.src === 'you' || f.src === 'read') && f.id && f.v > 0) ust.moods[f.id] = Math.max(ust.moods[f.id] ?? 0, f.v);
        for (const id of q?.facts?.story?.ids ?? []) if (!(ust.moods[id] > 0)) ust.moods[id] = 60;
        const us = standingStrain(ust, { text: `${her} ${stripWeave(m.mes)}`, group, needs: [] });
        rec.u = { ss: us.v, sw: us.why.slice(0, 4), ...(rec.urelief ? { relief: rec.urelief } : {}), rose: herFeelings(her, { other: herOther(ch), self: playerName(), names: [ch?.name ?? '', ...getCast(ch).map(x => x?.name ?? '')] }) };
    }
    return rec;
}
// His pronoun when it differs from hers, so "he" in her message is him (5.1.30).
const herOther = ch => { const hisG = getState(ch)?.gender, herG = getUserState()?.gender; return ['he', 'she'].includes(hisG) && hisG !== herG ? hisG : ''; };
// Her saved values that aren't feelings, worked out once per save (the fold weighs every reply with them).
const herBases = new WeakMap();
function herBase(me) {
    const hit = herBases.get(me); if (hit?.rev === (me.revision ?? 0)) return hit.moods;
    const moods = Object.fromEntries(Object.entries(me.moods ?? {}).filter(([id, v]) => v > 0 && !FEELING(id)));
    herBases.set(me, { rev: me.revision ?? 0, moods }); return moods;
}
// His sore spots (hot buttons) and fears that a text touches, strongest first.
export function soreHits(st, text) {
    if (!text) return [];
    return (st?.wants ?? []).filter(w => w?.text && !w.done && (w.kind === 'button' || w.kind === 'fear') && touches(w.text, text)).sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
}
// The story's acts in a reply and the player's message before it, for the focus character and her character.
function storyActs(reply, said, c) {
    const a = actsIn(reply, c), b = said ? actsIn(said, { ...c, first: true }) : { char: [], user: [] };
    return { char: [...a.char, ...b.char], user: [...a.user, ...b.user] };
}
// 5.1.32: words that end facts rather than name them: "dry" ends wet, "dressed" ends undressed, "fed" ends hungry.
const ANTONYM = {
    dry: ['wet', 'soaked', 'wet_hair'], dried: ['wet', 'soaked', 'wet_hair'], 'dried off': ['wet', 'soaked', 'wet_hair'], 'towelled off': ['wet', 'soaked', 'wet_hair'], dressed: ['undressed', 'half_dressed', 'in_a_towel'], clothed: ['undressed', 'half_dressed'],
    sober: ['tipsy', 'drunk', 'high', 'stoned'], fed: ['hungry', 'starving'], full: ['hungry', 'starving'], 'well fed': ['hungry', 'starving'], ate: ['hungry', 'starving'],
    clean: ['dirty', 'sweaty', 'smells_of_sex', 'sticky_with_come', 'blood_spattered'], washed: ['dirty', 'sweaty', 'smells_of_sex', 'sticky_with_come', 'blood_spattered'], bathed: ['dirty', 'sweaty', 'smells_of_sex', 'sticky_with_come', 'blood_spattered'],
    warm: ['cold'], 'warmed up': ['cold'], cool: ['hot'], untied: ['restrained', 'tied_to_the_bed', 'handcuffed', 'pinned'], free: ['restrained', 'tied_to_the_bed', 'handcuffed'], unbound: ['restrained', 'tied_to_the_bed'],
    uncuffed: ['handcuffed'], ungagged: ['gagged'], unarmed: ['armed_now'], rested: ['up_all_night'], 'slept': ['up_all_night'], 'not bleeding': ['bleeding'], hydrated: ['thirsty', 'dehydrated'],
};
const antonymOf = name => ANTONYM[String(name ?? '').toLowerCase().replace(/[.!]+$/, '').trim()] ?? null;
// The parts of a report the fold reads, with facts matched to the catalogue.
function prepared(w) {
    if (!w) return null;
    const facts = [];
    for (const x of w.facts ?? []) { const anti = antonymOf(x.name); if (anti) { for (const id of anti) facts.push({ id, off: true }); continue; } const id = factId(x.name, false, true); if (id) facts.push({ id, off: x.off }); }
    let youIds = null, youOff = [];
    if (Array.isArray(w.you)) { youIds = [];
        for (const raw of w.you) { const x = factStep(raw), anti = antonymOf(x.name); if (anti) { youOff.push(...anti); continue; } const id = factId(x.name, false, true); if (!id) continue; if (x.off) youOff.push(id); else youIds.push(id); } }
    return { ...w, facts, youIds, youOff };
}
// The player's own edits, by the position she made them at (stored with the chat's version 5 data).
function editsByPos() {
    const out = new Map(), m = v5Meta(false);
    for (const e of m?.edits ?? []) { const at = Math.max(0, Math.min(e.at ?? 0, (liveChat().length || 1) - 1)); const x = out.get(at) ?? { feel: [] }; x.feel.push(e); out.set(at, x); }
    return out;
}
const editsStamp = () => { const m = v5Meta(false); return `${m?.edits?.length ?? 0}|${m?.rev ?? 0}`; };
export const forgetWorlds = () => memo.clear();
