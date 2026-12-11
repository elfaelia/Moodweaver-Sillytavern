import { chatStamp, sysMsg } from '../engine/util.js';
// 3.2: the web, gathered from the chat (engine/web.js does the work). Read back each time, so a swipe or a rewind
// takes its share with it: hidden-line "web" steps, offscreen lives at each time skip, and the sliders as they are.
import { ROLE_BY_ID } from '../data/catalogue/roles.js';
import { bondData, liveChat, opinionsNow, weaveOf, writes } from './replies.js';
import { getCast, getState, getUserState, playerName, resolveRelationName } from './chat.js';
import { settingsFor as settings } from './settings.js';
import { KEY, ctx } from './state.js';
import { computeSides } from '../engine/sides.js';
import { paceOf } from '../engine/bond.js';
import { bondList } from './replies.js';
import { parseBoard, replyHours, skipIn } from '../engine/board.js';
import { REPLY_HOURS } from '../engine/moodpace.js';
import { loreTies } from './lore.js';
import { isV5, v5Meta } from './v5/engine.js';
import { liveState } from './v5/view.js';
import { sameName } from '../engine/report.js';
import { BY_ID } from '../data/catalogue.js';
import { dialEffects } from '../engine/dials.js';
import { getStoryState } from './chat.js';
import { TAG_WEB, buildWeb, isDormant, nodeKey, offscreenAt, webShapes } from '../engine/web.js';

