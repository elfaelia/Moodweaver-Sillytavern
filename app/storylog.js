// 4.0: the Story log, chat side (engine/storylog.js reads one hidden line).
//   storyLog(ch)        every reply of this character, newest last, with what happened in it. Read-only, kept until
//                       the chat changes (chatStamp).
//   recordPoint(ch, m)  after a reply is taken in, the values it left behind go on that exact swipe
//                       (message.extra.moodweaver_pt, which SillyTavern keeps per swipe), for graphs and compare.
//   swipesOf(m)         every swipe of one reply: its opening words, what happened, the values it left.
//   leaveOut(m, on)     "Leave out of the story": the reply stays in the chat (and in what Claude reads) but its
//                       changes don't count. Different from SillyTavern's hide, which keeps it from Claude but counts.
import { liveState } from './v5/view.js';
import { eventsOf, pointDiff, pointOf } from '../engine/storylog.js';
import { hasWeave, parseWeave, stripWeave } from '../engine/weave.js';
import { chatStamp, shortName, stMsg, sysMsg } from '../engine/util.js';
import { msgKey } from '../engine/rewind.js';
import { computeBond, dynamicRows, paceOf } from '../engine/bond.js';
import { discover } from '../engine/discovery.js';
import { computeSides } from '../engine/sides.js';
import { getState, getUserState, playerName } from './chat.js';
import { run } from './state.js';
import { bondData, bondList, liveChat, stressNow, weaveOf, writes } from './replies.js';

