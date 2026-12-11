// 4.1 systems: the data layer the new pages read. Every function here is read-only (reading never writes) and is
// memoised on the chat's fingerprint where it replays the chat. Actions at the bottom change state, save the chat
// and update the note; they return nothing, and the page redraws only the part it changed.
//   who: 'char' | 'user' | a cast id.
//   Numbers are 0-100 unless a field says otherwise (relationship dials run -100..100, fear 0..100).
// Text here is short and plain: names of things, never commentary.
import { BY_ID, sectionOf } from '../data/catalogue.js';
import { computeBond, paceOf } from '../engine/bond.js';
import { computeSides, DIALS, DIAL_LABELS, dialWord, LIFE_HALF, stepWeight, defaultLife, reasonWords, overlap, closingsOf, AGAIN } from '../engine/sides.js';
import { feelingId } from '../engine/board.js';
import { callName, chatStamp, clamp, keyName, samePerson, shortName, sysMsg, turnOf } from '../engine/util.js';
// 5.1.36: on 5 the bars follow his feelings toward her.
import { withLift } from './v5/meters5.js';
import { pointDiff } from '../engine/storylog.js';
import { RELATIONSHIP_BY_ID, SHARED_BY_ID } from '../engine/relationships.js';
import { ctx, KEY, run } from './state.js';
import { settings, settingsFor } from './settings.js';
import { isV5 } from './v5/engine.js';
import { person5, setFeel5 } from './v5/view.js';
import { worldFor } from './v5/world.js';
import { isLasting as isLasting5 } from '../engine/v5/fold.js';
import { getCast, getState, getUserState, persist, playerName } from './chat.js';
import { bondAxes, bondData, bondList, editBond, liveChat, pronounsFor, secretsNow, stressNow, weaveOf, writes } from './replies.js';
import { clocksNow, cyclesNow, pointsNow, shelfNow, stringsNow } from './story-threads.js';
import { dynamicsSeen, storyLog } from './storylog.js';
import { syncPrompt } from './note.js';
import { readingLine, readingsNow, rulesFor, triggersIn } from '../engine/readings.js';
import { SITUATIONS, SITUATION_IDS, situationOf, waysFor, repertoireLine, WAY_MIN } from '../engine/repertoire.js';
import { copesOf } from '../engine/stress.js';
import { freedomOf, powerKinds, freedomPart, powerPart } from '../engine/freedom.js';
import { recurring as recurringOf, patternText, actsOf } from '../engine/recurring.js';
import { sigScore } from '../engine/signatures.js';
import { DYNAMICS } from '../data/catalogue/dynamics.js';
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
const nameHit = (a, b) => { const x = String(a ?? '').toLowerCase().split(/\s+/)[0], y = String(b ?? '').toLowerCase().split(/\s+/)[0]; return (x.length >= 2 && x === y) || samePerson(a, b); };

