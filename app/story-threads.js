import { msgKey } from '../engine/rewind.js';
import { liveState } from './v5/view.js';
import { sysMsg } from '../engine/util.js';
// 3.1: strings, clocks, trauma bonds, turning points and Chekhov's shelf for the character and the player, read back
// from the hidden lines still in the chat (so a swipe takes its share with it) plus what was set by hand on Bond.
import { bondData, bondList, crimesNow, liveChat, secretsNow, weaveOf, writes } from './replies.js';
import { getCast, getState, getStoryState, getUserState, playerName } from './chat.js';
import { dialEffects } from '../engine/dials.js';
import { isV5 } from './v5/engine.js';
import { settingsFor as settings } from './settings.js';
import { paceOf } from '../engine/bond.js';
import { computeSides } from '../engine/sides.js';
import { crimeName } from '../engine/crimes.js';
import { readStrings, stringLedger, whoOf } from '../engine/strings.js';
import { lowerStart, sharedSecret } from '../engine/secrets.js';
import { SHAPE_CLOCKS, clockKey, cleanClocks, computeClocks } from '../engine/clocks.js';
import { computeCycle, responseOf } from '../engine/cycle.js';
import { contentWords, shelfOf, turningPoints } from '../engine/milestones.js';
import { stripWeave } from '../engine/weave.js';
import { webNow } from './web.js';
import { loreMarks } from './lore.js';
import { ctx, KEY } from './state.js';
import { AFFAIR_CLOCK_WORDS, affairClockLabel } from '../engine/affair.js';

// 4.0.7: what the player removed by hand (app/model.js forget): hidden unless a later reply brings it up again.
const gone = (token, pos) => { const e = ctx().chatMetadata?.[KEY]?.model?.gone?.[token]; return Boolean(e) && (pos ?? -1) <= e.at; };
const replies = (ch, chat) => { const mine = writes(ch), out = []; (chat ?? []).forEach((m, pos) => { if (!mine(m) || sysMsg(m)) return; const w = weaveOf(m); if (w) out.push({ pos, w, m }); }); return out; };