const SCALE = 4;
// Sliders: each person's relationship list, and the shared ties on pairs.
function sliderLinks(ch) {
    const out = [], n = ch.name, u = playerName();
    const fromList = (owner, list) => { for (const r of list ?? []) { if (r.enabled === false) continue; const other = resolveRelationName(r.target); if (!other) continue;
        for (const [id, v] of Object.entries(r.moods ?? {})) if (v > 0 && TAG_WEB[id]) out.push({ a: owner, b: other, marks: TAG_WEB[id], size: v / 100, pos: -1 }); } };
    fromList(n, getState(ch)?.relationships); fromList(u, getUserState()?.relationships);
    const cast = getCast(ch); for (const p of cast) fromList(p.name, p.state?.relationships);
    // 5.1.36: the Bonds roles between the two of them (his boss, married to someone else) count like the tags they stand
    // for, each side its own half; a shared role both ways.
    for (const x of bondData(ch)?.roles ?? []) {
        const r = ROLE_BY_ID[x.id], t = r?.[5] ?? []; if (!t.length) continue;
        const [A, B] = x.dir === 'u' ? [u, n] : [n, u], add = (a, b, id) => { if (id && TAG_WEB[id]) out.push({ a, b, marks: TAG_WEB[id], size: 0.61, pos: -1 }); };
        if (r[3]) { for (const id of t) { add(A, B, id); add(B, A, id); } continue; }
        add(A, B, t[0]); add(B, A, t[1]); for (const id of t.slice(2)) { add(A, B, id); add(B, A, id); }
    }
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
    const c = as(s.c), u = as(s.u);
    // 5: the replies' reads no longer move the sides; the feelings each has toward the other (his from the story, hers
    // only what she set) add to what she set, so triangles and affairs still find the two of them.
    if (isV5(ch)) { mergeAimed(c, liveState('char', ch, chat), playerName()); mergeAimed(u, liveState('user', ch, chat), ch.name); }
    return [{ a: ch.name, b: playerName(), marks: c, size: 1, pos: -1 }, { a: playerName(), b: ch.name, marks: u, size: 1, pos: -1 }];
}
// Feelings aimed at someone, as web marks: wanting (w), good or bad will (g), fear (x).
const AIM = { love: 'w', desire: 'w', attachment: 'w', closeness: 'w', happy: 'g+', calm: 'g+', angry: 'g-', cruel: 'g-', cold: 'g-', scared: 'x' };
function mergeAimed(marks, st, other) {
    let w = 0, g = 0, x = 0;
    for (const [id, v] of Object.entries(st?.moods ?? {})) {
        if (!(v > 0) || !st.about?.[id] || !sameName(st.about[id], other)) continue;
        const k = AIM[BY_ID[id]?.category]; if (!k) continue;
        if (k === 'w') w = Math.max(w, v); else if (k === 'x') x = Math.max(x, v); else g += k === 'g+' ? v / 2 : -v;
    }
    marks.w = Math.max(marks.w, Math.round(w)); marks.x = Math.max(marks.x, Math.round(x)); marks.g = Math.max(-100, Math.min(100, Math.round(marks.g + g)));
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
    // 5: Who leads and Time speed up or slow down offscreen lives (the story dials' drift).
    const drift = isV5(ch) ? dialEffects(getStoryState(ch), { v5: true }).drift ?? 1 : 1;
    const key = [ch.avatar, chatStamp(chat), JSON.stringify(bond.sides ?? {}), JSON.stringify(bond.roles ?? []), JSON.stringify(cast.map(p => [p.name, p.inScene, p.state?.relationships])), JSON.stringify(getState(ch)?.relationships ?? []), JSON.stringify(getUserState()?.relationships ?? []), JSON.stringify(ctx().chatMetadata?.[KEY]?.pairs ?? {}), settings().offscreen, JSON.stringify(settings().webShapesOff ?? {}), settings().webQuiet, JSON.stringify(loreTies()), drift, isV5(ch) ? `${v5Meta(false)?.rev ?? 0}|${v5Meta(false)?.edits?.length ?? 0}` : ''].join('|');
    if (memo.key === key) return memo.val;
    const n = ch.name, u = playerName(), now = Math.max(0, (chat?.length ?? 1) - 1), quiet = Number(settings().webQuiet) || 30;
    const shown = s => nodeKey(s).replace(/^./, c => c.toUpperCase());
    const people = [{ key: nodeKey(n), name: shown(n), kind: 'n', inScene: true }, { key: nodeKey(u), name: shown(u), kind: 'u', inScene: true },
        ...cast.filter(p => p.name).map(p => ({ key: nodeKey(p.name), name: shown(p.name), kind: 'cast', inScene: Boolean(p.inScene), id: p.id }))];
    const base = [...loreTies(), ...sliderLinks(ch), ...opinionLinks(ch, chat), ...sideLinks(ch, chat)], steps = [], away = [], mine = writes(ch), off = settings().webShapesOff ?? {};
    const mode = settings().offscreen ?? 'subtle';
    const awayItems = (mes, prevMes, pos, hours, len) => {
        const t = ` ${String(mes).toLowerCase()} ${String(prevMes ?? '').toLowerCase()} `, keysNow = [...new Set([...people.map(p => p.key), ...[...base, ...steps].flatMap(l => [nodeKey(l.a), nodeKey(l.b)])])];
        const present = new Set([nodeKey(n), nodeKey(u), ...keysNow.filter(k => t.includes(` ${k} `) || t.includes(` ${k}'s `))]);
        const web = buildWeb(people, [...base, ...steps.filter(x => x.pos < pos)], seenIn(chat.slice(0, pos), keysNow));
        return offscreenAt(web, webShapes(web, off), present, { mode, hours, seed: pos * 7919 + len, quiet, now: pos });
    };
    (chat ?? []).forEach((m, pos) => {
        if (!mine(m) || sysMsg(m)) return; const w = weaveOf(m);
        for (const s of w?.web ?? []) steps.push({ ...s, scale: SCALE, pos });
        if (mode === 'off') return;
        const prev = chat[pos - 1], herSkip = prev?.is_user ? skipIn(prev.mes) : 0;
        // 5.1.38: a skip in her message is told before the reply that covers it (pendingAway, worked out from her message
        // alone), so here it is worked out the same way and not sent a second time.
        const fromHer = herSkip > 0 && herSkip >= skipIn(m.mes) && herSkip * drift >= 3;
        const hours = fromHer ? herSkip : Math.max(skipIn(m.mes), herSkip, replyHours(prev ? parseBoard(prev.mes) : null, parseBoard(m.mes), REPLY_HOURS) || 0);
        if (hours * drift < 3) return;
        const items = awayItems(fromHer ? '' : m.mes, prev?.mes ?? '', pos, hours * drift, fromHer ? String(prev.mes).length : String(m.mes).length);
        if (!items.length) return;
        away.push({ pos, items, fromHer });
        for (const it of items) for (const l of it.links) steps.push({ ...l, scale: 2, pos });
    });
    const links = [...base, ...steps];
    const keys = [...new Set([...people.map(p => p.key), ...links.flatMap(l => [nodeKey(l.a), nodeKey(l.b)])])];
    const web = buildWeb(people, links, seenIn(chat, keys));
    const shapes = webShapes(web, off), present = new Set(people.filter(p => p.inScene).map(p => p.key));
    const scene = ` ${(chat ?? []).slice(-2).map(m => String(m.mes ?? '').toLowerCase()).join(' ')} `, named = new Set(keys.filter(k => scene.includes(` ${k} `) || scene.includes(` ${k}'s `)));
    for (const node of web.nodes.values()) node.dormant = isDormant(node, now, quiet) && !named.has(node.key);
    // 5.1.38: her newest message skips time ("three days later"): what happened offscreen goes with the reply that covers it.
    const last = chat?.at(-1), skipNext = last?.is_user && mode !== 'off' ? skipIn(last.mes) * drift : 0;
    const pending = skipNext >= 3 ? awayItems('', last.mes, chat.length, skipNext, String(last.mes).length) : [];
    memo.key = key; memo.val = { web, shapes, away, present, named, now, pending };
    return memo.val;
}