export const PT = 'moodweaver_pt', OUT = 'moodweaver_out';
export const leftOut = m => m?.extra?.[OUT] === true;
const prose = text => stripWeave(String(text ?? '')).replace(/<div[^>]*ihyll[\s\S]*?<\/div>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

let memo = { key: '', list: [] };
export function storyLog(ch, chat = liveChat()) {
    if (!ch) return [];
    const key = `${ch.avatar}|${chatStamp(chat)}`;
    if (memo.key === key) return memo.list;
    const mine = writes(ch), n = ch.name, u = playerName(), list = [];
    (chat ?? []).forEach((m, pos) => {
        if (!mine(m) || stMsg(m)) return;
        const w = weaveOf(m);
        list.push({ pos, key: msgKey(m), swipes: Array.isArray(m.swipes) ? m.swipes.length : 1, swipe: m.swipe_id ?? 0, hidden: Boolean(m.is_system), out: leftOut(m),
            read: Boolean(w), events: eventsOf(w, n, u), point: m.extra?.[PT] ?? null, said: prose(m.mes).slice(0, 140) });
    });
    memo = { key, list };
    return list;
}

// The values after this reply, written onto the swipe on show. Called once a reply has been taken in.
export function recordPoint(ch, m, chat = liveChat()) {
    if (!ch || !m || m.is_user) return null;
    try {
        const bond = bondData(ch), at = chat.indexOf(m), st = liveState('char', ch, chat), me = liveState('user', ch, chat);
        // The whole chat when this is its newest message, so the memoised bond list is reused.
        const upTo = at >= 0 && at < chat.length - 1 ? chat.slice(0, at + 1) : chat, list = bond.on ? bondList(ch, upTo) : [];
        const sides = bond.on ? computeSides(bond, list, paceOf(bond).cap) : null;
        const stress = stressNow(ch, upTo)?.value ?? null;
        // The dynamic (and control, pull) are filled in by the note, which works the dynamic out anyway (fillPoint).
        const pt = pointOf({ his: st?.enabled ? st.moods : {}, yours: me?.enabled ? me.moods : {}, sides, stress, at: Math.max(0, at) });
        if (bond.on && bond.extra) pt.pend = 1;
        m.extra ??= {}; m.extra[PT] = pt;
        // SillyTavern keeps one extra per swipe and copies between them on a swipe; write the swipe's own copy too.
        const info = Array.isArray(m.swipe_info) ? m.swipe_info[m.swipe_id ?? 0] : null;
        if (info && typeof info === 'object') { info.extra ??= {}; info.extra[PT] = pt; }
        return pt;
    } catch (err) { console.warn('[Moodweaver] story point', err); return null; }
}

// The note has just worked out the dynamic for this chat: put it on the newest reply's point if it's waiting.
export function fillPoint(ch, chat, bd) {
    if (!ch || !bd || !Array.isArray(chat)) return;
    const mine = writes(ch), m = chat.findLast(x => mine(x) && !sysMsg(x)), pt = m?.extra?.[PT];
    if (!pt?.pend) return;
    const r = v => typeof v === 'number' ? Math.round(v) : undefined;
    const done = { ...pt, p: r(bd.p), l: r(bd.l), dy: bd.dynamic?.name || undefined, df: (bd.fits ?? []).map(x => x.name).filter(x => x && x !== bd.dynamic?.name).slice(0, 3), du: bd.under?.name && bd.under.name !== bd.dynamic?.name ? bd.under.name : undefined, ...(bd.dynamic?.toward ? { dh: 1 } : {}) };
    delete done.pend;
    m.extra[PT] = done;
    run.uiRev = (run.uiRev ?? 0) + 1;
    const info = Array.isArray(m.swipe_info) ? m.swipe_info[m.swipe_id ?? 0] : null;
    if (info && typeof info === 'object') { info.extra ??= {}; info.extra[PT] = done; }
}

// Every swipe of one reply, for swipe compare. Each swipe's own values come from its own extra.
export function swipesOf(ch, m) {
    if (!m) return [];
    const texts = Array.isArray(m.swipes) && m.swipes.length ? m.swipes : [m.mes];
    const on = m.swipe_id ?? 0, n = ch?.name ?? '', u = playerName();
    const rows = texts.map((text, i) => {
        const w = typeof text === 'string' && hasWeave(text) ? parseWeave(text) : null;
        const point = i === on ? m.extra?.[PT] ?? m.swipe_info?.[i]?.extra?.[PT] ?? null : m.swipe_info?.[i]?.extra?.[PT] ?? null;
        return { i, on: i === on, said: prose(text).slice(0, 220), read: Boolean(w), events: eventsOf(w, n, u), point };
    });
    const here = rows.find(r => r.on)?.point ?? null;
    for (const r of rows) r.diff = r.on ? [] : pointDiff(here, r.point);
    return rows;
}

// The newest reply with more than one swipe (the one you'd compare), or null.
export function compareTarget(ch, chat = liveChat()) {
    const mine = writes(ch);
    for (let i = chat.length - 1; i >= 0 && i >= chat.length - 3; i--) { const m = chat[i]; if (mine(m) && !sysMsg(m) && Array.isArray(m.swipes) && m.swipes.length > 1) return m; }
    return null;
}

export function leaveOut(m, on) {
    if (!m) return;
    m.extra ??= {};
    if (on) m.extra[OUT] = true; else { delete m.extra[OUT]; m.extra.moodweaver_redo = true; }
    const info = Array.isArray(m.swipe_info) ? m.swipe_info[m.swipe_id ?? 0] : null;
    if (info && typeof info === 'object') { info.extra ??= {}; if (on) info.extra[OUT] = true; else delete info.extra[OUT]; }
}

// 4.0: which dynamics the story keeps showing (engine/discovery.js), weighed from each reply's point.
// Replies from before 4.0 have no point: the newest BACKFILL of them get a rough one read from the meters
// alone (marked bf, weighs less), kept in memory only, so opening an old chat still shows something.
const BACKFILL = 60, rough = new Map();
let groups = null, seenMemo = { key: '', list: [] };
const groupOf = name => { groups ??= new Map(dynamicRows().map(r => [r[0], r[3] ?? ''])); return groups.get(name) ?? ''; };
export function dynamicsSeen(ch, chat = liveChat()) {
    if (!ch) return [];
    const bond = bondData(ch);
    if (!bond.on || !bond.extra) return [];
    const key = `${ch.avatar}|${chatStamp(chat)}|${bond.pace}|${(bond.blocked ?? []).length}`;
    if (seenMemo.key === key) return seenMemo.list;
    const log = storyLog(ch, chat), n = shortName(ch.name), u = shortName(playerName());
    let list = null;
    const rows = log.map((r, i) => {
        if (r.point?.dy || i < log.length - BACKFILL || !r.read) return r;
        const m = chat[r.pos], k = `${ch.avatar}|${msgKey(m)}`;
        if (!rough.has(k)) {
            try {
                list ??= bondList(ch, chat);
                const bd = computeBond(bond, r.pos + 1, n, u, null, list.filter(x => x.pos <= r.pos), true);
                rough.set(k, { v: 1, bf: 1, at: r.pos, dy: bd.dynamic?.name ?? '', du: bd.underRaw?.name && bd.underRaw.name !== bd.dynamic?.name ? bd.underRaw.name : undefined });
            } catch { rough.set(k, null); }
            if (rough.size > 2000) rough.delete(rough.keys().next().value);
        }
        return { ...r, point: rough.get(k) ?? r.point };
    });
    // "Strangers" is the fallback when nothing fits, not something the story shows.
    const real = name => name && name !== 'Strangers' ? name : undefined;
    const clean = rows.map(r => r.point ? { ...r, point: { ...r.point, dy: real(r.point.dy), du: real(r.point.du), df: (r.point.df ?? []).filter(real) } } : r);
    seenMemo = { key, list: discover(clean, groupOf, bond.pace) };
    return seenMemo.list;
}
export const __clearSeen = () => { seenMemo = { key: '', list: [] }; rough.clear(); };
