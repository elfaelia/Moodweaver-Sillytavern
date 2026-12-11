// Moodweaver 5: a person as the rest of Moodweaver reads them. A copy of what the player saved (traits, Mind, facts,
// skills, voice, profile...) with the feelings and the story's facts from the version 5 world on top. It is never
// saved: writes to the player's settings go to the saved state as always (app/chat.js), and feelings set by hand go
// to version 5's own edits (setFeel5).
import { placesFrom } from '../../engine/inventory.js';
import { his } from '../../engine/intake.js';
import { BY_ID, analysed } from '../../data/catalogue.js';
import { sameName } from '../../engine/report.js';
import { liveChat, weaveOf } from '../replies.js';
import { storyBed } from '../../engine/v5/bed.js';
import { getState, getUserState, persist, playerName, target } from '../chat.js';
import { isV5, v5Meta } from './engine.js';
import { forgetWorlds, worldFor } from './world.js';
import { ageNow, dayOfDate, narrationName } from '../../engine/v5/profile.js';
import { latestBoard, placesIn, isNone } from '../../engine/board.js';

const views = new WeakMap(); // world -> Map(key -> view)
const low = s => String(s ?? '').toLowerCase();
// The version 5 person for a name (or role 'char' / 'user').
export function person5(W, who) {
    const all = Object.values(W?.people ?? {});
    if (who === 'char') return all.find(p => p.role === 'char') ?? null;
    if (who === 'user') return all.find(p => p.role === 'user') ?? null;
    return all.find(p => sameName(who, p.name) || sameName(p.name, who)) ?? null;
}
export { feelMap } from '../../engine/v5/fold.js';
import { feelMap } from '../../engine/v5/fold.js';
// Facts she sets by hand, stamped with where the chat stood (v5Meta().factSet[who][id] = position). Seen by comparing
// the saved values with the last ones this view saw: a fact the story had taken off that she now has on again was set
// by her. Only ids the story has taken off are tracked, so the stamp list stays small.
const seen = new WeakMap();
function handSet(st, who, p, chat) {
    const off = Object.keys(p?.facts?.off ?? {}), was = seen.get(st), now = Object.fromEntries(off.map(id => [id, st.moods?.[id] ?? 0]));
    const meta = v5Meta(false), mine = meta?.factSet?.[who] ?? {};
    const fresh = was && was.rev !== (st.revision ?? 0) ? off.filter(id => now[id] > 0 && (was.v[id] ?? 0) !== now[id]) : [];
    seen.set(st, { rev: st.revision ?? 0, v: now });
    if (!fresh.length) return mine;
    const m = v5Meta(); if (!m) return mine;
    const row = ((m.factSet ??= {})[who] ??= {}); for (const id of fresh) row[id] = Math.max(0, chat.length - 1);
    return row;
}
// st: the saved state. who: 'char', 'user' or a side character's name. Her character's feelings stay what she set
// (readings are never put in as hers).
export function view5(st, who, ch = target(), chat = liveChat()) {
    if (!st) return st;
    const W = worldFor(ch, chat);
    let byKey = views.get(W); if (!byKey) { byKey = new Map(); views.set(W, byKey); }
    const k = `${who}|${st.revision ?? 0}`;
    const hit = byKey.get(k); if (hit?.st === st) return hit.view;
    const p = person5(W, who === 'cast' ? '' : who), moods = {};
    for (const [id, v] of Object.entries(st.moods ?? {})) if (!analysed(BY_ID[id])) moods[id] = v;
    let about = { ...(st.about ?? {}) }, aims = null;
    // Feelings come from the version 5 world for everyone (hers: what she set, what the report read in her own messages,
    // and what she had when the chat moved to 5).
    if (p) {
        const fm = feelMap(p); Object.assign(moods, fm.moods);
        about = Object.fromEntries(Object.entries(about).filter(([id]) => !analysed(BY_ID[id])));
        Object.assign(about, fm.about); aims = fm.aims;
    }
    // The story's facts: put on and taken off by reports, on top of what she saved; ones with a course run by story hours.
    // 5.1.42: one she took off by hand (cut, the chat's length then) stays off until the story puts it on again after.
    for (const [id, x] of Object.entries(p?.facts?.on ?? {})) if (!(moods[id] > 0) && !((st.cut?.[id] ?? -1) > (x.at ?? -1))) moods[id] = x.v;
    // A fact the story took off stays off, unless she set it again by hand after that (stamped below) or pinned it.
    const setAt = handSet(st, who, p, chat);
    for (const [id, at] of Object.entries(p?.facts?.off ?? {})) if (!st.pins?.[id] && !((setAt[id] ?? -Infinity) >= at && (st.moods?.[id] ?? 0) > 0)) moods[id] = 0;
    if (who === 'user' && p?.facts?.story) for (const id of p.facts.story.ids ?? []) if (!(moods[id] > 0) && st.cut?.[id] === undefined) moods[id] = 60;
    // 5.1.40: places (Facility, Corporate office, Bar...) the story put on follow where the scene is now. The info
    // board's location names the place; a place the story put on in an earlier scene (his office) was kept for good
    // and sent as if they were still there. One she set or pinned herself stays.
    const where = latestBoard(chat)?.board?.location;
    if (where && !isNone(where)) {
        const here = placesIn(where), story = new Set([...(st.fromStory ?? []), ...Object.keys(p?.facts?.on ?? {})]);
        for (const id of Object.keys(moods)) if (BY_ID[id]?.category === 'setting' && BY_ID[id]?.id !== 'late_night' && moods[id] > 0 && !here.has(id) && !st.pins?.[id] && story.has(id)) moods[id] = 0;
    }
    // 5.1.37: where the story moves his things (left in the car, put in a drawer). On 5 the classic reader that did this
    // never runs, so his Carrying list stood still; it is read from the chat here instead (swipes undo it).
    let inventory = null;
    if (who === 'char' && (st.inventory ?? []).some(i => !i.where)) {
        const items = (st.inventory ?? []).map(i => ({ ...i })), loose = items.filter(i => !i.where), pro = st.gender === 'she' ? 'she' : st.gender === 'they' ? 'they' : 'he';
        for (const m of chat ?? []) { if (!m || m.is_user || m.is_system || (m.name && ch?.name && !sameName(m.name, ch.name))) continue;
            const moved = placesFrom(his(m.mes ?? '', { name: ch?.name ?? '', pronoun: pro }), loose); for (const it of loose) if (moved[it.id]) it.at = moved[it.id]; }
        if (items.some((it, i) => it.at !== st.inventory[i].at)) inventory = items;
    }
    // 5.1.35: Intimacy entries the story showed (bed: field), a few at most, never over what she set or took off.
    let bedAdded = [];
    if (who === 'char' || who === 'user') {
        const name = who === 'char' ? ch?.name : playerName(), drop = new Set(st.bedDrop ?? []), have = new Set(Object.entries(st.moods ?? {}).filter(([, v]) => v > 0).map(([id]) => id));
        const reports = []; (chat ?? []).forEach((m, i) => { if (m && !m.is_user && !m.is_system) { const b = weaveOf(m)?.bed; if (b?.length) reports.push([i, b]); } });
        bedAdded = storyBed(reports, x => !!x && (sameName(x, name) || sameName(name, x)), { have, drop });
        for (const x of bedAdded) if (!(moods[x.id] > 0)) moods[x.id] = 41;
    }
    // Things that happen to them update the profile on their own (both main characters): a birthday the story's date
    // passes adds a year. The narration's name from "What people call them" is what Claude calls them.
    const today = dayOfDate(latestBoard(chat)?.board?.date), aged = ageNow(st, today), called = narrationName(st.profile5);
    const view = { ...st, moods, about, ...(aims ? { aims } : {}), v5: true, ...(inventory ? { inventory } : {}), ...(bedAdded.length ? { loadout: [...new Set([...(st.loadout ?? []), ...bedAdded.map(x => x.id)])], bedAdded } : {}), ...(aged.up ? { age: aged.age, ageUp: aged.up } : {}), ...(called ? { callName: called } : {}) };
    byKey.set(k, { st, view });
    return view;
}
// Setting a feeling by hand in version 5: kept as her edit at this point in the chat, so later reports move on from it.
export async function setFeel5(ch, who, id, value, aboutName = '') {
    const m = v5Meta(); if (!m) return;
    const label = BY_ID[id]?.label?.split('/')[0]?.trim().toLowerCase() ?? id;
    const name = who === 'user' ? playerName() : who === 'char' ? ch?.name : who;
    const at = Math.max(0, liveChat().length - 1);
    m.edits = m.edits.filter(e => !(e.at === at && low(e.who) === low(name) && e.label === label && (e.about ?? '') === aboutName));
    m.edits.push({ at, who: name, label, about: aboutName, v: Math.max(0, Math.min(100, Number(value) || 0)) });
    if (m.edits.length > 400) m.edits = m.edits.slice(-400);
    m.rev = (m.rev ?? 0) + 1; forgetWorlds();
    await persist(null);
}

// 5: what other systems (music, the timeline, story threads) should read for someone's moods: the v5 view for a
// Moodweaver 5 character, the saved state on classic. v5 never writes the saved moods, so reading them would freeze.
export function liveState(who, ch = target(), chat) {
    const st = who === 'user' ? getUserState() : getState(ch);
    return st && ch && isV5(ch) ? view5(st, who === 'user' ? 'user' : 'char', ch, chat ?? liveChat()) : st;
}
