// Moodweaver 5: the world, rebuilt from the chat. Each reply's report (engine/report.js, engine/weave.js) is folded in
// order on top of where the chat stood when it moved to version 5 (the migration base). Nothing here is stored: the
// app folds the chat again whenever it changes (with checkpoints, app/v5/world.js), so swipes, edits and deletes take
// their share with them. Pure: no SillyTavern, no panel.
//
// What it holds, per person (the character, side characters, and the player's character):
//   feel     feelings, each { id, label, v, about, causes, at, src }. Two of the same feeling aimed at two people are
//            two entries. src: 'old' (carried over from the old version), 'story' (a report), 'you' (set by hand).
//   facts    facts the story put on or took off { on: { id: { v, at } }, off: { id: at } }, on top of the saved ones.
//   wants    the wants ladder { text, stage, about, at, since, src }
//   imprints what experience left { kind, text, about, n, at, first, ev: [pos] }
//   faces    the face shown to whom { to, shows, at }
//   self     what they say about who they are { text, at }
//   readings for the player's character only: what Claude read in her own message { feeling, about, cause, at } (since
//   5.1.2 also applied to her feelings, src 'read')
// And for the whole story: moments (the album), stirred (live after the newest reply), power and profile entries per
// pair, proposed discovery names, dice draws used, story hours, and links (the weave: how one thing a person carries
// acts on another, { who, role, a, b, kind, when, misread, suppressed, n, first, at, counted }).
import { feelingId } from '../board.js';
import { BY_ID, OPPOSITE_OF } from '../../data/catalogue.js';
import { sameName } from '../report.js';
import { checkDraw, rollFallout, TIER_RESULT } from './dice.js';

// Feelings that are about a bond or a development rather than a passing mood. They never fade with time on their own:
// only a report or the player changes them (her rule: accurate older feelings must not fade for not coming up).
// 5.1.28: 'cold' left this list. Cold at someone (a grudge, contempt) still lasts because it has a target; a cold,
// clinical or guarded mood with nobody behind it fades with story time like other moods (it stuck for good before).
const LASTING_CATS = new Set(['love', 'attachment', 'closeness', 'masks']);
export const isLasting = f => Boolean(f?.about) || LASTING_CATS.has(BY_ID[f?.id]?.category) || f?.src === 'you';
// A passing mood halves over this many story hours with nothing behind it; a lasting one only over a long skip.
const MOOD_HALF_H = 8, LASTING_HALF_H = 24 * 90, LONG_SKIP_H = 72;
const CAUSES_KEPT = 3, ECHO_WITHIN = 8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const low = s => String(s ?? '').toLowerCase().trim();
const words = s => new Set(low(s).replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.slice(0, 5)));
const STOP = new Set(['the', 'and', 'her', 'his', 'him', 'she', 'they', 'them', 'their', 'with', 'for', 'about', 'that', 'this', 'from', 'into', 'over', 'what', 'who', 'was', 'were', 'has', 'had', 'have', 'not', 'but', 'out', 'any', 'one', 'being', 'getting', 'gets', 'someone', 'something']);
// Whether text touches a short phrase (a sore spot, a fear, a want): at least half its words, and at least one.
export const touches = (phrase, text) => { const x = words(phrase); if (!x.size) return false; const y = words(text); let n = 0; for (const w of x) if (y.has(w)) n++; return n >= 1 && n / x.size >= 0.5; };
export const overlap = (a, b) => { const x = words(a), y = words(b); if (!x.size || !y.size) return 0; let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.min(x.size, y.size); };

