// 3.1: strings, clocks, trauma bonds, turning points and Chekhov's shelf for the character and the player, read back
// from the hidden lines still in the chat (so a swipe takes its share with it) plus what was set by hand on Bond.
import { bondData, bondList, crimesNow, liveChat, secretsNow, weaveOf, writes } from './replies.js';
import { getCast, getState, getStoryState, getUserState, playerName } from './chat.js';
import { dialEffects } from '../engine/dials.js';
import { settings } from './settings.js';
import { paceOf } from '../engine/bond.js';
import { computeSides } from '../engine/sides.js';
import { crimeLabel } from '../engine/crimes.js';
import { readStrings, stringLedger, whoOf } from '../engine/strings.js';
import { SHAPE_CLOCKS, clockKey, cleanClocks, computeClocks } from '../engine/clocks.js';
import { computeCycle, responseOf } from '../engine/cycle.js';
import { contentWords, shelfOf, turningPoints } from '../engine/milestones.js';
import { webNow } from './web.js';
import { loreMarks } from './lore.js';

const replies = (ch, chat) => { const mine = writes(ch), out = []; (chat ?? []).forEach((m, pos) => { if (!mine(m) || m.is_system) return; const w = weaveOf(m); if (w) out.push({ pos, w, m }); }); return out; };

// Strings: from the hidden lines, secrets that are known, crimes the other knows of or helped with, and yours.
export function stringsNow(ch, chat = liveChat()) {
    if (!ch || settings().strings === false || !bondData(ch).on) return [];
    const n = ch.name, u = playerName(), bond = bondData(ch), steps = [], derived = [];
    for (const { pos, w } of replies(ch, chat)) for (const s of w.strings ?? []) { const who = whoOf(s.who, n, u); if (who) steps.push({ pos, who, act: s.act, text: s.text }); }
    const sec = secretsNow(ch, chat);
    for (const s of sec?.mine ?? []) if (['known', 'used'].includes(s.state)) derived.push({ holder: 'u', text: `knows ${s.title || s.text}`, from: 'secret', at: s.at });
    for (const s of sec?.yours ?? []) if (['known', 'used'].includes(s.state)) derived.push({ holder: 'n', text: `knows ${s.title || s.text}`, from: 'secret', at: s.at });
    // 3.2: holds saved to the lorebook come back when their entry fires.
    for (const m of loreMarks()) if (m.kind === 'string') for (const r of readStrings(m.line)) { const holder = whoOf(r.who, n, u); if (holder && r.act === 'hold') derived.push({ holder, text: r.text, from: 'lore', at: -1 }); }
    for (const c of crimesNow(ch, chat)?.crimes ?? []) {
        const what = `${crimeLabel(c.kind).toLowerCase()}: ${c.what}`;
        if (c.her === 'knows') derived.push({ holder: 'u', text: `knows about the ${what}`, from: 'crime', at: c.pos });
        if (c.her === 'helped') { derived.push({ holder: 'u', text: `was there for the ${what}`, from: 'crime', at: c.pos }); derived.push({ holder: 'n', text: `made ${shortFirst(u)} part of the ${what}`, from: 'crime', at: c.pos }); }
    }
    // 3.11.0: evidence the player's character took is a hold in her hands.
    for (const e of crimesNow(ch, chat)?.evidence ?? []) if (e.state === 'taken') derived.push({ holder: 'u', text: `has ${e.t}`, from: 'evidence', at: e.at });
    // Marked spent by hand: holds only while the chat still reaches that point (a rewind takes it back).
    const spent = bond.stringsSpent ?? {}, len = chat?.length ?? 0;
    return stringLedger({ steps, derived, own: bond.strings ?? [], gone: new Set(bond.stringsGone ?? []) }).map(x => x.spent === null && Number.isFinite(spent[x.key]) && spent[x.key] < len ? { ...x, spent: spent[x.key] } : x);
}
const shortFirst = s => String(s ?? '').trim().split(/\s+/)[0];

