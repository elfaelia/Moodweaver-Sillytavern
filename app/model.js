// 4.1 systems: the data layer the new pages read. Every function here is read-only (reading never writes) and is
// memoised on the chat's fingerprint where it replays the chat. Actions at the bottom change state, save the chat
// and update the note; they return nothing, and the page redraws only the part it changed.
//   who: 'char' | 'user' | a cast id.
//   Numbers are 0-100 unless a field says otherwise (relationship dials run -100..100, fear 0..100).
// Text here is short and plain: names of things, never commentary.
import { BY_ID, sectionOf } from '../data/catalogue.js';
import { computeBond, paceOf } from '../engine/bond.js';
import { computeSides, DIALS, DIAL_LABELS } from '../engine/sides.js';
import { feelingId } from '../engine/board.js';
import { chatStamp, clamp, shortName, sysMsg } from '../engine/util.js';
import { pointDiff } from '../engine/storylog.js';
import { RELATIONSHIP_BY_ID, SHARED_BY_ID } from '../engine/relationships.js';
import { ctx, KEY, run } from './state.js';
import { settings } from './settings.js';
import { getCast, getState, getUserState, persist, playerName } from './chat.js';
import { bondAxes, bondData, bondList, editBond, liveChat, secretsNow, stressNow, weaveOf, writes } from './replies.js';
import { clocksNow, cyclesNow, pointsNow, shelfNow, stringsNow } from './story-threads.js';
import { dynamicsSeen, storyLog } from './storylog.js';
import { syncPrompt } from './note.js';
import { readingLine, readingsNow, rulesFor } from '../engine/readings.js';
import { webNow } from './web.js';
import { edgeWords, nodeKey } from '../engine/web.js';
import { loreFor, loreKey } from './lore.js';