export const freshPerson = (name, role = 'cast') => ({ name, role, feel: {}, facts: { on: {}, off: {} }, wants: [], imprints: [], faces: [], self: [], readings: [] });
export function freshWorld() {
    return { pos: -1, hours: 0, people: {}, moments: [], stirred: [], power: [], profile: [], stories: [], proposals: [], dice: [], after: [], links: [], fallout: [], steps: 0 };
}
// The person a name in a report means: an exact or same-person match (titles and first names), else a new side
// character. Names that are only pronouns or groups are ignored.
const NOT_A_NAME = /^(he|she|they|him|her|them|it|someone|everyone|nobody|both|all|the two of them|you|i|we)$/i;
export function personOf(W, who, ctx, create = true) {
    const name = String(who ?? '').trim(); if (!name || NOT_A_NAME.test(name)) return null;
    for (const [k, p] of Object.entries(W.people)) if (k === low(name) || sameName(name, p.name) || sameName(p.name, name)) return p;
    if (!create) return null;
    const role = sameName(name, ctx.char) ? 'char' : sameName(name, ctx.player) ? 'user' : 'cast';
    const p = freshPerson(role === 'char' ? ctx.char : role === 'user' ? ctx.player : name.slice(0, 40), role);
    W.people[low(p.name)] = p; return p;
}
// A feeling's key: its catalogue id (or its own words when it has none) and whom it's aimed at.
// 5.1.28: being cold (the room, his feet, the weather) is the body, not a feeling: read as one it became the mood
// "Cold (manner)" and played as emotional coldness. Only cold AT someone, with no weather or body cause, is a feeling.
const TEMP_FEEL = /^(?:cold|chilly|chilled|freezing|frozen through|shivering|cold feet|cold hands|cold and \w+|\w+ and cold|frigid|icy cold)$/;
const TEMP_CAUSE = /\b(?:room|air|weather|wind|rain|snow|winter|draught|draft|night|floor|tiles|feet|foot|toes|hands|fingers|skin|bath|water|outside|heating|fire|blanket|sheets|socks?|temperature|chill)\b/i;
export const bodyNotFeeling = x => TEMP_FEEL.test(String(x?.feeling ?? '').trim()) && (!x.about || TEMP_CAUSE.test(`${x.about} ${x.cause ?? ''}`) || TEMP_CAUSE.test(String(x.cause ?? '')));
export function feelKey(label, about = '') {
    const id = feelingId(label) ?? '';
    return { id, key: `${id || `x:${low(label).slice(0, 40)}`}${about ? `>${low(about).split(/\s+/).pop()}` : ''}` };
}
// Time passing: passing moods fade by story hours; lasting ones only across a long skip, and slowly.
function passTime(W, hours, fade = 1) {
    if (!(hours > 0)) return;
    W.hours += hours;
    for (const p of Object.values(W.people)) for (const [k, f] of Object.entries(p.feel)) {
        const half = isLasting(f) ? (hours >= LONG_SKIP_H ? LASTING_HALF_H : 0) : MOOD_HALF_H * (fade > 0 ? fade : 1);
        if (!half) continue;
        const v = Math.round(f.v * 0.5 ** (hours / half));
        if (v < 3) delete p.feel[k]; else f.v = v;
    }
}
// One feeling landing. The report's strength word (engine/report.js gives 4, 8, 15 or 25) becomes a step on this scale,
// where a feeling that lands "strongly" reads as strong straight away; landing again adds less each time it is already
// high. pace scales it per person (Slow burn 0.6 to Volatile 1.6). -100 ends it.
const STEP5 = { 4: 12, 8: 25, 15: 45, 25: 85 };
export const step5 = delta => Math.sign(delta) * (STEP5[Math.abs(delta)] ?? Math.min(85, Math.abs(delta) * 3));
export function landFeeling(p, x, pos, pace = 1, src = 'story', about = '') {
    const { id, key } = feelKey(x.feeling, about);
    const f = p.feel[key];
    if (x.delta <= -100) { if (f) delete p.feel[key]; return null; }
    const raw = step5(x.delta) * pace;
    // The report's word says how strongly it landed, so a landing lifts the feeling to that level, not past it: a third
    // "strongly" doesn't make it overwhelming. Above that level it only creeps (up to 15 more); an echo (the same feeling
    // for a cause it already has, within the last few replies: the notes said it, the reply showed it, the report saw
    // it) doesn't move it at all. Easing (a minus) takes off the full step.
    // 5.1.3: an echo only holds it where it is when the word is no stronger than where it stands; a reply whose own prose
    // shows it growing (clearly, then strongly) still lifts it, so a feeling can build through a scene.
    const echo = raw > 0 && f && Math.min(95, raw) <= f.v && pos - f.at <= ECHO_WITHIN && (!x.cause || (f.causes ?? []).some(c => pos - c.at <= ECHO_WITHIN && overlap(c.text, x.cause) >= 0.5));
    const target = Math.min(95, raw);
    const next = f ?? { id, label: id ? BY_ID[id]?.label?.split('/')[0]?.trim().toLowerCase() ?? x.feeling : x.feeling, v: 0, about, causes: [], at: pos, src };
    const was = f ? next.v : 0;
    next.v = clamp(Math.round(raw <= 0 ? was + raw : !f ? target : echo ? was : was < target ? Math.max(target, was + 4) : Math.max(was, Math.min(target + 15, was + 4))), 0, 100);
    next.at = pos; if (src === 'story' && next.src === 'old') next.src = 'story';
    if (x.cause) { next.causes = [{ text: x.cause, at: pos }, ...next.causes.filter(c => overlap(c.text, x.cause) < 0.6)].slice(0, CAUSES_KEPT); }
    if (next.v <= 0) { delete p.feel[key]; return null; }
    p.feel[key] = next; return next;
}
// A want moving on its ladder. The same want (most words in common) moves; a new one joins.
const STAGES = ['desire', 'considering', 'planning', 'restraining', 'acted', 'dropped'];
export function stepWant(p, x, pos, src = 'story') {
    if (!STAGES.includes(x.stage)) return;
    let w = p.wants.find(y => y.stage !== 'dropped' && overlap(y.text, x.want) >= 0.5);
    if (!w) { w = { text: x.want, stage: x.stage, about: x.about ?? '', at: pos, since: pos, src }; p.wants.push(w); }
    else { if (w.stage !== x.stage) w.since = pos; w.stage = x.stage; w.at = pos; }
    // Done or dropped wants leave the ladder after a while; the album keeps the moment.
    p.wants = p.wants.filter(y => !(['acted', 'dropped'].includes(y.stage) && pos - y.at > 40)).slice(-16);
}
// What experience leaves: the same kind and about-the-same thing grows; one report is weak, repetition makes it strong.
export const IMPRINT_KINDS = ['conditioning', 'association', 'expectation', 'rationalisation', 'sensitivity', 'dependence', 'trust', 'fixation', 'habit', 'principle'];
export function stepImprint(p, x, pos) {
    const kind = IMPRINT_KINDS.includes(x.kind) ? x.kind : 'habit';
    let m = p.imprints.find(y => y.kind === kind && overlap(y.text, x.text) >= 0.5 && low(y.about) === low(x.about ?? ''));
    if (x.broken) { if (m) { m.n = Math.max(0, m.n - 2); m.at = pos; m.broken = pos; if (!m.n) p.imprints = p.imprints.filter(y => y !== m); } return; }
    if (!m) { m = { kind, text: x.text, about: x.about ?? '', n: 0, at: pos, first: pos, ev: [] }; p.imprints.push(m); }
    m.n += x.big ? 3 : 1; m.at = pos; m.ev = [...m.ev, pos].slice(-8);
    p.imprints = p.imprints.slice(-40);
}
// The weave. A link seen again grows; seen once it stays new and isn't sent. A repeat within LINK_REST positions (about
// three replies) doesn't count, so a link the note just carried can't feed itself by being reported straight back.
// A link that once fed and now strains (or the other way) is both. Nothing here weakens a link: only the player can
// remove one (S7 page), and an old one simply isn't sent unless the scene touches it.
export const LINK_REST = 6;
export function stepLink(W, p, x, pos) {
    W.links ??= [];
    let m = W.links.find(y => y.who === p.name && overlap(y.a, x.a) >= 0.6 && overlap(y.b, x.b) >= 0.6);
    if (!m) { m = { who: p.name, role: p.role, a: x.a, b: x.b, kind: x.kind, when: '', misread: '', suppressed: false, n: 0, first: pos, at: pos, counted: -Infinity }; W.links.push(m); }
    if (pos - m.counted >= LINK_REST) { m.n++; m.counted = pos; }
    if (m.kind !== x.kind) m.kind = 'both';
    m.at = pos; if (x.when) m.when = x.when; if (x.misread) m.misread = x.misread; if (x.suppressed) m.suppressed = true;
    W.links = W.links.slice(-40);
}
export const linkStrength = m => m.n >= 4 ? 'settled' : m.n >= 2 ? 'forming' : 'new';
export const imprintStrength = m => m.n >= 6 ? 'deep' : m.n >= 3 ? 'settled' : m.n >= 2 ? 'forming' : 'new';