// Clocks: the ones on Bond (yours, the story's and the shape's), where each stands now.
export function clocksNow(ch, chat = liveChat()) {
    if (!ch || settings().clocks === false || !bondData(ch).on) return [];
    const bond = bondData(ch), stored = cleanClocks(bond.clocks), rows = replies(ch, chat), present = [ch.name, playerName(), ...getCast(ch).filter(p => p.inScene).map(p => p.name)];
    // A clock the story names that isn't on the list yet starts where it was first named.
    const gone = new Set(bond.clocksGone ?? []), all = [...stored];
    for (const { pos, w } of rows) for (const t of w.clock ?? []) {
        const key = clockKey(t.name); if (gone.has(key) || all.some(c => c.key === key || key.includes(c.key) || c.key.includes(key))) continue;
        all.push(...cleanClocks([{ label: t.name.charAt(0).toUpperCase() + t.name.slice(1), size: 6, mode: settings().clockMode ?? 'ask', made: pos, who: [] }]));
    }
    const shapeAt = bond.shapeAt ?? {}, shapeOf = pos => { let best = ''; for (const [p, s] of Object.entries(shapeAt)) if (Number(p) <= pos) best = s; return best; };
    // 3.2: offscreen lives tick a clock at a time skip (by its kind, Found out and the rest).
    const away = new Map((webNow(ch, chat)?.away ?? []).map(a => [a.pos, a.items.filter(i => i.clock).map(i => ({ name: i.clock, step: 1 }))]));
    const list = rows.map(({ pos, w, m }) => ({ pos, ticks: [...(w.clock ?? []), ...(away.get(pos) ?? [])], shape: shapeOf(pos), words: contentWords(m.mes), present }));
    return computeClocks(all, list, { pace: bond.pace, now: (chat?.length ?? 1) - 1, wild: dialEffects(getStoryState(ch)).clocks });
}
// The shape's own clock, added the first time the pair is in that shape (unless you let it go). Returns true if added.
export function shapeClockFor(bond, shape, pos) {
    const t = SHAPE_CLOCKS[shape]; if (!t || settings().clocks === false || settings().shapeClocks === false) return false;
    const key = clockKey(t[0]), clocks = cleanClocks(bond.clocks);
    if (clocks.some(c => c.key === key) || (bond.clocksGone ?? []).includes(key) || clocks.length >= 4) return false;
    bond.clocks = [...clocks, { label: t[0], size: t[1], words: t[2], shape, mode: settings().clockMode ?? 'ask', made: pos, who: [] }];
    return true;
}

// A web shape's clock (engine/web.js WEB_CLOCKS), named for its people so it only ticks while they're in the scene.
export function webClockFor(bond, shape, pos) {
    const t = shape.clock; if (!t || settings().clocks === false || settings().shapeClocks === false) return false;
    const names = shape.people.map(k => k.charAt(0).toUpperCase() + k.slice(1)), label = `${t[0]}: ${names.slice(0, 3).join(', ')}`.slice(0, 40), key = clockKey(label), clocks = cleanClocks(bond.clocks);
    if (clocks.some(c => c.key === key) || (bond.clocksGone ?? []).includes(key) || clocks.length >= 6) return false;
    bond.clocks = [...clocks, { label, size: t[1], mode: settings().clockMode ?? 'ask', made: pos, who: names.slice(0, 3) }];
    return true;
}
// Trauma bonds, both ways: the player bonded to the character, and the character to the player.
export function cyclesNow(ch, chat = liveChat()) {
    if (!ch || settings().traumaBonds === false || !bondData(ch).on) return null;
    const bond = bondData(ch), list = bondList(ch, chat), sides = computeSides(bond, list, paceOf(bond).cap);
    const steps = list.filter(x => x.s?.sd).map(x => ({ pos: x.pos, c: x.s.sd.c ?? {}, u: x.s.sd.u ?? {} }));
    const control = bond.pins?.p ?? Math.max(-100, Math.min(100, (bond.base?.p ?? 0) + list.reduce((t, x) => t + (x.s?.p ?? 0), 0))), alone = !getCast(ch).some(x => x.inScene);
    return {
        u: { ...computeCycle(steps.map(s => ({ pos: s.pos, me: s.u, them: s.c })), sides.u, { power: Math.max(0, control), alone }), response: responseOf(getUserState()?.moods) },
        c: { ...computeCycle(steps.map(s => ({ pos: s.pos, me: s.c, them: s.u })), sides.c, { power: Math.max(0, -control), alone }), response: responseOf(getState(ch)?.moods) },
    };
}

// Turning points, from the hidden lines' "remember", weighed by how much the sides moved that reply.
export function pointsNow(ch, chat = liveChat()) {
    if (!ch || settings().turningPoints === false || !bondData(ch).on) return [];
    const list = bondList(ch, chat), weight = new Map(list.map(x => { const sd = x.s?.sd ?? {}; return [x.pos, ['c', 'u'].reduce((t, k) => t + Object.values(sd[k] ?? {}).reduce((a, v) => a + Math.abs(Number(v) || 0), 0), 0)]; }));
    // 3.2: turning points saved to the lorebook come back (from before this chat) when their entry fires.
    const fromLore = loreMarks().filter(m => m.kind === 'point').map(m => ({ pos: -1, text: m.line, weight: 0, lore: true }));
    return turningPoints([...fromLore, ...replies(ch, chat).filter(r => r.w.remember).map(r => ({ pos: r.pos, text: r.w.remember, weight: weight.get(r.pos) ?? 0 }))]);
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