// ---- Person \u203a Now ----
// feelings(ch, who): [{ id, label, value, settles, why, at, layer }] strongest first.
//   reaction: of the moment; fades toward where it settles. unresolved: stays until something resolves it (4.1 hidden
//   line). sentiment: built up over many replies, holds. disposition: a core trait that makes some feelings likelier.
export function feelings(ch, who = 'char', chat = liveChat()) {
    const st = holderState(ch, who); if (!ch || !st) return [];
    if (isV5(ch)) return feelings5(ch, who, chat);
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
// 5: feelings from the version 5 world: [{ id, label, value, settles, why, causes, at, layer, about, src }] strongest first.
// layer: reaction (a passing mood, eases with story time), sentiment (aimed at someone or a bond: holds), carried (from
// before the move to version 5: holds until the story or she changes it), yours (set by hand), disposition (core trait).
function feelings5(ch, who, chat) {
    const st = holderState(ch, who), W = worldFor(ch, chat), p = person5(W, who === 'char' || who === 'user' ? who : holderName(ch, who));
    const out = Object.values(p?.feel ?? {}).filter(f => f.v > 0).map(f => ({ id: f.id || null, label: f.label, value: Math.round(f.v), settles: isLasting5(f) ? Math.round(f.v) : 0,
        why: f.causes?.[0]?.text ? short(f.causes[0].text, 80) : null, causes: (f.causes ?? []).map(c => ({ text: c.text, at: c.at })), at: f.at >= 0 ? f.at : null,
        layer: f.src === 'you' ? 'yours' : f.src === 'old' ? 'carried' : isLasting5(f) ? 'sentiment' : 'reaction', about: f.about || null, src: f.src }));
    // 5.1.42 (her report: "he's feeling possessive twice"): the same feeling held in general and at the other one of
    // the pair is one feeling on the page. The general one folds into the row aimed at them (the stronger value shows;
    // folded marks it so a step or a clear on that row sets both). One aimed at someone else stays its own row.
    const pair = who === 'char' ? [playerName()] : who === 'user' ? [ch?.name ?? ''] : [ch?.name ?? '', playerName()];
    for (const g of out.filter(f => !f.about && f.id)) {
        const aim = out.filter(f => f !== g && f.id === g.id && f.about && pair.some(n => nameHit(f.about, n))).sort((a, b) => b.value - a.value)[0];
        if (!aim) continue;
        aim.value = Math.max(aim.value, g.value); aim.settles = Math.max(aim.settles, g.settles); aim.folded = true;
        aim.causes = [...(aim.causes ?? []), ...(g.causes ?? [])]; aim.why ??= g.why;
        out.splice(out.indexOf(g), 1);
    }
    for (const id of st?.core ?? []) if (isTrait(id) && (st.moods?.[id] ?? 0) > 0) out.push({ id, label: lab(id), value: Math.round(st.moods[id]), settles: Math.round(st.moods[id]), why: 'core trait', at: null, layer: 'disposition', about: null });
    return out.sort((a, b) => (a.layer === 'disposition') - (b.layer === 'disposition') || b.value - a.value);
}
// 5: what Moodweaver read in her character (never sent as hers): [{ feeling, about, cause, at, old }] newest first.
export function readings5(ch, chat = liveChat()) { return [...(person5(worldFor(ch, chat), 'user')?.readings ?? [])].reverse(); }
// Unresolved feelings (4.1 hidden line `unresolved` / `resolved`), newest record wins, while the chat still has them.
export function unresolvedOf(ch, who = 'char', chat = liveChat()) {
    const list = kept(edited(unresolvedAll(ch, who, chat)));
    // 5.1.40: on 5, an open item whose feeling has since eased away (warmth wore a grudge down, or the story ended it)
    // isn't open any more; it was listed every reply until a report said "resolved" in so many words.
    if (!isV5(ch)) return list;
    const p = person5(worldFor(ch, chat), who === 'char' || who === 'user' ? who : holderName(ch, who)); if (!p) return list;
    const live = (id, at) => Object.values(p.feel ?? {}).some(f => f.id === id && f.v >= 20 && (!at || !f.about || nameHit(f.about, at) || nameHit(at, f.about)));
    const easedAway = x => Object.entries(p.relieved ?? {}).some(([k, at]) => (k === x.id || k.startsWith(`${x.id}>`)) && at >= x.pos);
    const faded = x => Object.values(p.feel ?? {}).some(f => f.id === x.id && (!x.at || !f.about || nameHit(f.about, x.at) || nameHit(x.at, f.about))) && !live(x.id, x.at);
    return list.filter(x => !easedAway(x) && !faded(x));
}
// 5.0 (for the pages): her edits to an item, by its .forget token. model.edits[token] = { text, why, resolved, at }.
// text renames it, why corrects the reason, resolved closes it (until a reply after that brings it up again). The
// x (forget) still dismisses. Nothing here changes a reply.
const editsOf = () => readModel().edits ?? {};
const edited = list => { const ed = editsOf(); return list.map(x => { const e = x.forget && ed[x.forget]; return e && (e.text || e.why) ? { ...x, ...(e.text ? { text: e.text } : {}), ...(e.why ? { why: e.why } : {}), edited: true } : x; })
    .filter(x => { const e = x.forget && ed[x.forget]; return !(e?.resolved && (x.pos ?? -1) <= e.at); }); };
async function editWith(token, change) {
    const m = modelMeta(); if (!m || !token) return;
    const e = { ...((m.edits ??= {})[token] ?? {}), ...change, at: ctx().chat?.length ?? 0 };
    for (const k of Object.keys(e)) if (e[k] === '' || e[k] === null || e[k] === undefined) delete e[k];
    if (Object.keys(e).length > 1) m.edits[token] = e; else delete m.edits[token];
    m.rev = (m.rev ?? 0) + 1; await saved(null);
}
// renameItem(ch, token, text): what it's called; correctItem(ch, token, why): why it's there; resolveItem /
// reopenItem: close it or open it again; clearEdits(ch, token): back to what the story said.
export const renameItem = (ch, token, text) => editWith(token, { text: short(text, 90) });
export const correctItem = (ch, token, why) => editWith(token, { why: short(why, 120) });
export const resolveItem = (ch, token) => editWith(token, { resolved: true });
export const reopenItem = (ch, token) => editWith(token, { resolved: '' });
export async function clearEdits(ch, token) { const m = modelMeta(); if (!m?.edits?.[token]) return; delete m.edits[token]; m.rev = (m.rev ?? 0) + 1; await saved(null); }
// 5.0 moments(ch): one per reply that carried a report, oldest first: { pos, text, meant, stirred, feelings, wants,
// her (readings of the player's character's own message), forget }. stirredNow(ch): what the newest reply said is
// still live, each { who, what, forget }.
export function moments(ch, chat = liveChat()) {
    if (!ch) return [];
    return kept(memo('moments', stamp(ch, chat), () => replies(ch, chat).filter(r => r.w.moment || r.w.landed?.length || r.w.stirred?.length).map(r => ({
        pos: r.pos, text: r.w.moment ?? '', meant: r.w.meant ?? [], stirred: r.w.stirred ?? [], feelings: (r.w.landed ?? []).filter(x => !nameHit(x.who, playerName())),
        wants: r.w.wantSteps ?? [], her: r.w.herReadings ?? [], forget: `moment|${r.pos}` }))));
}
export function stirredNow(ch, chat = liveChat()) {
    if (!ch) return [];
    const last = replies(ch, chat).at(-1); if (!last) return [];
    return kept(edited((last.w.stirred ?? []).map((x, i) => ({ ...x, pos: last.pos, forget: `stirred|${last.pos}|${i}` }))));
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
                for (const [k, o] of [...open]) if (k.startsWith(`${id}|`) && (!x.at || !o.at || nameHit(o.at, x.at) || nameHit(x.at, o.at))) open.delete(k); // 5.1.30: "Lamb" closes "Lamb Smith"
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
    return memo('bond', stamp(ch, chat, JSON.stringify(bond)), () => {
        const list = bondList(ch, chat);
        // 5.1.1: on 5 the classic dynamic is only a backdrop (frame, power lean, roles), so it is read once (raw), without the
        // no-flicker and underneath windows that re-read the whole bond a dozen times on every new message.
        let bd = null; try { if (bond.extra) bd = computeBond(withLift(ch, bond, chat), chat.length, shortName(ch.name), shortName(playerName()), bondAxes(ch), list, isV5(ch)); } catch { bd = null; }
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
// 5.1.44: what the story says each of them wants (Moodweaver 5's want ladder, from the hidden line's want: field),
// live ones only, plans and holdbacks first, then the newest. A want she took away (wantsDismissed) stays away.
const WANT_RANK = { planning: 0, restraining: 1, considering: 2, desire: 3 };
export const WANT_STAGE = { planning: 'means to', restraining: 'holding back', considering: 'thinking about it', desire: 'wants', acted: 'did it', dropped: 'let it go' };
export function storyWants(ch, who, chat = liveChat()) {
    if (!ch || !isV5(ch) || !['char', 'user'].includes(who)) return { live: [], done: [] };
    const p = person5(worldFor(ch, chat), who), st = who === 'user' ? getUserState() : getState(ch);
    const off = new Set((st?.wantsDismissed ?? []).map(t => String(t).toLowerCase())), now = Math.max(0, chat.length - 1);
    const all = (p?.wants ?? []).filter(w => w?.text && !off.has(String(w.text).toLowerCase()));
    const live = all.filter(w => w.stage in WANT_RANK).sort((a, b) => WANT_RANK[a.stage] - WANT_RANK[b.stage] || (b.at ?? 0) - (a.at ?? 0));
    const done = all.filter(w => w.stage === 'acted' && now - (w.at ?? 0) <= 20).sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
    return { live, done };
}
// wants(ch): what each wants from the other right now: { char, user }. On Moodweaver 5 the story's own want comes
// first when it is a plan or a holdback; then the one set by hand; then whatever else the story named.
export function wants(ch) {
    const top = st => (st?.wants ?? []).filter(w => !w.done && w.value > 0 && (!w.kind || ['want', 'goal'].includes(w.kind))).sort((a, b) => b.value - a.value)[0]?.text ?? null;
    const pick = (who, st) => { const s = safe5(() => storyWants(ch, who).live, []), hand = top(st), first = s[0];
        const told = w => w.stage === 'planning' ? `means to ${w.text}` : w.stage === 'restraining' ? `${w.text} (holding back)` : w.text;
        return first && ['planning', 'restraining'].includes(first.stage) ? told(first) : hand ?? (first ? told(first) : null); };
    const c = pick('char', getState(ch)), u = pick('user', getUserState());
    return { char: c ? short(c, 70) : null, user: u ? short(u, 70) : null };
}
const safe5 = (f, d) => { try { return f() ?? d; } catch { return d; } };
// dials(ch): [{ key, label, char: { now, settles }, user: { now, settles } }], -100..100 (fear 0..100).
//   now: where it stands after the last reply. settles: where it rests once this stretch passes. The last six replies
//   count fully now but less once the scene is over, except a reply where something major happened, which counts fully.
export function dials(ch, chat = liveChat()) {
    const b = bondNow(ch, chat); if (!b) return [];
    return memo('dials', stamp(ch, chat, JSON.stringify(b.bond.sides ?? {})), () => {
        const cap = paceOf(b.bond).cap, now = computeSides(b.bond, b.list, cap);
        const major = new Set(storyLog(ch, chat).filter(r => r.events.some(e => e.sig === 'major')).map(r => r.pos));
        // 4.5.0: steps with reasons settle by their lifespans (computeSides settled); older ones the old way, the last
        // six ordinary replies counted at 0.4.
        const tail = b.list.length - 6, slow = b.list.map((x, i) => i < tail || major.has(x.pos) || !x.s?.sd || x.s.sd.r ? x : { ...x, s: { ...x.s, sd: scale(x.s.sd, 0.4) } });
        const settled = computeSides(b.bond, slow, cap, { settled: true });
        const r = v => Math.round(v);
        const set = b.bond.sides?.set ?? {}, mine = (who, k) => Boolean(set[who]?.[k]);
        return DIALS.map(k => ({ key: k, label: DIAL_LABELS[k], char: { now: r(now.c[k]), settles: r(settled.c[k]), set: mine('c', k) }, user: { now: r(now.u[k]), settles: r(settled.u[k]), set: mine('u', k) } }));
    });
}
const scale = (sd, f) => Object.fromEntries(Object.entries(sd).map(([who, s]) => [who, s ? Object.fromEntries(Object.entries(s).map(([k, v]) => [k, typeof v === 'number' ? v * f : v])) : s]));
// patterns(ch): dynamicsSeen plus, for each, when it was first seen and why (the reply that weighed most).
// 4.9.0: each comes with its signature against what's known (signs: plain words that matched, fit: -1..1) and a
// reading: 'early' (too little story to tell), 'alongside' (it and another both fit: two things at once),
// 'another reading' (the same replies can be read this way, but what's known leans against it), 'not now'
// (what it rests on is known to be absent now, so it no longer comes up), or '' (nothing to add).
export function patterns(ch, chat = liveChat()) {
    const log = new Map(storyLog(ch, chat).map(r => [r.pos, r]));
    let sig = null; try { sig = bondAxes(ch)?.lean?.sig ?? null; } catch { sig = null; }
    const bnow = bondNow(ch, chat);
    const list = dynamicsSeen(ch, chat).map(d => {
        const row = DYNAMICS.find(r => r[0] === d.name), sg = row ? sigScore(row, sig, { p: bnow?.bd?.p ?? 0, l: bnow?.bd?.l ?? 0 }) : { ok: true, lean: 0, signs: [] };
        return { ...d, firstSeen: d.moments.length ? Math.min(...d.moments) : null, why: d.moments[0] !== undefined ? short(log.get(d.moments[0])?.said ?? '', 70) || null : null, signs: sg.signs, fit: sg.ok ? sg.lean : -1, ruledOut: !sg.ok };
    });
    const live = list.filter(d => d.state !== 'fading' && !d.ruledOut), strong = live.filter(d => d.fit >= 0.3);
    // 4.10.0: 'ahead': the dynamic right now came in on what is known before the meters reached it.
    const ahead = new Set([bnow?.bd?.dynamic, ...(bnow?.bd?.fits ?? [])].filter(x => x?.early).map(x => x.name));
    for (const d of list) d.reading = ahead.has(d.name) && !d.ruledOut ? 'ahead' : d.ruledOut ? 'not now' : !sig || sig.n < 8 ? (d.state === 'emerging' ? 'early' : '')
        : d.fit < 0 && strong.some(x => x !== d) ? 'another reading' : d.fit >= 0 && live.filter(x => x !== d && x.fit >= 0 && x.group !== d.group && ['active', 'secondary'].includes(x.state)).length && ['active', 'secondary'].includes(d.state) ? 'alongside' : '';
    return list;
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

// 4.4.0 history(ch, who 'c'|'u'): one person's own history of how they've come to feel about the other, aspect by
// aspect. Several can move at once (attachment up while trust falls) and there is no overall score.
//   [{ key, label, was, now, wasWord, nowWord, trend: 'rising'|'falling'|'steady', turn: { pos, d, why, ago } | null,
//      formative: bool }]. formative: the biggest turn came from a major moment, or is older than ten replies and has held.
const lvl = (k, v) => dialWord(k, v) || (k === 'x' ? 'no fear' : 'neutral');
export function history(ch, who = 'c', chat = liveChat()) {
    const b = bondNow(ch, chat); if (!b || !b.list.length) return [];
    return memo(`hist${who}`, stamp(ch, chat, JSON.stringify(b.bond.sides ?? {})), () => {
        // The last sixty replies (a long chat's earlier part is folded into where they stood sixty replies ago).
        const cap = paceOf(b.bond).cap, log = new Map(storyLog(ch, chat).map(r => [r.pos, r])), from = Math.max(0, b.list.length - 60), list = b.list.slice(from), last = list.length - 1;
        const series = list.map((_, i) => computeSides(b.bond, b.list.slice(0, from + i + 1), cap)[who]);
        const start = computeSides(b.bond, b.list.slice(0, from), cap)[who];
        const out = [];
        for (const k of DIALS) {
            const vals = series.map(v => v[k]), now = vals.at(-1), was = start[k];
            // A turn is one reply that moved it a lot, or a reply with a real turning point in it; a slow drift has none.
            const big = Math.max(8, cap * 0.8), marked = x => { const r = log.get(x.pos); return Boolean(r?.events.some(e => e.sig === 'major') || r?.w?.remember); };
            let best = null; list.forEach((x, i) => { const d = (vals[i] ?? 0) - (i ? vals[i - 1] : was); if ((Math.abs(d) >= big || (marked(x) && Math.abs(d) >= 4 && Math.abs(d) >= Math.abs(now - was) / 4)) && (!best || Math.abs(d) > Math.abs(best.d))) best = { i, pos: x.pos, d }; });
            const recent = (vals.at(-1) ?? 0) - (vals.at(-5) ?? was);
            if (Math.abs(now - was) < 15 && !best) continue;
            const row = best ? log.get(best.pos) : null, major = Boolean(best && marked(list[best.i]));
            const before = best ? (best.i ? vals[best.i - 1] : was) : was;
            const held = best ? Math.sign(now - before) === Math.sign(best.d) || Math.abs(now - before) <= Math.abs(best.d) / 2 : false;
            const ago = best ? last - best.i : 0;
            out.push({ key: k, label: DIAL_LABELS[k], was: Math.round(was), now: Math.round(now), wasWord: lvl(k, was), nowWord: lvl(k, now), beforeWord: lvl(k, before),
                trend: recent >= 6 ? 'rising' : recent <= -6 ? 'falling' : 'steady', turn: best ? { pos: best.pos, d: Math.round(best.d), why: short(list[best.i]?.s?.sd?.r?.[who]?.[k]?.why || reasonOf({ row }), 70), ago } : null, formative: Boolean(best && major && held && ago >= 6), recent: Boolean(best && ago < 6) });
        }
        return out.sort((x, y) => Math.abs(y.now - y.was) - Math.abs(x.now - x.was)).slice(0, 3);
    });
}
// The note's line for it: the character's own history, was / turned when / now, with what's formative marked so it can
// shape how they take things without being brought up.
export function historyLine(ch, chat = liveChat(), avoid = '') {
    const h = history(ch, 'c', chat); if (!h.length) return '';
    const n = shortName(ch.name), u = shortName(playerName());
    const still = a => a.trend === 'steady' ? '' : `, still ${a.trend}`;
    const one = a => a.turn ? `${a.label.toLowerCase()}: ${a.beforeWord} until ${a.turn.why || 'one reply turned it'} (${a.turn.ago <= 1 ? 'just now' : `${a.turn.ago} replies ago`}), ${a.nowWord} now${still(a)}`
        : `${a.label.toLowerCase()}: ${a.now > a.was ? 'grew' : 'wore down'} slowly from ${a.wasWord} to ${a.nowWord}${still(a)}`;
    const formative = h.filter(a => a.formative && a.turn?.why && !String(avoid).toLowerCase().includes(a.turn.why.toLowerCase().replace(/\u2026$/, ''))).map(a => a.turn.why);
    return `${n}'s own history with ${u}, as ${n} lived it (each part moves on its own): ${h.map(one).join('; ')}.${formative.length ? ` Formative for ${n}: ${[...new Set(formative)].join('; ')}. It sits under how ${n} takes ${u} now, without needing to come up.` : ''}`;
}

// ---- Reasons (4.5.0) ----
// reasons(ch, who): every dial step that came with a reason, on one side ('c' the character toward the player, 'u'
// the player toward the character), newest first:
//   [{ key, label, d, why, life, until, pos, ago, state, weight, origin, echo }]
//   life: p passing | l lasting | u open until settled | f formative | r settles an earlier open one
//   state: 'raw' (passing, still strong) | 'fading' | 'left a mark' (passing, mostly gone) | 'open' | 'settled'
//          (was open, since settled) | 'lasting' | 'formative' | 'settles'
//   weight: how much of it counts now (0..1); origin: what kind of thing it came from (originOf).
export { ORIGINS, originOf } from '../engine/origins.js';
import { ORIGINS, originOf, originsOfText } from '../engine/origins.js';
export function reasons(ch, who = 'c', chat = liveChat()) {
    const b = bondNow(ch, chat); if (!b || !b.list.length) return [];
    return memo(`reasons${who}`, stamp(ch, chat, JSON.stringify(b.bond.sides ?? {})), () => {
        const half = LIFE_HALF[b.bond.pace] ?? LIFE_HALF.steady, last = b.list.length - 1, out = [], seen = {}, closed = closingsOf(b.list), held = {};
        b.list.forEach((x, i) => {
            const r = x.s?.sd?.r?.[who], st = x.s?.sd?.[who]; if (!r || !st) return;
            for (const [k, y] of Object.entries(r)) {
                const d = Number(st[k]) || 0; if (!d) continue;
                const life = y.life || defaultLife(d, x.s?.major), words = reasonWords(y.why);
                // 4.9.1: "again" marks a new instance of the same kind of thing, not an echo.
                const echo = Boolean(words.size && !AGAIN.test(y.why) && (seen[k] ?? []).some(p => i - p.i <= 8 && overlap(words, p.words) >= 0.5)); (seen[k] ??= []).push({ i, words });
                const all = originsOfText(y.why);
                const row = { key: k, label: DIAL_LABELS[k], d, why: y.why, life, until: y.until, pos: x.pos, i, ago: last - i, origin: all[0] ?? '', origins: all, echo };
                const c = closed.get(`${i}|${who}|${k}`); if (life === 'u' && c) { row.closed = c.at; row.closedBy = c.by; row.closeKind = c.kind; }
                // Eased or buried: the open reasons on this side stay open, but they show as eased for now or pushed down.
                if (life === 'e' || life === 'b') held[life] = i;
                out.push(row);
            }
        });
        for (const r of out) {
            if (r.life === 'u' && r.closed !== undefined) {
                if (r.closeKind === 'fg') { r.weight = 0.5; r.state = 'forgiven'; }
                else if (r.closeKind === 'ac') { r.weight = 0.75; r.state = 'accepted'; }
                else { r.weight = stepWeight('p', last - r.closed, half); r.state = 'settled'; }
            } else if (r.life === 'p' || r.life === 'e' || r.life === 'b') { r.weight = stepWeight('p', r.ago, half); r.state = r.weight > 0.7 ? 'raw' : r.weight > 0.35 ? 'fading' : 'left a mark'; }
            else { r.weight = 1; r.state = { u: 'open', l: 'lasting', f: 'formative', r: 'settles', fg: 'settles', ac: 'settles' }[r.life]; }
            if (r.state === 'open' && held.b > r.i) r.state = 'pushed down';
            else if (r.state === 'open' && held.e > r.i && last - held.e <= 6) r.state = 'eased for now';
            if (r.echo) r.weight *= 0.25;
            delete r.i;
        }
        return out.reverse();
    });
}
// origins(ch, who, key): where a dial's feeling came from, by kind, strongest first: [{ origin, share, up }].
export function origins(ch, who = 'c', key = 'a', chat = liveChat()) {
    const by = new Map();
    for (const r of reasons(ch, who, chat)) if (r.key === key && r.state !== 'settles') for (const o of r.origins ?? []) { const v = by.get(o) ?? 0; by.set(o, v + r.d * r.weight / (r.origins.length || 1)); }
    const total = [...by.values()].reduce((a, v) => a + Math.abs(v), 0) || 1;
    return [...by.entries()].map(([origin, v]) => ({ origin, share: Math.round(Math.abs(v) / total * 100) / 100, up: v > 0 })).sort((a, b) => b.share - a.share);
}
// The note's line: why one side stands where it does, from its live reasons. Open ones always (they hold until
// settled), then what holds (lasting, formative), then what's still raw from the last few replies. At most four, so
// Claude gets the reasons as background, never a list to act out.
const DIR = (k, d) => `${DIAL_LABELS[k].toLowerCase()} ${d > 0 ? 'up' : 'down'}`;
// 4.11.0 (New note test) skip: a test that leaves a reason out (one that only repeats the player's out-of-character note).
export function reasonLine(ch, who = 'c', chat = liveChat(), avoid = '', skip = null) {
    const all = reasons(ch, who, chat).filter(r => r.why && r.state !== 'settles' && !r.echo && !(skip && skip(r))); if (!all.length) return '';
    const low = String(avoid).toLowerCase(), fresh = r => !low.includes(r.why.toLowerCase().slice(0, 30));
    const pick = [], add = r => { if (pick.length < 4 && !pick.includes(r) && fresh(r)) pick.push(r); };
    all.filter(r => ['open', 'pushed down', 'eased for now'].includes(r.state)).slice(0, 2).forEach(add);
    all.filter(r => r.state === 'forgiven' || r.state === 'accepted').slice(0, 1).forEach(add);
    all.filter(r => r.state === 'formative' || r.state === 'lasting').sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 2).forEach(add);
    all.filter(r => r.state === 'raw' || (r.state === 'settled' && r.weight > 0.5)).slice(0, 2).forEach(add);
    if (!pick.length) return '';
    const n = shortName(who === 'c' ? ch.name : playerName()), u = shortName(who === 'c' ? playerName() : ch.name);
    const when = r => r.ago <= 1 ? 'just now' : `${r.ago} replies ago`;
    const tag = r => r.state === 'pushed down' ? 'still open underneath, pushed down' : r.state === 'eased for now' ? 'still open, eased for now' : r.state === 'forgiven' ? 'forgiven, not forgotten' : r.state === 'accepted' ? 'accepted, it stays' : r.state === 'open' ? `still open${r.until ? ` until ${r.until}` : ''}` : r.state === 'settled' ? `settled since${r.closedBy ? ` (${r.closedBy})` : ''}` : r.state === 'raw' ? when(r) : `${r.state}, ${when(r)}`;
    return `Why ${n} feels this way toward ${u}: ${pick.map(r => `${DIR(r.key, r.d)} because ${r.why}, ${tag(r)}`).join('; ')}.`;
}

// ---- Story ----
const KIND = { unresolved: 'conflict', resolved: 'conflict', face: 'social', self: 'psychological', motive: 'psychological', offscreen: 'suspense', crime: 'danger', evidence: 'danger', secret: 'suspense', planted: 'suspense', clock: 'suspense', hold: 'conflict', paid: 'suspense', desire: 'romantic', stress: 'psychological', web: 'social' };
const SIGW = { major: 30, notable: 12, small: 3 };
const HOT = { angry: 'conflict', resentful: 'conflict', contemptuous: 'conflict', irritated: 'conflict', afraid: 'danger', terrified: 'danger', desire: 'romantic', aroused: 'romantic', lustful: 'romantic', jealous: 'conflict', guilty: 'psychological', ashamed: 'psychological', anxious: 'psychological' };
function kindOf(e) {
    if (KIND[e.k]) return KIND[e.k];
    if (e.k === 'feeling' || e.k === 'you') { const id = feelingId(String(e.text).replace(/\s*\([^()]*\)$/, '').replace(/\s*([+-]\d+|off)(\s+at\s.*)?$/, '')); return HOT[id] ?? (BY_ID[id]?.category === 'desire' ? 'romantic' : 'psychological'); }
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
        for (const e of r.events) { const k = kindOf(e), hot = !['feeling', 'you', 'fact', 'need', 'skill', 'want', 'cast', 'motive', 'face', 'moment', 'meant', 'stirred', 'reading'].includes(e.k) || HOT[feelingId(String(e.text).replace(/\s*\([^()]*\)$/, '').replace(/\s*([+-]\d+|off)(\s+at\s.*)?$/, ''))] || k === 'romantic'; by[k] = (by[k] ?? 0) + SIGW[e.sig] * (hot ? 1 : 0.4); }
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
const KIND_WORD = { romantic: 'Romantic', conflict: 'Conflict', psychological: 'Strain', danger: 'Danger', suspense: 'Suspense', social: 'Social' };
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
export async function setFeeling(ch, who, id, value, about = '') {
    const st = holderState(ch, who); if (!st || !BY_ID[id]) return;
    // 5: a feeling set by hand is her edit in version 5 (app/v5/view.js); traits and facts are still saved as always.
    // 5.1.40: the row's aim goes with it. A step on "possessive at Lamb" used to save a second, unaimed possessive.
    if (isV5(ch) && isFeeling(id)) return setFeel5(ch, who === 'char' || who === 'user' ? who : holderName(ch, who), id, value, about || '');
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
// 4.4.0 setDial(ch, who 'c'|'u', key, value -100..100): she sets where a dial stands right now; the story moves it on
// from there with the next reply (an anchor at the newest reply, engine/sides.js). value null takes her setting away.
export async function setDial(ch, who, k, value) {
    if (!ch || !['c', 'u'].includes(who) || !DIALS.includes(k)) return;
    await editBond((bond, l) => {
        const pos = l.at(-1)?.pos ?? -1, sd = bond.sides ?? {}, set = { c: { ...(sd.set?.c ?? {}) }, u: { ...(sd.set?.u ?? {}) } };
        if (value === null) delete set[who][k];
        else set[who][k] = { v: Math.max(k === 'x' ? 0 : -100, Math.min(100, Math.round(Number(value) || 0))), pos };
        bond.sides = { ...sd, set };
    }, ch);
    run.uiRev = (run.uiRev ?? 0) + 1;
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
// 4.11.0 (New note test) opts.tagged: returns { kind, line } so the note can put each in Settled or Underneath; the
// freedom line is then settled circumstance (sent every reply it has something, as background).
export function noteLines(ch, chat = liveChat(), opts = {}) {
    if (!ch || settings().deepPeople === false) return [];
    const tagged = opts.tagged === true;
    const out = [], who = [['char', ch.name], ['user', playerName()], ...getCast(ch).filter(p => p.inScene && p.name).map(p => [p.id, p.name])];
    const sent = (kind, line) => { if (line) { out.push(tagged ? { kind, line } : line); ledger.sent.push({ kind, text: line }); } };
    const left = (kind, text, why, token = '') => ledger.left.push({ kind, text: short(text, 90), why, token });
    const open = [];
    for (const [w, name] of who) for (const x of unresolvedOf(ch, w, chat).slice(-3)) open.push(`${shortName(name)}: ${lab(x.id).toLowerCase()}${x.at ? ` at ${x.at}` : ''}${x.why ? ` (${x.why})` : ''}`);
    if (open.length) sent('unresolved', `Unresolved (stays until something in the story deals with it; it can shape choices without showing): ${open.slice(-6).join('; ')}.`);
    const exp = [], V5x = isV5(ch);
    for (const w of ['char', 'user']) for (const e of expectations(ch, w, chat)) {
        // 5.1.30: on 5 the old expects field is gone, so nothing can mark one broken any more: one that holds goes out
        // for 40 messages after it was last reported, then only when pinned.
        const v5old = V5x && e.state === 'holds' && (chat.length - e.pos) > 40 && !isPinned(e.forget);
        if (v5old) { left('expects', e.text, 'not reported for a while'); continue; }
        if (e.state === 'holds' || (chat.length - e.pos) <= 12 || isPinned(e.forget)) exp.push(`${shortName(w === 'char' ? ch.name : playerName())}: ${e.text}${e.state === 'broken' ? ' (broken lately)' : ''}`);
        else left('expects', e.text, 'broken a while ago', e.forget);
    }
    if (exp.length > 4) for (const t of exp.slice(4)) left('expects', t, 'four at most a reply');
    if (exp.length) sent('expects', `What they have come to expect: ${exp.slice(0, 4).join('; ')}.`);
    const names = who.map(([, name]) => name);
    sent('beliefs', beliefLine(ch, chat, names, left));
    sent('things', thingLine(ch, chat, names, left));
    sent('side', awayLine(ch, chat, names, left));
    // 5.1.45: what the hidden line's other: field said changed for good (a thing moved, a job lost, a door now locked).
    // It was asked every reply but only ever reached the History page, so once the reply left Claude's view it was gone.
    sent('changed', changedLine(ch, chat, left));
    // 5.1.45: his own words about who he is (self:), asked every reply but never sent back: now when the scene touches
    // them, or now and then. Hers stay on her pages (they're her thoughts).
    sent('self', selfLine(ch, chat, [...chat].reverse().find(m => m?.is_user)?.mes ?? ''));
    const takes = takesNow(ch, chat); if (takes.length) sent('takes', readingLine(takes, shortName(ch.name), shortName(playerName())));
    if (settingsFor(ch).repertoire !== false) sent('ways', repertoireNoteLine(ch, chat, takes));
    if (settingsFor(ch).recurring !== false) { const rl = recurringLine(ch, chat); if (rl.line) sent('recurring', rl.line); else if (rl.text) left('recurring', rl.text, rl.why); }
    if (settingsFor(ch).freedom !== false) { const fl = freedomLine(ch, chat, { settled: tagged }); if (fl.line) sent('freedom', fl.line); else if (fl.why) left('freedom', fl.text, fl.why); }
    const all = readings(ch, 'char', chat), agreed = all.filter(r => r.answer === 'yes' || r.answer === 'partly');
    for (const r of all) if (!r.answer) left('reading', r.text, 'waiting for your answer'); else if (r.answer === 'no') left('reading', r.text, 'you said no');
    if (agreed.length) sent('readings', `Moodweaver's reading of ${shortName(ch.name)}, which the player agreed with but which can still be wrong: ${agreed.slice(0, 3).map(r => `${r.text.toLowerCase()}${r.answer === 'partly' ? ' (partly)' : ''}`).join('; ')}.`);
    for (const f of forgotten().slice(0, 12)) left('removed', f.text || f.token, 'you removed it', f.token);
    return out;
}

const CHANGED_MAX = 4, CHANGED_FRESH = 4;
function changedLine(ch, chat, left) {
    const out = [], n = callName(ch.name), end = chat.length;
    for (const r of [...replies(ch, chat)].reverse()) for (const x of r.w.other ?? []) {
        if (end - r.pos <= CHANGED_FRESH) continue;
        const text = String(x.text ?? '').trim(); if (!text) continue;
        const item = { text, pos: r.pos, forget: `other|${text.toLowerCase().slice(0, 40)}` };
        if (!kept([item]).length || out.some(o => overlap(reasonWords(o.text), reasonWords(text)) >= 0.6)) continue;
        const whoName = x.who && !nameHit(x.who, ch.name) ? (nameHit(x.who, playerName()) ? callName(playerName()) : callName(x.who)) : x.who ? n : '';
        if (out.length >= CHANGED_MAX) { left('changed', text, 'four at most'); continue; }
        const line = !whoName || new RegExp(`^${whoName}\\b`, 'i').test(text) ? text : /^(?:he|she|they)\s/i.test(text) ? text.replace(/^(?:he|she|they)\s/i, `${whoName} `) : `${whoName}: ${text}`;
        out.push({ text, line });
    }
    return out.length ? `Changed for good earlier in the story, and still so unless the story undid it: ${out.map(o => short(o.line, 100)).join('; ')}.` : '';
}
function selfLine(ch, chat, said = '') {
    const s = selfImage(ch, 'char', chat), n = callName(ch.name); if (!s?.quote) return '';
    const touched = overlap(reasonWords(s.quote), reasonWords(said)) >= 0.34, fresh = chat.length - (s.pos ?? 0) <= 2;
    if (fresh || !(touched || Math.floor(chat.length / 2) % 5 === 0)) return '';
    return `How ${n} puts who ${n} is, in ${n}'s own words: \u201c${short(s.quote, 120)}\u201d. It can be true, half true or a story ${n} tells, and it is background, not a line to say again.`;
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
            const h = { name: shortName(name), stance: x.stance, how: x.how, from: x.from ? shortName(x.from) : '', wrong: x.wrong, grew: Boolean(src && FIRM[x.stance] > FIRM[src.stance]), pos: r.pos, last: r.pos, n: 1, against: x.against ? [x.against] : [] };
            // An echo (the same stance repeated from the note) keeps its old date, so it doesn't stay "fresh" forever,
            // but it counts as the belief being held again (4.4.0: conviction), and new doubts add up.
            if (was && was.stance === h.stance && was.wrong === h.wrong) { was.n = (was.n ?? 1) + 1; was.last = r.pos; if (x.against) was.against = [...new Set([...(was.against ?? []), x.against])].slice(-3); if (x.how && !was.how) was.how = x.how; continue; }
            // A change of stance keeps where it came from (was sure, now doubts), so reconsidering shows as a path.
            if (was) Object.assign(was, h, { was: was.stance, against: x.against ? [x.against] : was.stance === 'knows' || was.stance === 'believes' ? was.against ?? [] : [] }); else row.holders.push(h);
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
// 4.4.0: how firmly someone holds it, read from what the story showed (no meter): how often it's come up for them,
// what cut against it, where they came from, and whether it is still alive or has faded from not being touched.
//   active: held or reinforced in the last twelve messages, or the scene touches it; fading: a suspicion or belief nobody
//   has touched in twenty-five replies; it drops out of the note after forty unless the scene brings it back.
const FADE = 50, GONE = 80; // chat positions: about twenty-five and forty replies
export function conviction(h, now, touched = false) {
    const age = now - (h.last ?? h.pos), base = h.stance === 'knows' ? 'certain' : h.stance === 'believes' ? (h.n >= 3 ? 'sure' : h.how === 'tells themself' ? 'telling themself' : 'believes') : h.stance === 'suspects' ? (h.n >= 3 ? 'more and more suspects' : 'suspects') : h.stance === 'denies' ? (h.how === 'explains it away' ? 'explains away' : 'denies') : h.stance;
    const fading = !touched && h.stance !== 'knows' && h.stance !== 'denies' && age >= FADE;
    return { word: base, active: touched || age <= 12, fading, gone: fading && age >= GONE, doubts: (h.against ?? []).length };
}
function beliefLine(ch, chat, present, left = () => {}) {
    const now = chat.length, out = [];
    // The newest two messages: a claim they touch is live again, however old.
    const recent = chat.slice(-2).map(m => String(m?.mes ?? '').toLowerCase()).join(' '), names = new Set(present.flatMap(p => [...stems(p)])), touches = claim => { const ws = [...stems(claim)].filter(w => !names.has(w)); return ws.length > 0 && ws.filter(w => recent.includes(w)).length >= Math.ceil(ws.length / 2); };
    for (const b of beliefs(ch, chat)) {
    const pin = isPinned(b.forget), before = out.length;
    for (const h of b.holders) {
        if ((!present.some(p => nameHit(p, h.name)) && !pin) || h.stance === 'drops') continue;
        const touched = touches(b.claim), cv = conviction(h, now, touched), fresh = now - (h.last ?? h.pos) <= 12, odd = h.stance !== 'knows' || h.wrong;
        if (!fresh && !odd && !pin && !touched) continue;
        if (cv.gone && !pin) { left('belief', `${h.name}: ${b.claim}`, 'faded: nothing has touched it in a long while', b.forget); continue; }
        const word = h.wrong && h.stance !== 'denies' ? (h.n >= 3 ? 'is sure, wrongly, that' : 'wrongly believes') : cv.word === 'certain' ? 'knows' : cv.word;
        const path = h.was && h.was !== h.stance ? `, after ${h.was === 'knows' ? 'knowing' : h.was === 'believes' ? 'believing' : h.was === 'suspects' ? 'suspecting' : 'denying'} it` : '';
        const doubts = (h.against ?? []).length ? `, though ${h.against.slice(-2).join(' and ')} cut against it` : '';
        const what = `${word} ${b.claim}${path}${doubts}${cv.fading ? ' (half-forgotten now, unless something brings it back)' : ''}`;
        // 5.1.5: someone whose own secret this is already knows it (his falsified results), so he isn't listed as not knowing.
        const own = p => String((nameHit(p, ch.name) ? getState(ch) : nameHit(p, playerName()) ? getUserState() : null)?.secrets ?? '').split('\n').some(t => overlap(reasonWords(t), reasonWords(b.claim)) >= 0.5);
        const others = present.filter(p => !nameHit(p, h.name) && !own(p) && !b.holders.some(o => nameHit(o.name, p) && o.stance !== 'drops'));
        out.push({ pos: h.pos, odd: odd || pin, pin, text: `${h.name} ${what}${h.from ? ` (told by ${h.from}${h.grew ? ', who only suspected it' : ''})` : h.how && !['explains it away', 'tells themself'].includes(h.how) ? ` (${h.how})` : ''}${others.length && h.stance !== 'denies' ? `; nothing has shown ${others.map(p => callName(p)).join(' or ')} learning it` : ''}` });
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
// ---- Response repertoire (4.6.0) ----
// Each person's own ways of handling what they feel (engine/repertoire.js), from their traits, defences, attachment,
// ways of coping and what the story has shown them do (hidden-line `handled:`). Read from the chat, so swipes, edits
// and deletes change it with nothing to undo.
// handledSeen(ch, who): [{ situation, felt, did, way, pos }] oldest first, this person's only.
export function handledSeen(ch, who = 'char', chat = liveChat()) {
    if (!ch) return [];
    return memo(`handled:${who}`, stamp(ch, chat), () => {
        const name = holderName(ch, who), out = [];
        for (const r of replies(ch, chat)) for (const x of r.w.handled ?? []) {
            const mine = who === 'char' ? !x.who || nameHit(x.who, ch.name) : nameHit(x.who, name);
            if (mine) out.push({ ...x, pos: r.pos });
        }
        return out;
    });
}
// 5.1.1: what doesn't depend on the situation (attachment, strain, coping picks, who's watching, what the story showed)
// is worked out once and shared, so a list of every situation doesn't re-read stress a dozen times.
const waysBase = (ch, who, chat) => {
    const st = holderState(ch, who), seenAll = handledSeen(ch, who, chat);
    let attached = 0, strain = 0;
    if (who === 'char' || who === 'user') {
        try { attached = dials(ch, chat).find(d => d.key === 'a')?.[who]?.settles ?? 0; } catch { /* no bond */ }
        try { if (who === 'char') strain = stressNow(ch, chat)?.value ?? 0; } catch { /* no stress */ }
    }
    let copes = [];
    try { copes = copesOf(st).ids.map(id => String(id).split(':')[0]); } catch { /* none */ }
    return { copes, attached, strain, label: id => BY_ID[id]?.label ?? id, watched: getCast(ch).some(p => p.inScene && p.id !== who), seenAll };
};
const waysFrom = (base, chat, situation) => {
    const { seenAll, ...rest } = base;
    return { ...rest, seen: seenAll.filter(x => x.situation === situation).map(x => ({ way: x.way, did: x.did, age: chat.length - x.pos })) };
};
const waysOpts = (ch, who, chat, situation) => waysFrom(waysBase(ch, who, chat), chat, situation);
// repertoire(ch, who): every situation this person has known ways for, for a "How they handle things" list:
// [{ id, label, ways: [{ id, text, weight, from }], last: { did, pos, ago } | null }].
export function repertoire(ch, who = 'char', chat = liveChat()) {
    const st = holderState(ch, who); if (!ch || !st) return [];
    const base = waysBase(ch, who, chat);
    return SITUATION_IDS.map(id => {
        const ways = waysFor(id, st.moods ?? {}, waysFrom(base, chat, id)).filter(w => w.weight >= WAY_MIN).slice(0, 5);
        const l = base.seenAll.filter(x => x.situation === id).at(-1);
        return { id, label: SITUATIONS[id].label, ways, last: l ? { did: l.did, pos: l.pos, ago: chat.length - l.pos } : null };
    }).filter(x => x.ways.length || x.last);
}
// What the character is dealing with right now, if anything: a trigger in the player's newest message that wasn't in
// her previous five, else a feeling of theirs that rose in the newest reply and in none of the four before. One at
// most, so the same situation can't bring the line back reply after reply.
export function situationNow(ch, chat = liveChat(), takes = null) {
    if (!ch) return null;
    const said = chat.filter(m => m?.is_user && !sysMsg(m)).map(m => String(m.mes ?? '')), last = chat.filter(m => !sysMsg(m)).at(-1);
    if (last?.is_user) {
        const fired = takes?.length ? takes.map(t => t.trigger) : [];
        const recent = new Set(said.slice(-6, -1).flatMap(triggersIn)), now = [...fired, ...triggersIn(said.at(-1))].filter(t => !recent.has(t));
        const hit = SITUATION_IDS.find(id => SITUATIONS[id].trigger && now.includes(SITUATIONS[id].trigger));
        if (hit) return { id: hit, from: 'trigger' };
    }
    const mine = replies(ch, chat), rose = r => new Set((r?.w.moods ?? []).filter(x => x.delta >= 8 && !x.about).map(x => situationOf(x.name)).filter(Boolean));
    const a = rose(mine.at(-1)), b = new Set(mine.slice(-5, -1).flatMap(r => [...rose(r)]));
    const hit = [...a].find(id => !b.has(id));
    return hit ? { id: hit, from: 'feeling' } : null;
}
function repertoireNoteLine(ch, chat, takes) {
    const st = holderState(ch, 'char'); if (!st) return '';
    const s = situationNow(ch, chat, takes); if (!s) return '';
    const ways = waysFor(s.id, st.moods ?? {}, waysOpts(ch, 'char', chat, s.id));
    const l = handledSeen(ch, 'char', chat).filter(x => x.situation === s.id).at(-1);
    const last = l && chat.length - l.pos >= 4 ? { did: l.did, ago: chat.length - l.pos } : null;
    return repertoireLine(shortName(ch.name), shortName(playerName()), s.id, ways, last, chat.length, s.from);
}
// ---- Freedom and power in depth (4.7.0) ----
// What keeps each of them with the other, whether they chose it, could leave and believe they could, whether they want
// to stay, go or both (engine/freedom.js). From the hidden line's `stays:`, facts (captive, committed, kept...), holds
// the other one has, where their feelings came from, and the dials. Underlying only: no meters, nothing to set.
export function staysSeen(ch, who = 'char', chat = liveChat()) {
    if (!ch) return [];
    return memo(`stays:${who}`, stamp(ch, chat), () => {
        const name = holderName(ch, who), out = [];
        for (const r of replies(ch, chat)) for (const x of r.w.stays ?? []) {
            const mine = who === 'char' ? !x.who || nameHit(x.who, ch.name) : nameHit(x.who, name);
            if (mine) out.push({ ...x, pos: r.pos });
        }
        return out;
    });
}
export function freedom(ch, who = 'char', chat = liveChat()) {
    if (!ch || !['char', 'user'].includes(who)) return null;
    const side = who === 'char' ? 'c' : 'u', st = holderState(ch, who);
    let dial = {}; try { for (const d of dials(ch, chat)) dial[d.key] = d[who]?.now ?? 0; } catch { dial = {}; }
    const origins = {}; try { for (const r of reasons(ch, side, chat)) if (r.origin && r.d > 0) origins[r.origin] = (origins[r.origin] ?? 0) + r.d * (r.weight ?? 1); } catch { /* none */ }
    let holds = []; try { holds = (stringsNow(ch, chat) ?? []).filter(h => h.spent === null && h.holder === (who === 'char' ? 'u' : 'n')).map(h => h.text); } catch { holds = []; }
    const seen = staysSeen(ch, who, chat);
    return { ...freedomOf({ stays: seen, facts: st?.moods ?? {}, origins, holds, dials: dial }), since: seen.at(-1)?.pos ?? null };
}
export function powerNow(ch, chat = liveChat()) {
    const b = bondNow(ch, chat); if (!b) return null;
    let need = {}; try { for (const d of dials(ch, chat)) if (d.key === 'a') need = { c: d.char.now, u: d.user.now }; } catch { need = {}; }
    return powerKinds({ p: b.bd?.p ?? 0, l: b.bd?.l ?? 0, needC: need.c ?? 0, needU: need.u ?? 0 });
}
// The note's line: only when it can matter. A `stays:` in the last six replies, your newest message about leaving, or
// one reply in five while something real holds them (held by force, papers or a hold, or wanting to stay and go).
// 4.11.0 (New note test) opts.settled: worded as settled circumstance, nothing worked out for the player's character,
// power as circumstances only and never "even".
export function freedomLine(ch, chat = liveChat(), opts = {}) {
    const n = shortName(ch.name), u = shortName(playerName()), fc = freedom(ch, 'char', chat), fu = freedom(ch, 'user', chat), k = powerNow(ch, chat) ?? {};
    const plain = opts.settled === true;
    const parts = [freedomPart(n, fc, { plain }), freedomPart(u, fu, { plain, onlySaid: plain })].filter(Boolean), pw = powerPart(n, u, k, plain);
    if (plain) {
        const line = parts.length || pw ? `What keeps them${pw ? ', and who holds what' : ''}: ${[...parts, ...(pw ? [`${pw[0].toUpperCase()}${pw.slice(1)}`] : [])].join('. ')}.` : '';
        // 5.1.40: the same rest as below. On 5 this went every reply, so "Easterman holds the circumstances" sat in
        // every note of a captor story and kept the power in front.
        const fresh = [fc, fu].some(f => f?.since !== null && f?.since !== undefined && chat.length - f.since <= 6);
        const last = chat.filter(m => !sysMsg(m)).at(-1), leaving = last?.is_user && triggersIn(last.mes).includes('leaving');
        return fresh || leaving || turnOf(chat) % 5 === 0 ? { line } : { line: '', text: line, why: 'rests between changes (one reply in five)' };
    }
    if (!parts.length && !k.crossed) return { line: '' };
    const text = `${parts.join('. ')}${pw ? `${parts.length ? '. ' : ''}Power: ${pw}` : ''}`;
    const fresh = [fc, fu].some(f => f?.since !== null && f?.since !== undefined && chat.length - f.since <= 6);
    const last = chat.filter(m => !sysMsg(m)).at(-1), leaving = last?.is_user && triggersIn(last.mes).includes('leaving');
    const deep = [fc, fu].some(f => f && (f.wants === 'both' || f.ties.some(t => t.sort === 'held') || f.can !== f.thinks)) || k.crossed;
    if (!(fresh || leaving || (deep && turnOf(chat) % 5 === 0))) return { line: '', text, why: 'rests between changes (one reply in five)' };
    return { line: `What keeps them, and who holds what (circumstances, not a script; it can shift): ${text}.` };
}
// ---- What keeps happening between them (4.8.0) ----
// The active behavioural patterns layer (engine/recurring.js): pursuit and retreat, hurt then mending (the trauma-bond
// cycle when that runs), coming back to the same thing, rituals of sorts, going further, warming or cooling. From the
// side steps and their reasons, so it is history and it fades when it stops. [{ id, label, who: 'c'|'u'|'', count,
// first, last, since (in replies), state: 'forming'|'active'|'fading', text }].
export function recurring(ch, chat = liveChat()) {
    const b = bondNow(ch, chat); if (!b) return [];
    return memo('recurring', stamp(ch, chat, JSON.stringify(b.bond.sides ?? {}).length), () => {
        let pr = {}; try { pr = pronounsFor(ch, b.bond) ?? {}; } catch { pr = {}; }
        const names = { c: ch.name, u: playerName(), cp: pr.n, up: pr.u };
        const steps = b.list.map((x, i) => { const st = { i, pos: x.pos, c: x.s?.sd?.c ?? {}, u: x.s?.sd?.u ?? {}, why: { c: Object.fromEntries(Object.entries(x.s?.sd?.r?.c ?? {}).map(([k, r]) => [k, r.why]).filter(([, t]) => t)), u: Object.fromEntries(Object.entries(x.s?.sd?.r?.u ?? {}).map(([k, r]) => [k, r.why]).filter(([, t]) => t)) }, hd: x.s?.hd ?? [] }; st.acts = actsOf(st, names); return st; });
        let cycles = null; try { cycles = cyclesNow(ch, chat); } catch { cycles = null; }
        const n = shortName(ch.name), u = shortName(playerName());
        return recurringOf(steps, { now: steps.length - 1, cycles }).map(x => ({ ...x, text: patternText(x, n, u) }));
    });
}
// The note's line: a pattern goes when it has just become active (reached its count in the newest two replies), and
// active ones that moved lately go one reply in eight. Two at most. The trauma-bond cycle has its own line already.
export function recurringLine(ch, chat = liveChat()) {
    const all = recurring(ch, chat).filter(x => x.state !== 'fading' && !x.cycle);
    if (!all.length) return { line: '' };
    const fresh = all.filter(x => x.state === 'active' && x.since <= 1 && x.count === (x.need ?? 3));
    const pick = fresh.length ? fresh : turnOf(chat) % 8 === 0 ? all.filter(x => x.state === 'active' && x.since <= 6) : [];
    const text = all.slice(0, 2).map(x => x.text).join('; ');
    if (!pick.length) return { line: '', text, why: 'rests between changes (new ones go at once, the rest one reply in eight)' };
    return { line: `What has kept happening between them (history, not a plan; patterns break, and plenty of scenes are just ordinary): ${pick.slice(0, 2).map(x => x.text).join('; ')}.` };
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