// One step: a message. input = { pos, key, user, who, report, hours, cap(name) }. ctx = { char, player }.
// edits: the player's own changes at this position { feel: [{ who, label, about, v }], wants: [...] }.
export function stepWorld(W, input, ctx, edits = null) {
    W.pos = input.pos; W.steps++;
    passTime(W, input.hours, input.fade);
    const r = input.report;
    if (r && !input.user) {
        const writer = personOf(W, input.who || ctx.char, ctx);
        const capOf = p => (input.pace?.(p?.name) ?? 1);
        const moment = { pos: input.pos, key: input.key, text: r.moment ?? '', meant: r.meant ?? [], feelings: [], her: [], stirred: r.stirred ?? [], wants: r.wantSteps ?? [] };
        for (const x of r.landed ?? []) {
            if (bodyNotFeeling(x)) continue;
            const p = x.who ? personOf(W, x.who, ctx) : writer; if (!p) continue;
            // 5.1.2: her character's feelings move from what the report reads in her own message (her words, thoughts and
            // actions), the same way as everyone's; marked 'read' so pages can say where they came from. The note never
            // asks Claude to write them (prompt.js keeps her side the player's to write). Still listed as readings for the log.
            const about = x.about && !sameName(x.about, p.name) ? x.about : '';
            if (p.role === 'user') { const rd = { feeling: x.feeling, about: x.about, cause: x.cause, at: input.pos }; p.readings = [...p.readings, rd].slice(-30); moment.her.push(rd); }
            const f = landFeeling(p, x, input.pos, capOf(p), p.role === 'user' ? 'read' : 'story', about);
            moment.feelings.push({ who: p.name, feeling: x.feeling, delta: x.delta, about, cause: x.cause, v: f?.v ?? 0 });
        }
        for (const x of r.wantSteps ?? []) { const p = x.who ? personOf(W, x.who, ctx) : writer; if (p) stepWant(p, x, input.pos, p.role === 'user' ? 'read' : 'story'); }
        for (const x of r.imprints ?? []) { const p = x.who ? personOf(W, x.who, ctx) : writer; if (p) stepImprint(p, x, input.pos); }
        // Expectations from the old field are imprints of their own kind.
        for (const x of r.expects ?? []) { const p = x.who ? personOf(W, x.who, ctx) : writer; if (p) stepImprint(p, { kind: 'expectation', text: x.text ?? '', about: '', broken: x.broken }, input.pos); }
        for (const x of r.faces ?? []) { const p = x.who ? personOf(W, x.who, ctx) : writer; if (p) p.faces = [...p.faces, { to: x.to ?? '', shows: [].concat(x.shows ?? []).join(', '), at: input.pos }].slice(-20); }
        for (const x of r.self ?? []) { const p = x.who ? personOf(W, x.who, ctx) : writer; if (p) p.self = [...p.self, { text: x.text ?? '', at: input.pos }].slice(-12); }
        // Facts the story put on or took off, for whoever they belong to (the character's own list, hers from "you").
        // A fact coming on takes its opposite off (Drunk takes off Tipsy), unless this report put both on. Only an
        // opposite the story put on: one she set by hand stays hers. input.opposites: Settings' "Opposite facts" switch.
        const onNow = new Set((r.facts ?? []).filter(x => x.id && !x.off).map(x => x.id));
        for (const x of r.facts ?? []) { const id = x.id; if (!id) continue; if (x.off) { delete writer.facts.on[id]; writer.facts.off[id] = input.pos; } else { writer.facts.on[id] = { v: 60, at: input.pos }; delete writer.facts.off[id];
            if (input.opposites !== false) for (const o of OPPOSITE_OF[id] ?? []) if (!onNow.has(o) && writer.facts.on[o]) { delete writer.facts.on[o]; writer.facts.off[o] = input.pos; } } }
        if (Array.isArray(r.youIds)) { const her = personOf(W, ctx.player, ctx); if (her) { her.facts.story = { ids: r.youIds, at: input.pos }; } }
        for (const x of r.links ?? []) { const p = x.who ? personOf(W, x.who, ctx) : writer; if (p) stepLink(W, p, x, input.pos); }
        for (const x of r.power5 ?? []) W.power.push({ ...x, at: input.pos });
        // 5.1.5: the same shared thing named again (supper at nine, every night) refreshes the entry instead of piling up copies.
        for (const x of r.us ?? []) { const same = W.profile.findIndex(e => e.kind === x.kind && String(e.text).toLowerCase() === String(x.text).toLowerCase()); const first = same >= 0 ? W.profile[same].first ?? W.profile[same].at : input.pos; if (same >= 0) W.profile.splice(same, 1); W.profile.push({ ...x, at: input.pos, first }); }
        for (const x of r.stories ?? []) W.stories.push({ ...x, at: input.pos });
        for (const x of r.proposals ?? []) W.proposals.push({ ...x, at: input.pos });
        // The dice: each spare die the report says it used, checked against the dice offered for this reply (input.dice,
        // kept on the message), and the skill checks it says were used (r.used, "name: skill") matched to the checks
        // offered. A very bad or brilliant result rolls its fallout's shape now (engine/v5/dice.js), by the code's own result.
        const offered = input.dice ?? null, dc = offered?.dc ?? 12, results = [];
        (r.draws ?? []).forEach((x, i) => { const c = checkDraw(x, offered?.draws, dc, i); W.dice.push({ ...x, at: input.pos, ok: c.ok, why: c.why, want: c.want }); results.push({ who: x.who, what: x.what, result: c.want }); });
        for (const u of r.used ?? []) {
            const [who, skill] = String(u).split(/:\s*/); if (!skill) continue;
            const hit = (offered?.rolls ?? []).find(k => sameName(who, k.a) && overlap(skill, k.skill) >= 0.5); if (!hit) continue;
            const result = hit.tier ? TIER_RESULT[hit.tier] : hit.win ? 'good' : 'poor';
            W.dice.push({ who: hit.a, what: hit.skill, roll: hit.roll, level: hit.level, total: hit.total, result, kind: hit.kind, at: input.pos, ok: true, used: true });
            results.push({ who: hit.a, what: String(hit.skill).replace(/\s*\(.*$/, ''), result });
        }
        W.fallout ??= [];
        for (const x of results) { const f = rollFallout(input.key ?? String(input.pos), { ...x, pos: input.pos, hours: W.hours }); if (f) W.fallout.push(f); }
        W.fallout = W.fallout.slice(-20);
        if (moment.text || moment.feelings.length || moment.meant.length) W.moments.push(moment);
        W.stirred = (r.stirred ?? []).map((x, i) => ({ ...x, at: input.pos, i }));
        W.power = W.power.slice(-60); W.profile = W.profile.slice(-80); W.stories = W.stories.slice(-20); W.proposals = W.proposals.slice(-20); W.dice = W.dice.slice(-200);
    }
    // The player's own changes, at the position she made them, land after the story's.
    for (const e of edits?.feel ?? []) {
        const p = personOf(W, e.who, ctx); if (!p) continue;
        const { id, key } = feelKey(e.label, e.about ?? '');
        if (!(e.v > 0)) delete p.feel[key];
        else p.feel[key] = { ...(p.feel[key] ?? { causes: [] }), id, label: e.label, v: clamp(e.v, 0, 100), about: e.about ?? '', at: input.pos, src: 'you' };
    }
    return W;
}

// The base: where each person stood when the chat moved to version 5 (5.1.3: her character's too, as feelings, the
// same as everyone's: the old engine set hers from what she wrote and from her own taps). people: [{ name, role, moods: { id: v },
// about: { id: name } }]. Feelings only (traits, facts and the rest stay where the player saved them).
export function seedWorld(W, base, ctx) {
    for (const b of base ?? []) {
        const p = personOf(W, b.name, ctx); if (!p) continue;
        for (const [id, v] of Object.entries(b.moods ?? {})) {
            if (!(v > 0) || !BY_ID[id]) continue;
            const about = b.about?.[id] && !sameName(b.about[id], p.name) ? b.about[id] : '';
            const label = BY_ID[id].label.split('/')[0].trim().toLowerCase();
            p.feel[feelKey(label, about).key] = { id, label, v: clamp(v, 0, 100), about, causes: [], at: -1, src: 'old' };
        }
        for (const w of b.wants ?? []) if (w?.text) p.wants.push({ text: w.text, stage: 'desire', about: '', at: -1, since: -1, src: w.src ?? 'you' });
    }
    return W;
}

// A deep copy for checkpoints (plain data only).
export const cloneWorld = W => structuredClone(W);
// Feelings as the old { id: value } map, strongest per id, with whom the strongest is aimed at.
export function feelMap(p) {
    const moods = {}, about = {};
    for (const f of Object.values(p?.feel ?? {})) {
        if (!f.id || !(f.v > 0)) continue;
        if (!(moods[f.id] >= f.v)) { moods[f.id] = f.v; if (f.about) about[f.id] = f.about; else delete about[f.id]; }
    }
    return { moods, about };
}
