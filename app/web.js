// 3.2: the web, gathered from the chat (engine/web.js does the work). Read back each time, so a swipe or a rewind
// takes its share with it: hidden-line "web" steps, offscreen lives at each time skip, and the sliders as they are.
import { bondData, liveChat, opinionsNow, weaveOf, writes } from './replies.js';
import { getCast, getState, getUserState, playerName, resolveRelationName } from './chat.js';
import { settings } from './settings.js';
import { KEY, ctx } from './state.js';
import { computeSides } from '../engine/sides.js';
import { paceOf } from '../engine/bond.js';
import { bondList } from './replies.js';
import { parseBoard, replyHours, skipIn } from '../engine/board.js';
import { REPLY_HOURS } from '../engine/moodpace.js';
import { loreTies } from './lore.js';
import { TAG_WEB, buildWeb, isDormant, nodeKey, offscreenAt, webShapes } from '../engine/web.js';

const SCALE = 4;
// Sliders: each person's relationship list, and the shared ties on pairs.
function sliderLinks(ch) {
    const out = [], n = ch.name, u = playerName();
    const fromList = (owner, list) => { for (const r of list ?? []) { if (r.enabled === false) continue; const other = resolveRelationName(r.target); if (!other) continue;
        for (const [id, v] of Object.entries(r.moods ?? {})) if (v > 0 && TAG_WEB[id]) out.push({ a: owner, b: other, marks: TAG_WEB[id], size: v / 100, pos: -1 }); } };
    fromList(n, getState(ch)?.relationships); fromList(u, getUserState()?.relationships);
    const cast = getCast(ch); for (const p of cast) fromList(p.name, p.state?.relationships);
    const nameOf = id => id === 'user' ? u : id === `char:${ch.avatar}` ? n : id.startsWith('cast:') ? cast.find(p => `cast:${p.id}` === id)?.name : (ctx().characters ?? []).find(c => `char:${c.avatar}` === id)?.name;
    for (const pair of Object.values(ctx().chatMetadata?.[KEY]?.pairs ?? {})) {
        const [a, b] = (pair.members ?? []).map(nameOf); if (!a || !b || pair.enabled === false) continue;
        for (const [id, v] of Object.entries(pair.moods ?? {})) if (v > 0 && TAG_WEB[id]) out.push({ a, b, marks: TAG_WEB[id], size: v / 100, pos: -1 }, { a: b, b: a, marks: TAG_WEB[id], size: v / 100, pos: -1 });
    }
    return out;
}
// The character and the player: their two sides, as web dials.
function sideLinks(ch, chat) {
    const bond = bondData(ch); if (!bond.on) return [];
    const s = computeSides(bond, bondList(ch, chat), paceOf(bond).cap), as = d => ({ w: Math.round(((d.d ?? 0) + (d.a ?? 0)) / 2), g: d.g ?? 0, t: d.t ?? 0, x: d.x ?? 0 });
    return [{ a: ch.name, b: playerName(), marks: as(s.c), size: 1, pos: -1 }, { a: playerName(), b: ch.name, marks: as(s.u), size: 1, pos: -1 }];
}
const opinionLinks = (ch, chat) => opinionsNow(ch, chat).map(o => ({ a: ch.name, b: o.name, marks: { g: 1, ...(o.score >= 35 ? { w: 0.5 } : {}) }, size: o.score, pos: -1 }));
// When each person was last named, by first name.
function seenIn(chat, keys) {
    const seen = {};
    (chat ?? []).forEach((m, pos) => { const t = ` ${String(m.mes ?? '').toLowerCase().replace(/[^a-z\u00e0-\u00ff']+/g, ' ')} `; for (const k of keys) if (t.includes(` ${k} `) || t.includes(` ${k}'s `)) seen[k] = pos; });
    return seen;
}
const memo = { key: '', val: null };
// The web now: { web, shapes, away: [{ pos, items }], present, named, now }.
export function webNow(ch, chat = liveChat()) {
    if (!ch || settings().web === false || !bondData(ch).on) return null;
    const cast = getCast(ch), bond = bondData(ch);
    const key = [ch.avatar, chat?.length, (chat ?? []).reduce((t, m) => t + String(m.mes ?? '').length, 0), chat?.at(-1)?.swipe_id, JSON.stringify(bond.sides ?? {}), JSON.stringify(cast.map(p => [p.name, p.inScene, p.state?.relationships])), JSON.stringify(getState(ch)?.relationships ?? []), JSON.stringify(getUserState()?.relationships ?? []), JSON.stringify(ctx().chatMetadata?.[KEY]?.pairs ?? {}), settings().offscreen, JSON.stringify(settings().webShapesOff ?? {}), settings().webQuiet, JSON.stringify(loreTies())].join('|');
    if (memo.key === key) return memo.val;
    const n = ch.name, u = playerName(), now = Math.max(0, (chat?.length ?? 1) - 1), quiet = Number(settings().webQuiet) || 30;
    const people = [{ key: nodeKey(n), name: n.split(/\s+/)[0], kind: 'n', inScene: true }, { key: nodeKey(u), name: u.split(/\s+/)[0], kind: 'u', inScene: true },
        ...cast.filter(p => p.name).map(p => ({ key: nodeKey(p.name), name: p.name.split(/\s+/)[0], kind: 'cast', inScene: Boolean(p.inScene), id: p.id }))];
    const base = [...loreTies(), ...sliderLinks(ch), ...opinionLinks(ch, chat), ...sideLinks(ch, chat)], steps = [], away = [], mine = writes(ch), off = settings().webShapesOff ?? {};
    const mode = settings().offscreen ?? 'subtle';
    (chat ?? []).forEach((m, pos) => {
        if (!mine(m) || m.is_system) return; const w = weaveOf(m);
        for (const s of w?.web ?? []) steps.push({ ...s, scale: SCALE, pos });
        if (mode === 'off') return;
        const prev = chat[pos - 1], hours = Math.max(skipIn(m.mes), skipIn(prev?.is_user ? prev.mes : ''), replyHours(prev ? parseBoard(prev.mes) : null, parseBoard(m.mes), REPLY_HOURS) || 0);
        if (hours < 3) return;
        const t = ` ${String(m.mes).toLowerCase()} ${String(prev?.mes ?? '').toLowerCase()} `, keysNow = [...new Set([...people.map(p => p.key), ...[...base, ...steps].flatMap(l => [nodeKey(l.a), nodeKey(l.b)])])];
        const present = new Set([nodeKey(n), nodeKey(u), ...keysNow.filter(k => t.includes(` ${k} `) || t.includes(` ${k}'s `))]);
        const web = buildWeb(people, [...base, ...steps], seenIn(chat.slice(0, pos), keysNow));
        const items = offscreenAt(web, webShapes(web, off), present, { mode, hours, seed: pos * 7919 + String(m.mes).length, quiet, now: pos });
        if (!items.length) return;
        away.push({ pos, items });
        for (const it of items) for (const l of it.links) steps.push({ ...l, scale: 2, pos });
    });
    const links = [...base, ...steps];
    const keys = [...new Set([...people.map(p => p.key), ...links.flatMap(l => [nodeKey(l.a), nodeKey(l.b)])])];
    const web = buildWeb(people, links, seenIn(chat, keys));
    const shapes = webShapes(web, off), present = new Set(people.filter(p => p.inScene).map(p => p.key));
    const scene = ` ${(chat ?? []).slice(-2).map(m => String(m.mes ?? '').toLowerCase()).join(' ')} `, named = new Set(keys.filter(k => scene.includes(` ${k} `) || scene.includes(` ${k}'s `)));
    for (const node of web.nodes.values()) node.dormant = isDormant(node, now, quiet) && !named.has(node.key);
    memo.key = key; memo.val = { web, shapes, away, present, named, now };
    return memo.val;
}