const lab = id => String(BY_ID[id]?.label ?? id).split('/')[0].trim();
const isFeeling = id => BY_ID[id]?.kind === 'mood' && sectionOf(BY_ID[id]) === 'mood';
const isTrait = id => BY_ID[id] && sectionOf(BY_ID[id]) === 'trait';
const short = (t, n = 80) => { const s = String(t ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}\u2026` : s; };
const modelMeta = () => { const m = ctx().chatMetadata?.[KEY]; if (!m) return null; m.model ??= {}; return m.model; };
const readModel = () => ctx().chatMetadata?.[KEY]?.model ?? {};

// One memo per function, keyed on the chat's fingerprint plus whatever else it depends on.
const memos = new Map();
const memo = (name, key, make) => { const hit = memos.get(name); if (hit && hit.key === key) return hit.v; const v = make(); memos.set(name, { key, v }); return v; };
const stamp = (ch, chat, extra = '') => `${ch?.avatar}|${chatStamp(chat)}|${extra}`;
// The model's own edits (answers, kept changes) change results without changing the chat.
// 4.0.7: things the player removed (the x on a turning point, an expectation, a belief...), so they stop going to
// Claude without undoing any reply. model.gone[token] = { text, at }: hidden until the story brings it up again in a
// reply after it was removed (a newer pos). Every removable item carries its own token in .forget.
const goneOf = () => readModel().gone ?? {};
const kept = (list, at = x => x.pos) => { const g = goneOf(); return list.filter(x => { const e = x.forget && g[x.forget]; return !e || (at(x) ?? -1) > e.at; }); };
// 4.3.1: pins (her ask: keep sending something even when it isn't in play). model.pins[token] = { text, at }: a pinned
// item goes to Claude every reply, past the in-play filters. Same tokens as the x (item.forget).
const pinsOf = () => readModel().pins ?? {};
export const isPinned = token => Boolean(token && pinsOf()[token]);
export const pinned = () => Object.entries(pinsOf()).map(([token, e]) => ({ token, text: e.text }));
export async function pin(ch, token, text = '') {
    const m = modelMeta(); if (!m || !token) return;
    (m.pins ??= {})[token] = { text: short(text, 90), at: ctx().chat?.length ?? 0 }; m.rev = (m.rev ?? 0) + 1;
    await saved(null);
}
export async function unpin(ch, token) {
    const m = modelMeta(); if (!m?.pins?.[token]) return;
    delete m.pins[token]; m.rev = (m.rev ?? 0) + 1;
    await saved(null);
}
// 4.3.1: the note's ledger, for the Note page: what this reply's note sent from these systems and what it left out, and
// why. Rebuilt with every note. { at, sent: [{ kind, text }], left: [{ kind, text, why, token }] }.
let ledger = { at: -1, sent: [], left: [] };
export const noteLedger = () => ledger;
export const ledgerAdd = (part, item) => { (ledger[part] ??= []).push(item); };
export const resetLedger = (at = -1) => { ledger = { at, sent: [], left: [] }; };
const modelStamp = () => { const m = readModel(); return JSON.stringify([m.answers ?? {}, m.changes ?? {}, m.possible ?? {}]).length + ':' + (m.rev ?? 0); };

export function holderState(ch, who = 'char') {
    if (who === 'char') return getState(ch);
    if (who === 'user') return getUserState();
    return getCast(ch).find(p => p.id === who)?.state ?? null;
}
const holderName = (ch, who) => who === 'char' ? ch?.name ?? '' : who === 'user' ? playerName() : getCast(ch).find(p => p.id === who)?.name ?? '';

// Each own reply's hidden line, once per chat version: [{ pos, w, row }] oldest first (row = its Story log row).
function replies(ch, chat) {
    return memo('replies', stamp(ch, chat), () => {
        const mine = writes(ch), log = new Map(storyLog(ch, chat).map(r => [r.pos, r])), out = [];
        (chat ?? []).forEach((m, pos) => { if (!mine(m) || sysMsg(m)) return; const w = weaveOf(m); if (w) out.push({ pos, w, row: log.get(pos) ?? null }); });
        return out;
    });
}
// The reason a reply gives for itself: its biggest event that isn't a bare feeling change, else its opening words.
const reasonOf = r => { const e = (r?.row?.events ?? []).find(x => !['feeling', 'you', 'bond', 'dial', 'power', 'expects', 'unresolved', 'resolved', 'face', 'motive', 'self', 'offscreen', 'belief'].includes(x.k)); return short(e?.text || r?.w?.remember || r?.row?.said || '', 70); };
const nameHit = (a, b) => { const x = String(a ?? '').toLowerCase().split(/\s+/)[0], y = String(b ?? '').toLowerCase().split(/\s+/)[0]; return x.length >= 2 && x === y; };

// ---- Person \u203a Now ----
// feelings(ch, who): [{ id, label, value, settles, why, at, layer }] strongest first.
//   reaction: of the moment; fades toward where it settles. unresolved: stays until something resolves it (4.1 hidden
//   line). sentiment: built up over many replies, holds. disposition: a core trait that makes some feelings likelier.
export function feelings(ch, who = 'char', chat = liveChat()) {
    const st = holderState(ch, who); if (!ch || !st) return [];
    return memo(`feelings:${who}`, stamp(ch, chat, `${st.revision ?? 0}|${modelStamp()}`), () => {
        const list = replies(ch, chat), name = holderName(ch, who), last = new Map(), ups = new Map(), about = new Map();
        const note = (id, r, a = '') => { if (!id) return; if (!last.has(id)) last.set(id, r); ups.set(id, (ups.get(id) ?? 0) + 1); if (a && !about.has(id)) about.set(id, a); };
        for (const r of [...list].reverse().slice(0, 60)) {
            const w = r.w;
            if (who === 'char') for (const x of w.moods ?? []) { if (x.delta > 0) note(feelingId(x.name), r, x.about); }
            else if (who === 'user') for (const s of [...(w.seems ?? []), ...(w.you ?? [])]) note(feelingId(String(s).replace(/\s*[+-]\s*\d+$/, '')), r);
            else for (const c of w.cast ?? []) if (nameHit(c.name, name)) for (const it of c.items) if (it.delta > 0) note(feelingId(it.name), r);
        }
        const unresolved = unresolvedOf(ch, who), base = settings().baselines?.[who === 'char' ? `char:${ch.avatar}` : who === 'user' ? `user:${playerName()}` : `cast:${who}`]?.moods ?? {};
        const fades = st.moodFade !== false, out = [];
        for (const [id, v] of Object.entries(st.moods ?? {})) {
            if (!(v > 0) || !isFeeling(id)) continue;
            const r = last.get(id), u = unresolved.find(x => x.id === id);
            const layer = u ? 'unresolved' : (ups.get(id) ?? 0) >= 3 && v >= 41 ? 'sentiment' : 'reaction';
            const settles = st.pins?.[id] || layer !== 'reaction' || !fades ? v : clamp(Math.round(base[id] ?? 0));
            const why = st.causes?.[id] || u?.why || (r ? reasonOf(r) : '') || null;
            out.push({ id, label: lab(id), value: Math.round(v), settles, why: why ? short(why, 80) : null, at: r?.pos ?? null, layer, about: about.get(id) || u?.at || null });
        }
        for (const id of st.core ?? []) if (isTrait(id) && (st.moods?.[id] ?? 0) > 0) out.push({ id, label: lab(id), value: Math.round(st.moods[id]), settles: Math.round(st.moods[id]), why: 'core trait', at: null, layer: 'disposition', about: null });
        // Feelings first, strongest first; the standing tendencies (dispositions) after them.
        return out.sort((a, b) => (a.layer === 'disposition') - (b.layer === 'disposition') || b.value - a.value);
    });
}
// Unresolved feelings (4.1 hidden line `unresolved` / `resolved`), newest record wins, while the chat still has them.
export function unresolvedOf(ch, who = 'char', chat = liveChat()) {
    return kept(unresolvedAll(ch, who, chat));
}
function unresolvedAll(ch, who, chat) {
    return memo(`unres:${who}`, stamp(ch, chat), () => {
        const open = new Map(), name = holderName(ch, who), u = playerName();
        for (const r of replies(ch, chat)) {
            for (const x of r.w.unresolved ?? []) {
                const mine = who === 'char' ? !x.who || nameHit(x.who, ch.name) : who === 'user' ? nameHit(x.who, u) : nameHit(x.who, name);
                const id = feelingId(x.feeling), key = `${id}|${(x.at || '').toLowerCase()}`; if (mine && id) open.set(key, { id, at: x.at || '', why: x.why || reasonOf(r), pos: r.pos, forget: `unres|${who}|${key}` });
            }
            for (const x of r.w.resolved ?? []) {
                const mine = who === 'char' ? !x.who || nameHit(x.who, ch.name) : who === 'user' ? nameHit(x.who, u) : nameHit(x.who, name);
                const id = feelingId(x.feeling); if (!mine || !id) continue;
                for (const k of [...open.keys()]) if (k.startsWith(`${id}|`) && (!x.at || k.endsWith(`|${x.at.toLowerCase()}`))) open.delete(k);
            }
        }
        return [...open.values()];
    });
}
// faces(ch, who): [{ to, shows: [label..], feels }] for the people present, newest reported face per person.
export function faces(ch, who = 'char', chat = liveChat()) {
    if (!ch) return [];
    return memo(`faces:${who}`, stamp(ch, chat), () => {
        const name = holderName(ch, who), present = presentNames(ch).filter(n => !nameHit(n, name)), seen = new Map();
        for (const r of [...replies(ch, chat)].reverse().slice(0, 30)) for (const f of r.w.faces ?? []) {
            const mine = who === 'char' ? !f.who || nameHit(f.who, ch.name) : nameHit(f.who, name);
            if (mine && f.to && !seen.has(f.to.toLowerCase())) seen.set(f.to.toLowerCase(), f);
        }
        const strongest = feelings(ch, who, chat).find(x => x.layer !== 'disposition') ?? null;
        const toward = to => feelings(ch, who, chat).find(x => x.about && nameHit(x.about, to) && x.layer !== 'disposition') ?? strongest;
        const mask = (holderState(ch, who)?.mask?.ids ?? []).map(lab).map(s => s.toLowerCase()).slice(0, 2);
        return present.map(to => {
            const f = [...seen.values()].find(x => nameHit(x.to, to));
            const shows = f?.shows?.length ? f.shows.slice(0, 2) : mask;
            return { to, shows, feels: toward(to)?.label?.toLowerCase() ?? null };
        }).filter(x => x.shows.length || x.feels);
    });
}
function presentNames(ch) {
    const out = [ch.name, playerName()];
    for (const p of getCast(ch)) if (p.inScene) out.push(p.name);
    return out;
}

// ---- Person \u203a Who ----
// selfImage(ch, who): { quote } their own words about themselves (4.1 hidden line `self`), newest.
export function selfImage(ch, who = 'char', chat = liveChat()) {
    const name = holderName(ch, who);
    for (const r of [...replies(ch, chat)].reverse()) for (const s of r.w.self ?? []) if (who === 'char' ? !s.who || nameHit(s.who, ch.name) : nameHit(s.who, name)) {
        const item = { quote: s.text, pos: r.pos, forget: `self|${who}|${s.text.toLowerCase().slice(0, 40)}` };
        if (kept([item]).length) return item;
    }
    return { quote: null };
}
// readings(ch, who): Moodweaver's reading of this person. Never certain: each carries how sure it is, and your answer.
//   Built from what keeps repeating (how they handle pressure, what runs underneath, feelings that built up) and from
//   the hidden line's `reading` reports. "no" drops it from the note; "partly" softens it there; "yes" firms it.
export function readings(ch, who = 'char', chat = liveChat()) {
    if (!ch) return [];
    return memo(`readings:${who}`, stamp(ch, chat, modelStamp()), () => {
        const answers = readModel().answers ?? {}, out = [], add = (id, text, weight) => { if (text && !out.some(x => x.id === id)) out.push({ id, text: short(text, 90), confidence: weight >= 3 ? 'likely' : weight >= 1.5 ? 'possible' : 'some truth', answer: answers[id] ?? null, weight }); };
        const cyc = who === 'char' || who === 'user' ? cyclesNow(ch, chat)?.[who === 'char' ? 'c' : 'u'] : null;
        const RESP = { fight: 'Meets pressure head on and pushes back', flight: 'Gets away from pressure when it builds', freeze: 'Goes still and quiet under pressure', fawn: 'Smooths things over to keep the peace' };
        if (cyc?.on && RESP[cyc.response]) add(`cycle:${who}:${cyc.response}`, RESP[cyc.response], cyc.cycles >= 20 ? 3 : cyc.cycles >= 6 ? 2 : 1);
        if (who === 'char') for (const d of dynamicsSeen(ch, chat).filter(x => x.state === 'underlying').slice(0, 1)) add(`under:${d.name}`, `Underneath: ${d.name.toLowerCase()}`, d.spread >= 0.5 ? 3 : 2);
        for (const f of feelings(ch, who, chat).filter(x => x.layer === 'sentiment').slice(0, 2)) add(`sent:${who}:${f.id}`, `Has been ${f.label.toLowerCase()}${f.about ? ` about ${f.about}` : ''} for a while`, f.value >= 61 ? 2 : 1);
        for (const r of [...replies(ch, chat)].reverse().slice(0, 40)) for (const x of r.w.readings ?? []) {
            const name = holderName(ch, who);
            if (who === 'char' ? !x.who || nameHit(x.who, ch.name) : nameHit(x.who, name)) add(`said:${x.text.toLowerCase().slice(0, 40)}`, x.text, x.sure === 'likely' ? 3 : x.sure === 'possible' ? 2 : 1);
        }
        // Your "no" stays visible (so you can change it) but sinks to the bottom.
        return out.sort((a, b) => (a.answer === 'no') - (b.answer === 'no') || b.weight - a.weight).slice(0, 6).map(({ weight, ...x }) => x);
    });
}
// motives(ch, who): 1 to 4 motives, none winning: [{ id, label, strength, against: [ids] }].
export function motives(ch, who = 'char', chat = liveChat()) {
    const st = holderState(ch, who); if (!ch || !st) return [];
    return memo(`motives:${who}`, stamp(ch, chat, `${st.revision ?? 0}`), () => {
        const out = [], name = holderName(ch, who);
        const seen = new Map();
        for (const r of [...replies(ch, chat)].reverse().slice(0, 40)) for (const m of r.w.motives ?? []) {
            const mine = who === 'char' ? !m.who || nameHit(m.who, ch.name) : nameHit(m.who, name), k = m.label.toLowerCase();
            if (mine && !seen.has(k)) seen.set(k, { ...m, at: r.pos });
        }
        for (const [k, m] of seen) if (m.strength > 0) out.push({ id: `m:${k}`, label: m.label, strength: m.strength, againstText: m.against ?? [] });
        for (const w of (st.wants ?? []).filter(x => !x.done && x.value > 0).sort((a, b) => b.value - a.value)) if (out.length < 4 && !out.some(x => x.label.toLowerCase() === w.text.toLowerCase())) out.push({ id: `w:${w.id}`, label: w.text, strength: w.value, againstText: [] });
        const fear = whoRows(ch, who, chat).fears; if (fear && out.length < 4) out.push({ id: `f:${fear.toLowerCase()}`, label: fear, strength: 50, againstText: [] });
        const list = out.slice(0, 4);
        return list.map(m => ({ id: m.id, label: short(m.label, 60), strength: clamp(Math.round(m.strength)), against: m.againstText.map(t => list.filter(o => o !== m).map(o => [o, shared(t, o.label)]).filter(([, k]) => k > 0).sort((a, b) => b[1] - a[1])[0]?.[0]?.id).filter(Boolean) }))
            .map((m, _, all) => ({ ...m, against: [...new Set([...m.against, ...all.filter(o => o.against.includes(m.id)).map(o => o.id)])] }));
    });
}
// "Against" points at the motive sharing the most content words with it (by first four letters: keep/keeping).
const stems = t => new Set((String(t).toLowerCase().match(/[a-z']{4,}/g) ?? []).filter(x => !['their', 'with', 'from', 'that', 'this'].includes(x)).map(x => x.slice(0, 4)));
const shared = (a, b) => { const y = stems(b); return [...stems(a)].filter(w => y.has(w)).length; };
// whoRows(ch, who): { wantsNow, fears, values } short text each.
export function whoRows(ch, who = 'char', chat = liveChat()) {
    const st = holderState(ch, who); if (!ch || !st) return { wantsNow: null, fears: null, values: null };
    const want = (st.wants ?? []).filter(w => !w.done && w.value > 0).sort((a, b) => b.value - a.value)[0]?.text ?? null;
    let fear = null;
    if (who === 'char') for (const r of [...replies(ch, chat)].reverse().slice(0, 30)) if (r.w.fears?.length) { fear = r.w.fears[0]; break; }
    const values = (st.beliefs ?? []).map(lab).map(s => s.toLowerCase()).slice(0, 3).join(', ') || null;
    return { wantsNow: want ? short(want, 70) : null, fears: fear ? short(fear, 70) : null, values };
}

// ---- Dynamics ----
function bondNow(ch, chat) {
    const bond = bondData(ch); if (!ch || !bond.on) return null;
    return memo('bond', stamp(ch, chat, JSON.stringify(bond).length), () => {
        const list = bondList(ch, chat);
        let bd = null; try { if (bond.extra) bd = computeBond(bond, chat.length, shortName(ch.name), shortName(playerName()), bondAxes(ch), list); } catch { bd = null; }
        return { bond, list, bd };
    });
}
// dynamicNames(ch): { was, now, underneath }. "was" is the last different one the replies read before this one.
export function dynamicNames(ch, chat = liveChat()) {
    const b = bondNow(ch, chat), now = b?.bd?.dynamic?.name ?? null, underneath = b?.bd?.under?.name ?? null;
    let was = null;
    const log = storyLog(ch, chat);
    for (let i = log.length - 1; i >= 0; i--) { const dy = log[i].point?.dy; if (dy && dy !== now && dy !== 'Strangers') { was = dy; break; } }
    return { was, now: now === 'Strangers' ? null : now, underneath };
}
// wants(ch): what each wants from the other right now: { char, user }.
export function wants(ch) {
    const top = st => (st?.wants ?? []).filter(w => !w.done && w.value > 0).sort((a, b) => b.value - a.value)[0]?.text ?? null;
    const c = top(getState(ch)), u = top(getUserState());
    return { char: c ? short(c, 70) : null, user: u ? short(u, 70) : null };
}
// dials(ch): [{ key, label, char: { now, settles }, user: { now, settles } }], -100..100 (fear 0..100).
//   now: where it stands after the last reply. settles: where it rests once this stretch passes. The last six replies
//   count fully now but less once the scene is over, except a reply where something major happened, which counts fully.
export function dials(ch, chat = liveChat()) {
    const b = bondNow(ch, chat); if (!b) return [];
    return memo('dials', stamp(ch, chat, JSON.stringify(b.bond.sides ?? {}).length), () => {
        const cap = paceOf(b.bond).cap, now = computeSides(b.bond, b.list, cap);
        const major = new Set(storyLog(ch, chat).filter(r => r.events.some(e => e.sig === 'major')).map(r => r.pos));
        const tail = b.list.length - 6, slow = b.list.map((x, i) => i < tail || major.has(x.pos) || !x.s?.sd ? x : { ...x, s: { ...x.s, sd: scale(x.s.sd, 0.4) } });
        const settled = computeSides(b.bond, slow, cap);
        const r = v => Math.round(v);
        return DIALS.map(k => ({ key: k, label: DIAL_LABELS[k], char: { now: r(now.c[k]), settles: r(settled.c[k]) }, user: { now: r(now.u[k]), settles: r(settled.u[k]) } }));
    });
}
const scale = (sd, f) => Object.fromEntries(Object.entries(sd).map(([who, s]) => [who, s ? Object.fromEntries(Object.entries(s).map(([k, v]) => [k, typeof v === 'number' ? v * f : v])) : s]));
// patterns(ch): dynamicsSeen plus, for each, when it was first seen and why (the reply that weighed most).
export function patterns(ch, chat = liveChat()) {
    const log = new Map(storyLog(ch, chat).map(r => [r.pos, r]));
    return dynamicsSeen(ch, chat).map(d => ({ ...d, firstSeen: d.moments.length ? Math.min(...d.moments) : null, why: d.moments[0] !== undefined ? short(log.get(d.moments[0])?.said ?? '', 70) || null : null }));
}
// bigChanges(ch): one reply that moved a dial a long way (a major moment), recent, not yet kept: [{ id, text }].
export function bigChanges(ch, chat = liveChat()) {
    const b = bondNow(ch, chat); if (!b) return [];
    return memo('big', stamp(ch, chat, modelStamp()), () => {
        const done = readModel().changes ?? {}, cap = paceOf(b.bond).cap, log = new Map(storyLog(ch, chat).map(r => [r.pos, r])), n = shortName(ch.name), u = shortName(playerName()), out = [];
        for (const x of b.list.slice(-6)) {
            const row = log.get(x.pos); if (!row?.events.some(e => e.sig === 'major')) continue;
            for (const who of ['c', 'u']) for (const k of DIALS) {
                const d = Number(x.s?.sd?.[who]?.[k]) || 0; if (Math.abs(d) < Math.max(6, cap * 0.8)) continue;
                const id = `${row.key}|${who}|${k}`; if (done[id]) continue;
                out.push({ id, text: `${who === 'c' ? n : u}: ${DIAL_LABELS[k].toLowerCase()} ${d > 0 ? '+' : ''}${Math.round(d)} (${short(reasonOf({ row }), 50)})`, who, k, d: Math.round(d), pos: x.pos });
            }
        }
        return out.slice(-3).map(({ id, text }) => ({ id, text }));
    });
}

// ---- Story ----
const KIND = { unresolved: 'conflict', resolved: 'conflict', face: 'social', self: 'psychological', motive: 'psychological', offscreen: 'suspense', crime: 'danger', evidence: 'danger', secret: 'suspense', planted: 'suspense', clock: 'suspense', hold: 'conflict', paid: 'suspense', desire: 'romantic', stress: 'psychological', web: 'social' };
const SIGW = { major: 30, notable: 12, small: 3 };
const HOT = { angry: 'conflict', resentful: 'conflict', contemptuous: 'conflict', irritated: 'conflict', afraid: 'danger', terrified: 'danger', desire: 'romantic', aroused: 'romantic', lustful: 'romantic', jealous: 'conflict', guilty: 'psychological', ashamed: 'psychological', anxious: 'psychological' };
function kindOf(e) {
    if (KIND[e.k]) return KIND[e.k];
    if (e.k === 'feeling' || e.k === 'you') { const id = feelingId(String(e.text).replace(/\s*([+-]\d+|off)$/, '')); return HOT[id] ?? (BY_ID[id]?.category === 'desire' ? 'romantic' : 'psychological'); }
    if (e.k === 'bond') return /desire/.test(e.text) ? 'romantic' : /fear/.test(e.text) ? 'danger' : 'conflict';
    return 'psychological';
}
// tension(ch): [{ pos, value, kind }] one per reply, real values from what happened in it (no smoothing).
//   kind: romantic | conflict | psychological | danger | suspense | social (the strongest of the six in that reply).
export function tension(ch, chat = liveChat()) {
    if (!ch) return [];
    return memo('tension', stamp(ch, chat), () => storyLog(ch, chat).filter(r => !r.out).map(r => {
        const by = {};
        // Ordinary feelings (not hot, not desire) and small facts add a little; the kinds that make tension add fully.
        for (const e of r.events) { const k = kindOf(e), hot = !['feeling', 'you', 'fact', 'need', 'skill', 'want', 'cast', 'motive', 'face'].includes(e.k) || HOT[feelingId(String(e.text).replace(/\s*([+-]\d+|off)(\s+at\s.*)?$/, ''))] || k === 'romantic'; by[k] = (by[k] ?? 0) + SIGW[e.sig] * (hot ? 1 : 0.4); }
        const stress = r.point?.s ?? null;
        if (stress !== null) by.psychological = (by.psychological ?? 0) + stress * 0.25;
        const kind = Object.entries(by).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'psychological';
        // Saturating, so a reply crowded with small things doesn't read as a climax: 30 points ~ 39, 60 ~ 63, 100 ~ 81.
        // 4.3.0: each of the six kinds on its own too (0-100, same curve), since they don't add up into one number.
        const sat = v => clamp(Math.round(100 * (1 - Math.exp(-v / 60))));
        return { pos: r.pos, value: sat(Object.values(by).reduce((a, v) => a + v, 0)), kind, kinds: Object.fromEntries(TENSION_KINDS.map(k => [k, sat(by[k] ?? 0)])),
            why: Object.fromEntries(TENSION_KINDS.map(k => [k, short(r.events.filter(e => kindOf(e) === k && e.sig !== 'small').map(e => e.text)[0] ?? '', 60)]).filter(([, t]) => t)) };
    }));
}
export const TENSION_KINDS = ['romantic', 'conflict', 'psychological', 'danger', 'suspense', 'social'];
// tensionKinds(ch): the six kinds as they stand over the last three replies, strongest first:
//   [{ kind, label, level 0-10, rising, why: the latest notable thing of that kind, or '' }]. Read only: it never sets
//   the pace; it decides which optional seeds the note may offer (seedGate).
export function tensionKinds(ch, chat = liveChat()) {
    const t = tension(ch, chat); if (!t.length) return [];
    const last = t.slice(-3), before = t.slice(-6, -3), avg = (rows, k) => rows.length ? rows.reduce((a, r) => a + (r.kinds?.[k] ?? 0), 0) / rows.length : 0;
    return TENSION_KINDS.map(k => ({ kind: k, label: KIND_WORD[k], level: clamp(Math.round(avg(last, k) / 10), 0, 10), rising: before.length > 0 && avg(last, k) > avg(before, k) + 8,
        why: [...last].reverse().map(r => r.why?.[k]).find(Boolean) ?? '' })).sort((a, c) => c.level - a.level);
}
// seedGate(ch): whether the note may offer something new from outside (a pressure from their life, a wildcard).
//   { hold: you switched Hold normal life on, dangerRun: danger led two of the last six replies, flat: replies in a
//   row where every kind stayed low, open: hold and dangerRun are both off }
// After a run of danger nothing new comes in from outside; romance, strain and suspense can keep running through a
// quiet scene, and only a stretch that is flat on all six kinds counts as quiet.
export function seedGate(ch, chat = liveChat()) {
    const t = tension(ch, chat), hold = holdingNormal();
    const dangerRun = t.slice(-6).filter(r => r.kind === 'danger' && r.value >= 25).length >= 2;
    let flat = 0; for (let i = t.length - 1; i >= 0 && t[i].value < 25; i--) flat++;
    return { hold, dangerRun, flat, open: !hold && !dangerRun };
}
// Hold normal life (her switch): stops every seed until it's lifted, for when ordinary life is the point.
export const holdingNormal = () => Boolean(readModel().holdNormal);
export async function setHoldNormal(ch, on) {
    const m = modelMeta(); if (!m) return;
    if (on) m.holdNormal = { at: ctx().chat?.length ?? 0 }; else delete m.holdNormal;
    m.rev = (m.rev ?? 0) + 1;
    await saved(null);
}
// turningPoints(ch): replies where something major happened, with what changed by system.
export function turningPoints(ch, chat = liveChat()) {
    if (!ch) return [];
    return kept(turningAll(ch, chat));
}
function turningAll(ch, chat) {
    return memo('turning', stamp(ch, chat), () => {
        const log = storyLog(ch, chat).filter(r => !r.out), out = [];
        const SYS = { feeling: 'feelings', you: 'your feelings', dial: 'bond', 'your dial': 'bond', control: 'power', pull: 'power', stress: 'stress', dynamic: 'dynamic' };
        const EV = { unresolved: 'feelings', resolved: 'feelings', self: 'self-image', motive: 'motives', face: 'faces', secret: 'secrets', crime: 'crimes', evidence: 'crimes', fact: 'facts', hold: 'holds', clock: 'threads', planted: 'threads', paid: 'threads', want: 'wants', web: 'others', cast: 'others', arc: 'arc' };
        log.forEach((r, i) => {
            const major = r.events.filter(e => e.sig === 'major'); if (!major.length) return;
            const prev = log.slice(0, i).reverse().find(x => x.point)?.point ?? null;
            const changed = [];
            for (const e of r.events.filter(e => e.sig !== 'small')) changed.push({ system: EV[e.k] ?? SYS[e.k] ?? 'story', text: e.text });
            if (prev && r.point) for (const d of pointDiff(prev, r.point)) if (d.k === 'dynamic' || d.k === 'stress' || d.k === 'control') changed.push({ system: SYS[d.k], text: d.k === 'dynamic' ? `${d.a || 'none'} to ${d.b || 'none'}` : `${d.k} ${d.a} to ${d.b}` });
            out.push({ pos: r.pos, title: short(major[0].text, 60), changed: changed.slice(0, 8), forget: `turn|${r.pos}` });
        });
        return out;
    });
}
// threads(ch): open story threads: [{ id, title, when, weight 1-4 }].
export function threads(ch, chat = liveChat()) {
    if (!ch) return [];
    return kept(memo('threads', stamp(ch, chat), () => {
        const out = [], safe = f => { try { return f() ?? []; } catch { return []; } };
        for (const c of safe(() => clocksNow(ch, chat))) if (!c.landed) out.push({ id: `clock:${c.key}`, title: c.label, when: c.lastTick ?? c.made ?? null, weight: c.full ? 4 : c.filled >= c.size / 2 ? 3 : 2 });
        for (const p of safe(() => pointsNow(ch, chat))) out.push({ id: `point:${p.pos}`, title: p.text, when: p.pos, weight: p.big >= 20 ? 3 : 2, forget: `point|${p.pos}` });
        for (const s of safe(() => shelfNow(ch, chat))) if (s.paid === null) out.push({ id: `shelf:${s.key}`, title: s.text, when: s.at, weight: 2 });
        for (const h of safe(() => stringsNow(ch, chat))) if (h.spent === null) out.push({ id: `hold:${h.key}`, title: h.text, when: h.at, weight: 2, forget: `hold|${h.key}` });
        return out.sort((a, b) => b.weight - a.weight || (b.when ?? -1) - (a.when ?? -1)).slice(0, 12).map(x => ({ ...x, title: short(x.title, 70) }));
    }), x => x.when);
}
// secrets(ch): [{ id, text, truth, holders: [{ name, state: knows|suspects|none|wrong, wrong }] }].
export function secrets(ch, chat = liveChat()) {
    if (!ch) return [];
    return memo('secrets', stamp(ch, chat), () => {
        const sec = secretsNow(ch, chat); if (!sec) return [];
        const STATE = { hidden: 'none', suspected: 'suspects', known: 'knows', out: 'knows', used: 'knows' };
        const one = (s, owner, other) => ({ id: s.key, text: short(s.text, 90), truth: true, holders: [{ name: owner, state: 'knows', wrong: null }, { name: other, state: STATE[s.state] ?? 'none', wrong: null },
            ...(s.knows ?? []).filter(k => typeof k === 'string' && !nameHit(k, owner) && !nameHit(k, other)).map(k => ({ name: k, state: 'knows', wrong: null }))] });
        return [...(sec.mine ?? []).map(s => one(s, shortName(ch.name), shortName(playerName()))), ...(sec.yours ?? []).map(s => one(s, shortName(playerName()), shortName(ch.name)))];
    });
}

// ---- Scene ----
const KIND_WORD = { romantic: 'Romantic', conflict: 'Conflict', psychological: 'Under strain', danger: 'Danger', suspense: 'Suspense', social: 'Social stakes' };
// beat(ch): { title, tension 0-10, rising } from the last few replies.
export function beat(ch, chat = liveChat()) {
    const t = tension(ch, chat); if (!t.length) return { title: 'Quiet', tension: 0, rising: false };
    const last = t.at(-1), before = t.slice(-4, -1), avg = before.length ? before.reduce((a, x) => a + x.value, 0) / before.length : last.value;
    return { title: last.value < 15 ? 'Quiet' : KIND_WORD[last.kind] ?? 'Quiet', tension: clamp(Math.round(last.value / 10), 0, 10), rising: last.value > avg + 5 };
}
// possible(ch): offscreen possibilities: things that may have happened away from the scene, until you or the story
// confirms them. [{ id, text, confirmed }]. From the 4.1 hidden line `offscreen`.
export function possible(ch, chat = liveChat()) {
    if (!ch) return [];
    const all = memo('possible', stamp(ch, chat, modelStamp()), () => {
        const yes = readModel().possible ?? {}, out = new Map();
        for (const r of replies(ch, chat).slice(-40)) for (const p of r.w.offscreen ?? []) { const id = `p:${p.toLowerCase().slice(0, 60)}`; out.set(id, { id, text: short(p, 90), confirmed: Boolean(yes[id]), pos: r.pos, forget: `possible|${id}` }); }
        return [...out.values()];
    });
    return kept(all).slice(-6);
}
// leverage(ch): [{ what, where }] holds not yet spent, and who holds them.
export function leverage(ch, chat = liveChat()) {
    if (!ch) return [];
    let list = []; try { list = stringsNow(ch, chat) ?? []; } catch { list = []; }
    return list.filter(h => h.spent === null).map(h => ({ what: short(h.text, 70), where: h.holder === 'u' ? shortName(playerName()) : shortName(ch.name) }));
}

// ---- Actions ----
// Pages kept aside are reused only while run.uiRev matches, so a change made here without a redraw bumps it.
async function saved(state) { run.uiRev = (run.uiRev ?? 0) + 1; await persist(state); await syncPrompt(); }
// forget(ch, token, text): take an item out of what goes to Claude (its .forget token), without undoing any reply. It
// comes back only if a later reply brings it up again. unforget brings it back now. forgotten(): [{ token, text }].
export async function forget(ch, token, text = '') {
    if (!ch || !token) return;
    const meta = ctx().chatMetadata; meta[KEY] ??= {}; meta[KEY].model ??= {}; meta[KEY].model.gone ??= {};
    meta[KEY].model.gone[token] = { text: short(text, 90), at: Math.max(0, (ctx().chat?.length ?? 1) - 1) };
    await saved();
}
export async function unforget(ch, token) { const g = readModel().gone; if (!g?.[token]) return; delete g[token]; await saved(); }
export const forgotten = () => Object.entries(goneOf()).map(([token, e]) => ({ token, text: e.text })).reverse();
// setFeeling(ch, who, id, value): set a feeling by hand; 0 takes it off.
export async function setFeeling(ch, who, id, value) {
    const st = holderState(ch, who); if (!st || !BY_ID[id]) return;
    const was = st.moods[id] ?? 0, v = clamp(Math.round(Number(value) || 0));
    st.moods[id] = v;
    st.loadout ??= []; if (v > 0 && !st.loadout.includes(id)) st.loadout.push(id);
    if (who === 'char' && st.mode === 'dynamic') st.pins[id] = v > 0;
    if (BY_ID[id].kind === 'mood') { st.cut ??= {}; if (v > 0) delete st.cut[id]; else if (was > 0) st.cut[id] = ctx().chat?.length ?? 0; }
    await saved(st);
}
// answerReading(ch, id, 'yes' | 'partly' | 'no' | null): your answer to one of Moodweaver's readings.
export async function answerReading(ch, id, answer) {
    const m = modelMeta(); if (!m || !id) return;
    m.answers ??= {};
    if (['yes', 'partly', 'no'].includes(answer)) m.answers[id] = answer; else delete m.answers[id];
    m.rev = (m.rev ?? 0) + 1;
    await saved(null);
}
// keepChange / softenChange / undoChange(ch, id): a big change one reply made to a dial.
export const keepChange = (ch, id) => settleChange(ch, id, 'kept', 0);
export const softenChange = (ch, id) => settleChange(ch, id, 'softened', 0.5);
export const undoChange = (ch, id) => settleChange(ch, id, 'undone', 1);
async function settleChange(ch, id, how, back) {
    const m = modelMeta(); if (!m || !ch) return;
    const [, who, k] = String(id).split('|');
    const b = bondNow(ch, liveChat()), list = b?.list ?? [];
    const x = [...list].reverse().find(e => `${storyLog(ch).find(r => r.pos === e.pos)?.key}|${who}|${k}` === id);
    const d = Number(x?.s?.sd?.[who]?.[k]) || 0;
    if (back && d && b) await editBond((bond, l) => {
        const now = computeSides(bond, l, paceOf(bond).cap)[who]?.[k] ?? 0, pos = l.at(-1)?.pos ?? -1, sd = bond.sides ?? {}, set = { c: { ...(sd.set?.c ?? {}) }, u: { ...(sd.set?.u ?? {}) } };
        set[who][k] = { v: Math.round(now - d * back), pos };
        bond.sides = { ...sd, set };
    }, ch);
    m.changes ??= {}; m.changes[id] = how; m.rev = (m.rev ?? 0) + 1;
    await saved(null);
}
// confirmPossible(ch, id): "this happened" for an offscreen possibility; it becomes part of the story from now on.
export async function confirmPossible(ch, id) {
    const m = modelMeta(); if (!m || !id) return;
    m.possible ??= {}; m.possible[id] = ctx().chat?.length ?? 0; m.rev = (m.rev ?? 0) + 1;
    await saved(null);
}

// ---- What goes to Claude (the fresh note, never the cached guide) ----
// Unresolved feelings of the people in the scene (they stay until something deals with them), and the readings you
// agreed with. A reading you said no to is never sent; the others aren't sent at all until you answer.
export function noteLines(ch, chat = liveChat()) {
    if (!ch || settings().deepPeople === false) return [];
    const out = [], who = [['char', ch.name], ['user', playerName()], ...getCast(ch).filter(p => p.inScene && p.name).map(p => [p.id, p.name])];
    const sent = (kind, line) => { if (line) { out.push(line); ledger.sent.push({ kind, text: line }); } };
    const left = (kind, text, why, token = '') => ledger.left.push({ kind, text: short(text, 90), why, token });
    const open = [];
    for (const [w, name] of who) for (const x of unresolvedOf(ch, w, chat).slice(-3)) open.push(`${shortName(name)}: ${lab(x.id).toLowerCase()}${x.at ? ` at ${x.at}` : ''}${x.why ? ` (${x.why})` : ''}`);
    if (open.length) sent('unresolved', `Unresolved (stays until something in the story deals with it; it can shape choices without showing): ${open.slice(-6).join('; ')}.`);
    const exp = [];
    for (const w of ['char', 'user']) for (const e of expectations(ch, w, chat)) {
        if (e.state === 'holds' || (chat.length - e.pos) <= 12 || isPinned(e.forget)) exp.push(`${shortName(w === 'char' ? ch.name : playerName())}: ${e.text}${e.state === 'broken' ? ' (broken lately)' : ''}`);
        else left('expects', e.text, 'broken a while ago', e.forget);
    }
    if (exp.length > 4) for (const t of exp.slice(4)) left('expects', t, 'four at most a reply');
    if (exp.length) sent('expects', `What they have come to expect: ${exp.slice(0, 4).join('; ')}.`);
    const names = who.map(([, name]) => name);
    sent('beliefs', beliefLine(ch, chat, names, left));
    sent('things', thingLine(ch, chat, names, left));
    sent('side', awayLine(ch, chat, names, left));
    const takes = takesNow(ch, chat); if (takes.length) sent('takes', readingLine(takes, shortName(ch.name), shortName(playerName())));
    const all = readings(ch, 'char', chat), agreed = all.filter(r => r.answer === 'yes' || r.answer === 'partly');
    for (const r of all) if (!r.answer) left('reading', r.text, 'waiting for your answer'); else if (r.answer === 'no') left('reading', r.text, 'you said no');
    if (agreed.length) sent('readings', `Moodweaver's reading of ${shortName(ch.name)}, which the player agreed with but which can still be wrong: ${agreed.slice(0, 3).map(r => `${r.text.toLowerCase()}${r.answer === 'partly' ? ' (partly)' : ''}`).join('; ')}.`);
    for (const f of forgotten().slice(0, 12)) left('removed', f.text || f.token, 'you removed it', f.token);
    return out;
}