// Strings: from the hidden lines, secrets that are known, crimes the other knows of or helped with, and yours.
export function stringsNow(ch, chat = liveChat()) {
    if (!ch || settings().strings === false || !bondData(ch).on) return [];
    const n = ch.name, u = playerName(), bond = bondData(ch), steps = [], derived = [];
    for (const { pos, w } of replies(ch, chat)) for (const s of w.strings ?? []) { const who = whoOf(s.who, n, u); if (who) steps.push({ pos, who, act: s.act, text: s.text }); }
    const sec = secretsNow(ch, chat);
    // 3.13.15: a secret that names the other one ("having an affair with Lamb") is theirs together, so it's no hold
    // between them. The text reads "Easterman's secret: ..." (it used to read "knows ...", garbled after "holds");
    // the key stays the old one so a hold you let go or spent stays that way.
    for (const [list, holder, owner, other] of [[sec?.mine ?? [], 'u', n, u], [sec?.yours ?? [], 'n', u, n]]) for (const s of list)
        if (['known', 'used'].includes(s.state) && !sharedSecret(s.text, other)) derived.push({ holder, text: `${shortFirst(owner)}'s secret: ${lowerStart(s.title || s.text, [n, u])}`, keyText: `knows ${s.title || s.text}`, from: 'secret', at: s.at });
    // 3.2: holds saved to the lorebook come back when their entry fires.
    for (const m of loreMarks()) if (m.kind === 'string') for (const r of readStrings(m.line)) { const holder = whoOf(r.who, n, u); if (/^knows\s/i.test(r.text) && sharedSecret(r.text, holder === 'n' ? n : u)) continue; if (holder && r.act === 'hold') derived.push({ holder, text: r.text, from: 'lore', at: -1 }); }
    for (const c of crimesNow(ch, chat)?.crimes ?? []) {
        const what = `${crimeName(c).toLowerCase()}: ${c.what}`;
        // 3.14: a known crime that's also a known secret ("he killed his wife Margaret") is one hold, not two.
        const words = t => new Set(String(t ?? '').toLowerCase().match(/[a-z']{4,}/g) ?? []), cw = words(c.what);
        const twin = derived.some(d => d.holder === 'u' && d.from === 'secret' && [...words(d.text)].filter(x => cw.has(x)).length >= Math.min(2, cw.size));
        if (c.her === 'knows' && !twin) derived.push({ holder: 'u', text: `knows about the ${what}`, from: 'crime', at: c.pos });
        if (c.her === 'helped') { derived.push({ holder: 'u', text: `was there for the ${what}`, from: 'crime', at: c.pos }); derived.push({ holder: 'n', text: `made ${shortFirst(u)} part of the ${what}`, from: 'crime', at: c.pos }); }
    }
    // 3.11.0: evidence the player's character took is a hold in her hands.
    for (const e of crimesNow(ch, chat)?.evidence ?? []) if (e.state === 'taken') derived.push({ holder: 'u', text: `has ${e.t}`, from: 'evidence', at: e.at });
    // Marked spent by hand: holds only while the chat still reaches that point (a rewind takes it back).
    const spent = bond.stringsSpent ?? {}, len = chat?.length ?? 0;
    return stringLedger({ steps, derived, own: bond.strings ?? [], gone: new Set(bond.stringsGone ?? []) }).map(x => x.spent === null && Number.isFinite(spent[x.key]) && spent[x.key] < len ? { ...x, spent: spent[x.key] } : x).filter(x => !gone(`hold|${x.key}`, x.at));
}
const shortFirst = s => String(s ?? '').trim().split(/\s+/)[0];

// Clocks: the ones on Bond (yours, the story's and the shape's), where each stands now.
// 3.14: each reply's words are worked out once per version of its text, not on every redraw.
const wordCache = new WeakMap();
// 5.1.35: story text only (no hidden line, no tracker boxes), each word once, so one reply can't fill a clock by
// repeating a word or by what the notes asked about.
const wordsOf = m => { const hit = wordCache.get(m); if (hit && hit[0] === m.mes) return hit[1]; const ws = [...new Set(contentWords(stripWeave(m.mes ?? '').replace(/<(div|details|span|table)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')))]; wordCache.set(m, [m.mes, ws]); return ws; };
export function clocksNow(ch, chat = liveChat()) {
    if (!ch || settings().clocks === false || (!bondData(ch).on && !isV5(ch))) return [];
    const bond = bondData(ch), stored = cleanClocks(bond.clocks), rows = replies(ch, chat), present = [ch.name, playerName(), ...getCast(ch).filter(p => p.inScene).map(p => p.name)];
    // A clock the story names that isn't on the list yet starts where it was first named.
    const gone = new Set(bond.clocksGone ?? []), all = [...stored];
    for (const { pos, w } of rows) for (const t of w.clock ?? []) {
        const key = clockKey(t.name); if (gone.has(key) || all.some(c => c.key === key || key.includes(c.key) || c.key.includes(key))) continue;
        all.push(...cleanClocks([{ label: t.name.charAt(0).toUpperCase() + t.name.slice(1), size: 6, mode: settings().clockMode ?? 'ask', made: pos, who: [] }]));
    }
    const shapeAt = bond.shapeAt ?? {}, shapeOf = pos => { let best = ''; for (const [p, s] of Object.entries(shapeAt)) if (Number(p) <= pos) best = s; return best; };
    // 3.2: offscreen lives tick a clock at a time skip (by its kind, Found out and the rest).
    // 5.1.38: the affair's own clock takes the web's Found out ticks (the spouse noticing while they were apart).
    const affairLabels = all.filter(c => c.words === AFFAIR_CLOCK_WORDS).map(c => c.label);
    const away = new Map((webNow(ch, chat)?.away ?? []).map(a => [a.pos, a.items.filter(i => i.clock).flatMap(i => i.clock === 'Found out' && affairLabels.length ? affairLabels.map(name => ({ name, step: 1 })) : [{ name: i.clock, step: 1 }])]));
    // 5.1.33: a secret about the affair or the marriage that the story moves (suspected, known, out) ticks the affair's clock.
    // 5.1.35: only when it moves further out (suspected, then known, then out), not each time a reply repeats it.
    const RANK = { suspected: 1, known: 2, out: 3 }, reached = new Map();
    const affairClocks = all.filter(c => c.words === AFFAIR_CLOCK_WORDS), slip = w => (w.secrets ?? []).filter(st => RANK[st.state] && /\b(affair|sleeping|seeing|lover|married|wife|husband|between)\b/.test((st.words ?? []).join(' ')))
        .map(st => { const k = [...(st.words ?? [])].sort().join(' '), was = reached.get(k) ?? 0; if (RANK[st.state] > was) { reached.set(k, RANK[st.state]); return true; } return false; }).some(Boolean);
    const list = rows.map(({ pos, w, m }) => ({ pos, ticks: [...(w.clock ?? []), ...(away.get(pos) ?? []), ...(affairClocks.length && slip(w) ? affairClocks.map(c => ({ name: c.label, step: 1 })) : [])], shape: shapeOf(pos), words: wordsOf(m), present }));
    return computeClocks(all, list, { pace: bond.pace, now: (chat?.length ?? 1) - 1, wild: dialEffects(getStoryState(ch), { v5: isV5(ch) }).clocks });
}
// 3.14: a clock the notes added on their own goes again if the reply that brought its shape is swiped or deleted
// before you've touched it.
export function dropOrphanClocks(bond, chat) {
    const keys = new Set((chat ?? []).filter(m => !sysMsg(m)).map(msgKey)), clocks = cleanClocks(bond.clocks);
    const kept = clocks.filter(c => !c.mk || keys.has(c.mk) || c.approved !== null || c.extra);
    if (kept.length !== clocks.length) bond.clocks = kept;
}
// The shape's own clock, added the first time the pair is in that shape (unless you let it go). Returns true if added.
export function shapeClockFor(bond, shape, pos, mk = '') {
    const t = SHAPE_CLOCKS[shape]; if (!t || settings().clocks === false || settings().shapeClocks === false) return false;
    const key = clockKey(t[0]), clocks = cleanClocks(bond.clocks);
    if (clocks.some(c => c.key === key) || (bond.clocksGone ?? []).includes(key) || clocks.length >= 4) return false;
    bond.clocks = [...clocks, { label: t[0], size: t[1], words: t[2], shape, mode: settings().clockMode ?? 'ask', made: pos, who: [], mk }];
    return true;
}

// A web shape's clock (engine/web.js WEB_CLOCKS), named for its people so it only ticks while they're in the scene.
export function webClockFor(bond, shape, pos, mk = '') {
    const t = shape.clock; if (!t || settings().clocks === false || settings().shapeClocks === false) return false;
    const names = shape.people.map(k => k.charAt(0).toUpperCase() + k.slice(1)), label = `${t[0]}: ${names.slice(0, 3).join(', ')}`.slice(0, 40), key = clockKey(label), clocks = cleanClocks(bond.clocks);
    if (clocks.some(c => c.key === key) || (bond.clocksGone ?? []).includes(key) || clocks.length >= 6) return false;
    bond.clocks = [...clocks, { label, size: t[1], mode: settings().clockMode ?? 'ask', made: pos, who: names.slice(0, 3), mk }];
    return true;
}
// 5.1.33: an affair's own clock ("Margaret finds out"), added once when the note first sees the affair, unless you
// let it go. Slow and wordy on purpose (engine/affair.js AFFAIR_CLOCK_WORDS), so near misses stay rare.
export function affairClock(ch, spouse) {
    if (!ch || settings().clocks === false || settings().affairs === false) return false;
    const bond = bondData(ch), label = affairClockLabel(spouse), key = clockKey(label), clocks = cleanClocks(bond.clocks);
    if (clocks.some(c => c.key === key) || (bond.clocksGone ?? []).includes(key) || clocks.length >= 6) return false;
    bond.clocks = [...clocks, { label, size: 8, words: AFFAIR_CLOCK_WORDS, shape: '', mode: settings().clockMode ?? 'ask', made: Math.max(0, (liveChat()?.length ?? 1) - 1), who: [], mk: '' }];
    return true;
}
// Trauma bonds, both ways: the player bonded to the character, and the character to the player.
export function cyclesNow(ch, chat = liveChat()) {
    if (!ch || settings().traumaBonds === false || !bondData(ch).on) return null;
    const bond = bondData(ch), list = bondList(ch, chat), sides = computeSides(bond, list, paceOf(bond).cap);
    const steps = list.filter(x => x.s?.sd).map(x => ({ pos: x.pos, c: x.s.sd.c ?? {}, u: x.s.sd.u ?? {} }));
    const control = bond.pins?.p ?? Math.max(-100, Math.min(100, (bond.base?.p ?? 0) + list.reduce((t, x) => t + (x.s?.p ?? 0), 0))), alone = !getCast(ch).some(x => x.inScene);
    return {
        u: { ...computeCycle(steps.map(s => ({ pos: s.pos, me: s.u, them: s.c })), sides.u, { power: Math.max(0, control), alone }), response: responseOf(liveState('user', ch, chat)?.moods) },
        c: { ...computeCycle(steps.map(s => ({ pos: s.pos, me: s.c, them: s.u })), sides.c, { power: Math.max(0, -control), alone }), response: responseOf(liveState('char', ch, chat)?.moods) },
    };
}

// Turning points, from the hidden lines' "remember", weighed by how much the sides moved that reply.
export function pointsNow(ch, chat = liveChat()) {
    if (!ch || settings().turningPoints === false || !bondData(ch).on) return [];
    const list = bondList(ch, chat), weight = new Map(list.map(x => { const sd = x.s?.sd ?? {}; return [x.pos, ['c', 'u'].reduce((t, k) => t + Object.values(sd[k] ?? {}).reduce((a, v) => a + Math.abs(Number(v) || 0), 0), 0)]; }));
    // 3.2: turning points saved to the lorebook come back (from before this chat) when their entry fires.
    const fromLore = loreMarks().filter(m => m.kind === 'point').map(m => ({ pos: -1, text: m.line, weight: 0, lore: true }));
    return turningPoints([...fromLore, ...replies(ch, chat).filter(r => r.w.remember && !gone(`point|${r.pos}`, r.pos)).map(r => ({ pos: r.pos, text: r.w.remember, weight: weight.get(r.pos) ?? 0 }))]);
}
// Chekhov's shelf.
export function shelfNow(ch, chat = liveChat()) {
    if (!ch || settings().shelf === false || !bondData(ch).on) return [];
    const bond = bondData(ch), steps = [];
    for (const { pos, w } of replies(ch, chat)) { for (const t of w.planted ?? []) steps.push({ pos, act: 'plant', text: t }); for (const t of w.paid ?? []) steps.push({ pos, act: 'pay', text: t }); }
    return shelfOf(steps, bond.shelf ?? [], new Set(bond.shelfGone ?? []));
}
// How much each of the last replies moved things, for "gone flat".
export function movesNow(ch, chat = liveChat()) {
    return bondList(ch, chat).slice(-6).map(x => { const sd = x.s?.sd ?? {}; return ['c', 'u'].reduce((t, k) => t + Object.values(sd[k] ?? {}).reduce((a, v) => a + Math.abs(Number(v) || 0), 0), 0) + Math.abs(x.s?.f ?? 0) + Math.abs(x.s?.r ?? 0); });
}