// ---- Relationship profile, seen from one side (4.0.3) ----
// The same numbers can be a steamy affair or a Stockholm turn; the profile tells them apart by where things came from.
// profile(ch, from = 'char' | 'user'): seen from that person toward the other. A cast member gives null (not yet).
//   frame: short text or null. power: { leans: 'char'|'user'|'even', sources: [{ id, who, text }] }
//   came: { attachment: [{ id, text, pos }], fear: [{ id, text, pos }] } (the replies that built them, biggest first)
//   expectations: [{ id, who, text, state: 'holds'|'broken', pos }] (this side's own)
//   between: secrets(ch) rows that involve the other one. direction: [{ id, key, label, text, delta }] over the last
//   30 of the character's replies, key = dial id (d desire, a attachment, g regard, t trust, x fear).
export function profile(ch, from = 'char', chat = liveChat()) {
    if (ch && !['char', 'user'].includes(from)) return sideProfile(ch, from, chat);
    if (!ch) return null;
    const b = bondNow(ch, chat); if (!b) return null;
    return memo(`profile:${from}`, stamp(ch, chat, JSON.stringify(b.bond).length), () => {
        const n = shortName(ch.name), u = shortName(playerName()), me = from === 'char' ? n : u, other = from === 'char' ? u : n, side = from === 'char' ? 'c' : 'u';
        const log = new Map(storyLog(ch, chat).map(r => [r.pos, r]));
        // Frame: the ties set between them, the roles, else what runs underneath.
        const st = getState(ch), rel = (st?.relationships ?? []).find(r => r.target === '{{user}}' && r.enabled !== false);
        const ties = Object.entries(rel?.moods ?? {}).filter(([, v]) => v > 0).sort((a, c) => c[1] - a[1]).map(([id]) => RELATIONSHIP_BY_ID[id]?.label ?? SHARED_BY_ID[id]?.label).filter(Boolean).slice(0, 2);
        const roles = (b.bd?.roles ?? []).map(r => r.text).filter(Boolean).slice(0, 1);
        const hidden = secrets(ch, chat).some(s => s.holders.some(h => h.state === 'none') && new RegExp(`\\b(${[n, u].map(x => x.split(' ')[0]).join('|')})\\b`, 'i').test(s.text) && /affair|sleeping|seeing|lover|together/i.test(s.text));
        const frameParts = [...roles, ...ties.map(t => String(t).split('/')[0].trim().toLowerCase())];
        const frame = frameParts.length ? `${frameParts.join(', ')}${hidden ? ', kept hidden' : ''}` : hidden ? 'kept hidden' : null;
        // Power: which way control leans, and what it rests on.
        const p = b.bd?.p ?? 0, leans = Math.abs(p) < 15 ? 'even' : p > 0 ? 'char' : 'user', sources = [];
        let holds = []; try { holds = (stringsNow(ch, chat) ?? []).filter(h => h.spent === null); } catch { holds = []; }
        for (const h of holds) sources.push({ id: `hold:${h.key}`, who: h.holder === 'u' ? 'user' : 'char', text: short(`${h.holder === 'u' ? u : n} holds ${h.text}`, 80) });
        for (const r of b.bd?.roles ?? []) if (r.group === 'power' || /boss|captor|guardian|doctor|employ/i.test(r.id ?? '')) sources.push({ id: `role:${r.id || r.text}`, who: r.dir === 'u' ? 'user' : 'char', text: short(r.text, 80) });
        for (const x of b.list.slice(-40)) { const d = Number(x.s?.p) || 0; if (Math.abs(d) >= 4) { const row = log.get(x.pos); sources.push({ id: `move:${row?.key ?? x.pos}`, who: d > 0 ? 'char' : 'user', text: short(reasonOf({ row, w: null }) || `control ${d > 0 ? '+' : ''}${d}`, 80), pos: x.pos }); } }
        // Where attachment and fear came from: the replies that moved this side's dial up the most.
        const cameOf = k => b.list.map(x => ({ x, d: Number(x.s?.sd?.[side]?.[k]) || 0 })).filter(e => e.d >= 3).sort((a, c) => c.d - a.d).slice(0, 4)
            .map(({ x, d }) => { const row = log.get(x.pos); return { id: `${k}:${row?.key ?? x.pos}`, text: short(reasonOf({ row, w: null }) || `+${d}`, 80), pos: x.pos }; });
        // Direction: this side's dials now against 30 replies back.
        const cap = paceOf(b.bond).cap, nowS = computeSides(b.bond, b.list, cap)[side], thenS = computeSides(b.bond, b.list.slice(0, -30), cap)[side];
        const VERB = { d: ['wants', 'more', 'less'], a: ['attachment to', 'growing', 'cooling'], g: ['regard for', 'rising', 'falling'], t: ['trust in', 'rising', 'falling'], x: ['fear of', 'rising', 'easing'] };
        const direction = b.list.length < 6 ? [] : DIALS.map(k => ({ k, d: Math.round((nowS[k] ?? 0) - (thenS[k] ?? 0)) })).filter(e => Math.abs(e.d) >= 10)
            .map(({ k, d }) => ({ id: `dir:${from}:${k}`, key: k, label: DIAL_LABELS[k], delta: d, text: k === 'd' ? `${me} wants ${other} ${d > 0 ? 'more' : 'less'}` : `${me}'s ${VERB[k][0]} ${other} ${d > 0 ? VERB[k][1] : VERB[k][2]}` }));
        const between = secrets(ch, chat).filter(s => s.holders.some(h => nameHit(h.name, other)));
        return { from, frame, power: { leans, sources: uniq(sources).slice(-6) }, came: { attachment: cameOf('a'), fear: cameOf('x') }, expectations: expectations(ch, from, chat), between, direction };
    });
}
// ---- Who knows what (4.0.6) ----
// beliefs(ch): the knowledge board, from the hidden line's `knows` field, per swipe. One row per claim (claims that
// share most of their words are one), newest stance per person:
//   { id, claim, wrong: true when any reply marked a belief in it false, pos,
//     holders: [{ name, stance: 'knows'|'suspects'|'believes'|'denies'|'drops', how, from, wrong, grew, pos }] }
// grew: they were told by someone who only suspected it, and now hold it more firmly (the rumour grew in the telling).
// Nobody's belief changes unless a reply says they saw, heard, found or worked something out.
const FIRM = { drops: 0, denies: 0, suspects: 1, believes: 2, knows: 3 };
export function beliefs(ch, chat = liveChat()) {
    if (!ch) return [];
    return kept(memo('beliefs', stamp(ch, chat), () => {
        const rows = [];
        for (const r of replies(ch, chat)) for (const x of r.w.knows ?? []) {
            // One claim when most of the shorter one's words are shared ("sleeping with Lily" and "sleeping with Ruth" stay apart).
            const name = x.who || ch.name, same = e => { const k = Math.min(stems(e.claim).size, stems(x.claim).size); return k > 0 && shared(e.claim, x.claim) >= Math.max(Math.min(2, k), Math.ceil(k * 0.7)); };
            let row = rows.find(same);
            if (!row) { const id = `belief:${[...stems(x.claim)].sort().join(' ').slice(0, 40) || x.claim.toLowerCase().slice(0, 40)}`; rows.push(row = { id, claim: short(x.claim, 100), wrong: false, pos: r.pos, holders: [], forget: `belief|${id}` }); }
            row.wrong ||= x.wrong;
            const was = row.holders.find(h => nameHit(h.name, name)), src = x.from ? row.holders.find(h => nameHit(h.name, x.from)) : null;
            const h = { name: shortName(name), stance: x.stance, how: x.how, from: x.from ? shortName(x.from) : '', wrong: x.wrong, grew: Boolean(src && FIRM[x.stance] > FIRM[src.stance]), pos: r.pos };
            // An echo (the same stance repeated from the note) keeps its old date, so it doesn't stay "fresh" forever.
            if (was && was.stance === h.stance && was.wrong === h.wrong) continue;
            if (was) Object.assign(was, h); else row.holders.push(h);
            row.pos = r.pos;
        }
        return rows.sort((a, c) => c.pos - a.pos).slice(0, 24);
    }));
}
// What one person knows, suspects or wrongly believes, newest first: [{ id, claim, stance, how, from, wrong, grew }].
export function knowsOf(ch, name, chat = liveChat()) {
    return beliefs(ch, chat).flatMap(b => b.holders.filter(h => nameHit(h.name, name) && h.stance !== 'drops').map(h => ({ id: b.id, claim: b.claim, ...h }))).sort((a, c) => c.pos - a.pos);
}
// The note's line: for the people in the scene, what they suspect or wrongly believe and anything learned lately, up to
// four, so Claude keeps who-knows-what straight. "Knows" that are old and shared by everyone present are left out.
function beliefLine(ch, chat, present, left = () => {}) {
    const now = chat.length, out = [];
    for (const b of beliefs(ch, chat)) {
    const pin = isPinned(b.forget), before = out.length;
    for (const h of b.holders) {
        if ((!present.some(p => nameHit(p, h.name)) && !pin) || h.stance === 'drops') continue;
        const fresh = now - h.pos <= 12, odd = h.stance !== 'knows' || h.wrong;
        if (!fresh && !odd && !pin) continue;
        const what = h.wrong && h.stance !== 'denies' ? `wrongly believes ${b.claim}` : `${h.stance === 'knows' ? 'knows' : h.stance} ${b.claim}`;
        const others = present.filter(p => !nameHit(p, h.name) && !b.holders.some(o => nameHit(o.name, p) && o.stance !== 'drops'));
        out.push({ pos: h.pos, odd: odd || pin, pin, text: `${h.name} ${what}${h.from ? ` (told by ${h.from}${h.grew ? ', who only suspected it' : ''})` : h.how ? ` (${h.how})` : ''}${others.length && h.stance !== 'denies' ? `; nothing has shown ${others.map(shortName).join(' or ')} learning it` : ''}` });
    }
    if (out.length === before) left('belief', b.claim, b.holders.some(h => present.some(p => nameHit(p, h.name))) ? 'old news to everyone here' : 'nobody who holds it is in the scene', b.forget);
    }
    const sorted = out.sort((a, c) => c.pin - a.pin || c.odd - a.odd || c.pos - a.pos), pick = sorted.slice(0, Math.max(4, sorted.filter(x => x.pin).length));
    for (const x of sorted.slice(pick.length)) left('belief', x.text, 'four at most a reply');
    return pick.length ? `Who knows what, as the story has shown it (people only learn from what they see, hear, find or work out): ${pick.map(x => x.text).join('; ')}.` : '';
}
// ---- Things in the story (4.2.0) ----
// things(ch): objects that matter, from the hidden line's `things` field, per swipe: where each was left and its state.
//   { id, name, where, state, pos, moves: [{ pos, where, state }] oldest first,
//     believed: [{ name, stance, claim, wrong, stale, pos }] (beliefs that name it; stale = formed before it last moved
//     and not about where it is now), forget }
// A report that repeats where it already is (an echo of the note) is not a move.
const THING_STOP = new Set(['the', 'his', 'her', 'their', 'its', 'own', 'old', 'new', 'one', 'and', 'with', 'from', 'some', 'little', 'small', 'big']);
const thingWords = t => new Set((String(t).toLowerCase().match(/[a-z']{3,}/g) ?? []).filter(w => !THING_STOP.has(w) && !/'s$/.test(w)).map(w => w.replace(/s$/, '')));
const sameThing = (a, b) => { const x = thingWords(a), y = thingWords(b), k = Math.min(x.size, y.size); if (!k) return false; const hit = [...x].filter(w => y.has(w)).length; return hit >= Math.max(1, Math.ceil(k * 0.7)); };
const mentions = (text, name) => { const w = [...thingWords(name)]; const t = ` ${String(text).toLowerCase().replace(/[^a-z']+/g, ' ')} `; return w.length > 0 && w.every(x => new RegExp(`\\b${x}s?\\b`).test(t)); };
export function things(ch, chat = liveChat()) {
    if (!ch) return [];
    const rows = memo('things', stamp(ch, chat), () => {
        const out = [];
        for (const r of replies(ch, chat)) for (const x of r.w.things ?? []) {
            let row = out.find(o => sameThing(o.name, x.name));
            if (!row) { const id = `thing:${[...thingWords(x.name)].sort().join(' ').slice(0, 40)}`; out.push(row = { id, name: short(x.name, 40), where: '', state: '', pos: r.pos, moves: [], forget: `thing|${id}` }); }
            const where = x.where || row.where, state = x.state || (x.where ? '' : row.state);
            if (where.toLowerCase() === row.where.toLowerCase() && state.toLowerCase() === row.state.toLowerCase()) continue;
            Object.assign(row, { where, state, pos: r.pos }); row.moves.push({ pos: r.pos, where, state });
        }
        return out.sort((a, c) => c.pos - a.pos).slice(0, 24);
    });
    const all = beliefs(ch, chat);
    return kept(rows).map(t => ({ ...t, believed: all.filter(b => mentions(b.claim, t.name)).flatMap(b => b.holders.filter(h => h.stance !== 'drops').map(h => ({ name: h.name, stance: h.stance, claim: b.claim, wrong: h.wrong,
        stale: h.pos < t.pos && Boolean(t.where) && ![...thingWords(t.where)].some(w => thingWords(b.claim).has(w)), pos: h.pos }))) }));
}
// The note's line: things that are in play right now (named in the last two messages, or moved in the last six), up to
// three, with where they were left and anyone present whose idea of it is from before it moved.
function thingLine(ch, chat, present, left = () => {}) {
    const now = chat.length, recent = chat.filter(m => !sysMsg(m)).slice(-2).map(m => String(m.mes ?? '')).join(' ');
    const all = things(ch, chat), inPlay = t => isPinned(t.forget) || mentions(recent, t.name) || now - t.pos <= 6;
    const live = all.filter(inPlay).sort((a, c) => isPinned(c.forget) - isPinned(a.forget)).slice(0, Math.max(3, all.filter(t => isPinned(t.forget)).length));
    for (const t of all) if (!live.includes(t)) left('thing', `${t.name}: ${[t.where, t.state].filter(Boolean).join(', ')}`, inPlay(t) ? 'three at most a reply' : 'not named lately and not moved in the last six messages', t.forget);
    if (!live.length) return '';
    const parts = live.map(t => {
        const old = t.believed.filter(b => b.stale && present.some(p => nameHit(p, b.name))).map(b => `${b.name} still ${b.stance === 'knows' ? 'thinks' : b.stance} ${b.claim}, from before it moved`);
        return `${t.name}: ${[t.where, t.state].filter(Boolean).join(', ')}${old.length ? ` (${old.slice(0, 2).join('; ')})` : ''}`;
    });
    return `Things in play, where the story last left them (they stay there until a reply moves them): ${parts.join('; ')}.`;
}
// ---- Side characters, lighter (4.2.1) ----
// sideProfile(ch, id) (also profile(ch, castId)): the same blocks as the leads, at a lighter level of detail.
//   { id, name, present, lore: [entry titles], about: first lines of their lorebook text or null,
//     ties: [{ with, words: [..], way: 'to' | 'from' }] (from the web of everyone's feelings), feelings: [{ id, label, about }],
//     unresolved, motives, expectations, faces (as for the leads), knows: knowsOf rows, holds: [thing names],
//     mentioned: the last message position that names them, or -1 }
const firstLines = (t, n = 160) => short(String(t ?? '').replace(/\{\{[^}]*\}\}/g, '').split(/(?<=[.!?])\s+/).slice(0, 2).join(' '), n) || null;
export function sideProfile(ch, id, chat = liveChat()) {
    const person = getCast(ch).find(p => p.id === id); if (!ch || !person?.name) return null;
    const name = person.name, key = nodeKey(name), lore = Array.isArray(person.lore) ? person.lore.filter(Boolean) : [];
    const book = run.loreBook?.list ?? [], text = lore.map(t => book.find(e => loreKey(e.name) === loreKey(t))?.text ?? '').filter(Boolean).join(' ') || loreFor(name);
    const web = webNow(ch, chat)?.web, ties = [];
    for (const e of web?.edges?.values?.() ?? []) {
        if (e.a !== key && e.b !== key) continue;
        // The web's own words, or for ties still building (a step or two in), the same words without the thresholds.
        const words = edgeWords(e).length ? edgeWords(e) : [e.w >= 10 ? 'wants' : e.w <= -10 ? 'cold to' : '', e.g >= 10 ? 'admires' : e.g <= -10 ? 'scorns' : '', e.t >= 10 ? 'trusts' : e.t <= -10 ? 'distrusts' : '', e.x >= 10 ? 'fears' : ''].filter(Boolean).slice(0, 3);
        if (!words.length) continue;
        ties.push({ with: web.nodes.get(e.a === key ? e.b : e.a)?.name ?? (e.a === key ? e.b : e.a), words, way: e.a === key ? 'to' : 'from' });
    }
    let mentioned = -1; (chat ?? []).forEach((m, pos) => { if (!sysMsg(m) && nameHit(String(m.mes ?? '').match(new RegExp(`\\b${key}\\b`, 'i'))?.[0], name)) mentioned = pos; });
    return { id, name, present: Boolean(person.inScene), lore, about: firstLines(text), ties: ties.slice(0, 6),
        feelings: feelings(ch, id, chat).slice(0, 3).map(f => ({ id: f.id, label: f.label, about: f.about ?? null })),
        unresolved: unresolvedOf(ch, id, chat), motives: motives(ch, id, chat).slice(0, 3), expectations: expectations(ch, id, chat), faces: faces(ch, id, chat),
        knows: knowsOf(ch, name, chat).slice(0, 6), holds: things(ch, chat).filter(t => new RegExp(`\\b${key}\\b`, 'i').test(t.where)).map(t => t.name), mentioned };
}
// The note's line for side characters who are out of the scene but named in the player's newest message (the same
// rule as the who-is-here line, so nobody absent is kept in front of Claude): what ties them to the people here, what
// they know or suspect about them, and what's still open for them. At most two people, only what involves the scene.
function awayLine(ch, chat, present, left = () => {}) {
    const said = String([...chat].reverse().find(m => m?.is_user && !sysMsg(m))?.mes ?? '');
    const here = present.map(nodeKey), out = [], away = getCast(ch).filter(x => x.name && !x.inScene);
    const named = x => new RegExp(`\\b${nodeKey(x.name)}\\b`, 'i').test(said), pin = x => isPinned(`side|${x.id}`);
    for (const x of away) if (!named(x) && !pin(x)) left('side', x.name, 'out of the scene and not named in your newest message', `side|${x.id}`);
    for (const p of away.filter(x => named(x) || pin(x)).sort((a, c) => pin(c) - pin(a)).slice(0, Math.max(2, away.filter(pin).length))) {
        const sp = sideProfile(ch, p.id, chat); if (!sp) continue;
        const parts = [];
        const ties = sp.ties.filter(t => here.includes(nodeKey(t.with)) && t.way === 'to').map(t => `${t.words.join(', ')} ${t.with}`); if (ties.length) parts.push(ties.slice(0, 2).join('; '));
        for (const k of sp.knows.filter(k => present.some(n => k.claim.toLowerCase().includes(nodeKey(n)))).slice(0, 2)) parts.push(`${k.wrong && k.stance !== 'denies' ? 'wrongly believes' : k.stance} ${k.claim}`);
        const open = sp.unresolved.slice(-1)[0]; if (open) parts.push(`still ${lab(open.id).toLowerCase()}${open.at ? ` at ${open.at}` : ''}`);
        if (sp.holds.length) parts.push(`has ${sp.holds.slice(0, 2).join(' and ')}`);
        if (parts.length) out.push(`${shortName(sp.name)}: ${parts.join('; ')}`);
    }
    return out.length ? `Named but not in this scene (background for when they come up; they stay out of the room unless the story brings them in): ${out.join('. ')}.` : '';
}
// ---- Readings by trait (4.1.0) ----
// takesNow(ch): how the character tends to take what the player's newest message did, from their strong traits and
// feelings: [{ trait, label, trigger, text }], at most two, none for a trigger already met in her previous two messages.
// readingRules(ch, who): every rule this person's strong traits carry, for a "How they take things" list:
// [{ trait, label, rules: [{ trigger, label, text }] }].
export function takesNow(ch, chat = liveChat()) {
    const st = holderState(ch, 'char'); if (!ch || !st) return [];
    const said = chat.filter(m => m?.is_user && !sysMsg(m)).map(m => String(m.mes ?? '')), last = chat.filter(m => !sysMsg(m)).at(-1);
    if (!last?.is_user) return [];
    return readingsNow(st.moods, said.at(-1), said.slice(0, -1), shortName(ch.name), shortName(playerName()));
}
export function readingRules(ch, who = 'char') {
    const st = holderState(ch, who); if (!ch || !st) return [];
    const [n, u] = who === 'char' ? [ch.name, playerName()] : [holderName(ch, who), who === 'user' ? ch.name : playerName()];
    return rulesFor(st.moods, shortName(n), shortName(u));
}
const uniq = list => { const seen = new Set(); return list.filter(x => !seen.has(x.id) && seen.add(x.id)); };
// expectations(ch, who): what this person has come to expect (4.0.3 hidden line `expects`): newest state per expectation.
export function expectations(ch, who = 'char', chat = liveChat()) {
    if (!ch) return [];
    const all = memo(`expects:${who}`, stamp(ch, chat), () => {
        const name = holderName(ch, who), out = new Map();
        for (const r of replies(ch, chat)) for (const x of r.w.expects ?? []) {
            const mine = who === 'char' ? !x.who || nameHit(x.who, ch.name) : nameHit(x.who, name); if (!mine) continue;
            const key = [...stems(x.text)].sort().join(' ') || x.text.toLowerCase();
            const hit = [...out.values()].find(e => shared(e.text, x.text) >= Math.max(2, Math.min(stems(e.text).size, stems(x.text).size) - 1));
            const id = hit?.id ?? `exp:${who}:${key.slice(0, 40)}`;
            out.set(id, { id, who, text: short(x.text, 90), state: x.broken ? 'broken' : 'holds', pos: r.pos, forget: `exp|${id}` });
        }
        return [...out.values()].sort((a, c) => (a.state === 'broken') - (c.state === 'broken') || c.pos - a.pos);
    });
    return kept(all).slice(0, 6);
}
