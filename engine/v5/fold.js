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
import { sameName, titleOf } from '../report.js';
import { checkDraw, rollFallout, TIER_RESULT } from './dice.js';
import { HURTS } from '../moodpace.js';
import { NEED_FEEL, RELIEVES, factsEnded, feelingsRelieved, arrivals } from '../resolve.js';

// Feelings that are about a bond or a development rather than a passing mood. They never fade with time on their own:
// only a report or the player changes them (her rule: accurate older feelings must not fade for not coming up).
// 5.1.28: 'cold' left this list. Cold at someone (a grudge, contempt) still lasts because it has a target; a cold,
// clinical or guarded mood with nobody behind it fades with story time like other moods (it stuck for good before).
const LASTING_CATS = new Set(['love', 'attachment', 'closeness', 'masks']);
// 5.1.29: a love, attachment or closeness feeling at no one ("warm", "soft", "cuddly" in bed) is a mood, not a bond: it
// fades, at a third of the usual speed (BOND_MOOD). Masks held as a face last; a slip or a held-back laugh is a moment.
const MOMENT_MASKS = new Set(['mask_slip', 'cant_hold_it_in', 'holding_back_laugh', 'confession_close', 'opening_up']);
// 5.1.30: a feeling "about the exam" or "with the traffic" is not aimed at a person (f.aimed is set when the target is
// someone in the story or reads as a name), so it fades like a mood. Quick reactions aimed at someone (shocked,
// embarrassed, amused, impatient, bored...) fade too, slowly; grudges, fear, hurt, love and the rest at a person last.
// Masks at no one fade slowly unless they're a set persona (poker face, false persona, a held act).
const MOMENT_FEEL = new Set(['shocked', 'embarrassed', 'entertained', 'impatient', 'exasperated', 'confused', 'curious', 'bored', 'relieved', 'awkward']);
const PERSONA_MASKS = new Set(['poker_face', 'false_persona', 'borrowed_normality', 'charm_as_armour', 'performative', 'innocent_act', 'seductive_act', 'stiff_upper_lip', 'putting_on_a_brave_face', 'acting_unaffected', 'holding_it_together_for_them', 'hiding_it_from_family', 'performing_obedience', 'faking_it', 'playing_nice']);
const aimed = f => Boolean(f?.about) && f?.aimed !== false;
// 5.1.31 (her yes): a small feeling at someone (it never landed above "clearly": irritated, nervous, a little sulky)
// fades slowly too. What lasts at a person: anything that landed strongly, the bond families (love, attachment,
// closeness, coldness, cruelty, desire), and grudges, fear, hurt, guilt and shame at any size.
const KEEPS_CATS = new Set(['love', 'attachment', 'closeness', 'cold', 'cruel', 'desire']);
const DEEP_FEEL = new Set(['hurt', 'betrayed', 'resentful', 'hateful', 'vengeful', 'guilty', 'ashamed', 'afraid', 'terrified', 'disgusted', 'humiliated', 'insulted', 'heartbroken', 'jealous', 'suspicious', 'guilt_sick']);
const smallAimed = f => aimed(f) && f?.src !== 'old' && (f?.top ?? f?.v ?? 0) < 45 && !KEEPS_CATS.has(BY_ID[f?.id]?.category) && !DEEP_FEEL.has(f?.id);
// 5.1.32: need-like feelings at a person (horny, lonely, touch-starved, kiss-hungry at her) are wants something answers,
// not a bond: they fade slowly instead of lasting, and what answers them ends them (engine/resolve.js).
export const isLasting = f => f?.src === 'you' || (aimed(f) && !MOMENT_FEEL.has(f?.id) && !smallAimed(f) && !NEED_FEEL.has(f?.id)) || (f?.src === 'old' && LASTING_CATS.has(BY_ID[f?.id]?.category)) || (BY_ID[f?.id]?.category === 'masks' && PERSONA_MASKS.has(f?.id));
const BOND_MOOD = f => (LASTING_CATS.has(BY_ID[f?.id]?.category) && !MOMENT_MASKS.has(f?.id)) || (aimed(f) && (MOMENT_FEEL.has(f?.id) || NEED_FEEL.has(f?.id))) || smallAimed(f);
// A passing mood halves over this many story hours with nothing behind it; a lasting one only over a long skip.
const MOOD_HALF_H = 8, LASTING_HALF_H = 24 * 90, LONG_SKIP_H = 72;
// 5.1.44: days for a lasting feeling to halve across a long skip, by its family (the rest: LASTING_HALF_H).
const SKIP_HALF_D = { closeness: 400, attachment: 400, desire: 120, sad: 75, masks: 90, cold: 50, cruel: 50, angry: 35, scared: 35, bold: 45, happy: 45, calm: 60 };
const GRUDGE_HALF_D = 50;
export const skipHalf = f => 24 * (['resentful', 'vengeful', 'hateful', 'jealous', 'suspicious', 'betrayed', 'guilty', 'ashamed'].includes(f?.id) ? GRUDGE_HALF_D : SKIP_HALF_D[BY_ID[f?.id]?.category] ?? LASTING_HALF_H / 24);
const CAUSES_KEPT = 3, ECHO_WITHIN = 8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const low = s => String(s ?? '').toLowerCase().trim();
const words = s => new Set(low(s).replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.slice(0, 5)));
const STOP = new Set(['the', 'and', 'her', 'his', 'him', 'she', 'they', 'them', 'their', 'with', 'for', 'about', 'that', 'this', 'from', 'into', 'over', 'what', 'who', 'was', 'were', 'has', 'had', 'have', 'not', 'but', 'out', 'any', 'one', 'being', 'getting', 'gets', 'someone', 'something']);
// Whether text touches a short phrase (a sore spot, a fear, a want): at least half its words, and at least one.
export const touches = (phrase, text) => { const x = words(phrase); if (!x.size) return false; const y = words(text); let n = 0; for (const w of x) if (y.has(w)) n++; return n >= 1 && n / x.size >= 0.5; };
// Shorter stems, so "kiss" and "kisses", "untie" and "untied" meet (for wants said again in other words).
const stems = s => new Set(low(s).replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w) && !['finally', 'again', 'at', 'last'].includes(w)).map(w => w.slice(0, 4)));
const stemOverlap = (a, b) => { const x = stems(a), y = stems(b); if (!x.size || !y.size) return 0; let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.min(x.size, y.size); };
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
    // 5.1.30: "Mrs Easterman" isn't him when he's a man (ctx.genders: { char, player } as 'he' / 'she').
    const t = titleOf(name), clash = p => { const g = p.role === 'char' ? ctx.genders?.char : p.role === 'user' ? ctx.genders?.player : ''; return t && g && ((t === 'f' && g === 'he') || (t === 'm' && g === 'she')); };
    for (const [k, p] of Object.entries(W.people)) if ((k === low(name) || sameName(name, p.name) || sameName(p.name, name)) && !clash(p)) return p;
    if (!create) return null;
    const role = sameName(name, ctx.char) && !(t && ctx.genders?.char && ((t === 'f' && ctx.genders.char === 'he') || (t === 'm' && ctx.genders.char === 'she'))) ? 'char' : sameName(name, ctx.player) && !(t && ctx.genders?.player && ((t === 'f' && ctx.genders.player === 'he') || (t === 'm' && ctx.genders.player === 'she'))) ? 'user' : 'cast';
    const p = freshPerson(role === 'char' ? ctx.char : role === 'user' ? ctx.player : name.slice(0, 40), role);
    W.people[low(p.name)] = p; return p;
}
// A feeling's key: its catalogue id (or its own words when it has none) and whom it's aimed at.
// 5.1.28: being cold (the room, his feet, the weather) is the body, not a feeling: read as one it became the mood
// "Cold (manner)" and played as emotional coldness. Only cold AT someone, with no weather or body cause, is a feeling.
const TEMP_FEEL = /^(?:cold|chilly|chilled|freezing|frozen through|shivering|cold feet|cold hands|cold and \w+|\w+ and cold|frigid|icy cold)$/;
const TEMP_CAUSE = /\b(?:room|air|weather|wind|rain|snow|winter|draught|draft|night|floor|tiles|feet|foot|toes|hands|fingers|skin|bath|water|outside|heating|fire|blanket|sheets|socks?|temperature|chill)\b/i;
const tempBody = x => TEMP_FEEL.test(String(x?.feeling ?? '').trim()) && (!x.about || TEMP_CAUSE.test(`${x.about} ${x.cause ?? ''}`) || TEMP_CAUSE.test(String(x.cause ?? '')));
// 5.1.29: other words the catalogue reads as feelings but that are often only the body: "warm" (closeness, which never
// fades) from the duvet, "hot" (desire) from the room, "hungry" (desire) for supper, "winded" (gutted) from the stairs,
// "numb" (shut down) from cold hands, "flushed" (feverish) from a bath, "full" from dinner. Kept as feelings when they're
// at someone or the reason is a person or an event; skipped when the reason is the body, food, heat or the bed.
const BODY_FEEL = /^(?:warm|warmer|warmed|warmed up|warm and \w+|hot|too hot|overheated|sweltering|hungry|starving|famished|peckish|full|stuffed|winded|breathless|out of breath|numb|numbed|frozen|stiff|flushed|sweaty|clammy|sore|aching|achy|in pain|hurting|stiff and sore)$/;
const BODY_CAUSE = /\b(?:duvet|covers|quilt|blankets?|sheets|bed|pillows?|radiator|heater|heating|fire(?:place)?|stove|sun|heat|hot water|bath|shower|tea|coffee|soup|cocoa|food|meal|dinner|supper|lunch|breakfast|ate|eating|eaten|hunger|stomach|belly|stairs|running|ran|run|climb\w*|exercise|exertion|work(?:ed|ing)?|shift|wine|whisk(?:e)?y|drink\w*|alcohol|fever|ill(?:ness)?|sick|injur\w*|wound|back|neck|shoulders?|spine|legs?|knees?|muscles?|body|joints?|cramp\w*|massage|rub\w*|room|air|weather|cold|chill|outside|wind|rain|snow)\b/i;
const NO_CAUSE_BODY = /^(?:hungry|starving|ravenous|winded|breathless|out of breath|sweaty|clammy|sore|aching|achy|in pain|hurting|stiff and sore|overheated|sweltering|famished|peckish|stuffed)$/;
const otherBody = x => { const f = String(x?.feeling ?? '').trim().toLowerCase(); if (!BODY_FEEL.test(f) || x.about) return false; const c = String(x.cause ?? '').trim(); return c ? BODY_CAUSE.test(c) : NO_CAUSE_BODY.test(f); };
export const bodyNotFeeling = x => tempBody(x) || otherBody(x);
export function feelKey(label, about = '') {
    const id = feelingId(label) ?? '';
    return { id, key: `${id || `x:${low(label).slice(0, 40)}`}${about ? `>${low(about).split(/\s+/).pop()}` : ''}` };
}
// Time passing: passing moods fade by story hours; lasting ones only across a long skip, and slowly.
// Aches and passing discomforts that rest, warmth, a rub or a painkiller ease: in a scene that does that they wear off
// in a handful of replies, not a story night.
export const EASED = new Set(['aching', 'sore', 'headache', 'migraine', 'cramps', 'sore_after_sex', 'exerted', 'cold', 'weak', 'limping', 'lightheaded', 'nauseous', 'hungover']);
export const EASING = /\b(?:massag\w*|rub(?:s|bed|bing)?\b|knead\w*|in (?:the |her |his |their )?bed\b|under the (?:duvet|covers|blankets?|quilt|sheets)|lying (?:down|back)|lies (?:down|back)|rest(?:s|ed|ing)\b|(?:hot|warm) (?:bath|shower|water bottle|compress)|heating pad|ice pack|painkillers?|aspirin|tylenol|ibuprofen|by the fire|warm(?:s|ed|ing|er)? (?:him|her|them|up)\b)/i;
// ease: true for everyone, or { char, user } (5.1.32: only whoever the rest, rub or warmth is for).
function passTime(W, hours, fade = 1, heal = 1, pos = W.pos, ease = false) {
    if (!(hours > 0)) return;
    const eases = p => ease === true || Boolean(ease && typeof ease === 'object' && ease[p.role]);
    W.hours += hours;
    // 5.1.47: a long skip (three days or more) closes what was live going into the next reply ("whether she told
    // anyone"), and plans and holdbacks from before it go quiet: they come back only when the story touches them again.
    if (hours >= LONG_SKIP_H) { W.stirred = []; for (const p of Object.values(W.people ?? {})) for (const w of p.wants ?? []) if (!['acted', 'dropped'].includes(w.stage)) w.cold = true; }
    // 5.1.29: facts that run a course (in pain 12 h, a headache 6, sweaty 2, injured 240) wear off by story hours, as on
    // classic; on 5 they stayed on until a report said "off", so a backache lasted all night in bed. Wounds and illness
    // heal at the Danger and Body dials' pace. A fact that ends can leave its after-state (injured -> sore).
    for (const p of Object.values(W.people)) for (const [id, x] of Object.entries(p.facts?.on ?? {})) {
        const lasts = BY_ID[id]?.lasts ?? 0; if (!(lasts > 0)) continue;
        x.h = (x.h ?? 0) + hours * (HURTS.has(id) ? heal : 1) + (eases(p) && EASED.has(id) ? 2 + hours * 2 : 0);
        if (x.h < lasts) continue;
        delete p.facts.on[id]; p.facts.off[id] = pos; (p.facts.ran ??= {})[id] = pos;
        const then = BY_ID[id]?.then; if (then && BY_ID[then] && !p.facts.on[then]) { p.facts.on[then] = { v: Math.round((x.v ?? 60) * 0.8), at: pos, h: 0 }; delete p.facts.off[then]; }
    }
    // The player's story facts (the report's full "you" list) age the same way, so a list copied forward each reply
    // still lets an ache go.
    for (const p of Object.values(W.people)) { const st = p.facts?.story; if (!st?.age) continue;
        for (const id of Object.keys(st.age)) st.age[id] += hours * (HURTS.has(id) ? heal : 1) + (eases(p) && EASED.has(id) ? 2 + hours * 2 : 0);
        st.ids = (st.ids ?? []).filter(id => !(BY_ID[id]?.lasts > 0 && (st.age[id] ?? 0) >= BY_ID[id].lasts)); }
    for (const p of Object.values(W.people)) for (const [k, f] of Object.entries(p.feel)) {
        // 5.1.44 (her ask: a two-week skip moves feelings on): over a long skip a lasting feeling eases by what it is.
        // Love and attachment hold for a year or more; grief and shame for months; anger, fear and grudges ease faster.
        // One she set by hand stays as she set it. What the story has made of them since is the reply's to say.
        const half = isLasting(f) ? (hours >= LONG_SKIP_H && f.src !== 'you' ? skipHalf(f) : 0) : MOOD_HALF_H * (fade > 0 ? fade : 1) * (BOND_MOOD(f) ? 3 : 1);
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
    // 5.1.30: judged against the level it last landed at (top), not where it has faded to: a note line copied back each
    // reply ("afraid strongly / found out") used to lift it straight back up, so it never faded. The same cause, any age,
    // is an echo; with no cause, only within ECHO_WITHIN. An echo changes nothing, not even when it last landed.
    const echo = raw > 0 && f && Math.min(95, raw) <= (f.top ?? f.v) && (x.cause ? (f.causes ?? []).some(c => overlap(c.text, x.cause) >= 0.5) : pos - f.at <= ECHO_WITHIN);
    if (echo) return f;
    const target = Math.min(95, raw);
    // The reporter's own word when it is one of the label's names ("irritated", not "angry").
    const alts = id ? String(BY_ID[id]?.label ?? '').split('/').map(t => t.trim().toLowerCase()).filter(Boolean) : [];
    const next = f ?? { id, label: id ? (alts.includes(low(x.feeling)) ? low(x.feeling) : alts[0] ?? x.feeling) : x.feeling, v: 0, about, causes: [], at: pos, src };
    const was = f ? next.v : 0;
    next.v = clamp(Math.round(raw <= 0 ? was + raw : !f ? target : echo ? was : was < target ? Math.max(target, was + 4) : Math.max(was, Math.min(target + 15, was + 4))), 0, 100);
    next.at = pos; next.top = next.v; if (f && alts.includes(low(x.feeling))) next.label = low(x.feeling); if (src === 'story' && next.src === 'old') next.src = 'story';
    if (x.cause) { next.causes = [{ text: x.cause, at: pos }, ...next.causes.filter(c => overlap(c.text, x.cause) < 0.6)].slice(0, CAUSES_KEPT); }
    if (next.v <= 0) { delete p.feel[key]; return null; }
    p.feel[key] = next; return next;
}
// A want moving on its ladder. The same want (most words in common) moves; a new one joins.
const STAGES = ['desire', 'considering', 'planning', 'restraining', 'acted', 'dropped'];
export function stepWant(p, x, pos, src = 'story') {
    if (!STAGES.includes(x.stage)) return;
    let w = p.wants.find(y => y.stage !== 'dropped' && overlap(y.text, x.want) >= 0.5);
    // 5.1.32: done or dropped said in other words ("kiss Lamb" then "finally kisses her in the hall"): the closest live
    // want it touches, so the first one doesn't stay held back and keep being sent.
    if (!w && ['acted', 'dropped'].includes(x.stage)) { let best = 0; for (const y of p.wants) { if (['acted', 'dropped'].includes(y.stage)) continue; const o = Math.max(overlap(y.text, x.want), stemOverlap(y.text, x.want)); if (o >= 0.34 && o > best) { best = o; w = y; } } }
    if (!w) { w = { text: x.want, stage: x.stage, about: x.about ?? '', at: pos, since: pos, src }; p.wants.push(w); }
    else { if (w.stage !== x.stage) w.since = pos; w.stage = x.stage; w.at = pos; w.cold = false; }
    // Done or dropped wants leave the ladder after a while; the album keeps the moment.
    p.wants = p.wants.filter(y => !(['acted', 'dropped'].includes(y.stage) && pos - y.at > 40));
    // 5.1.30: over the cap, finished ones go first, then the oldest plain desires; live plans and holdbacks stay.
    while (p.wants.length > 16) { const order = ['dropped', 'acted', 'desire', 'considering', 'restraining', 'planning'];
        let drop = null; for (const st of order) { drop = p.wants.find(y => y.stage === st); if (drop) break; }
        p.wants = p.wants.filter(y => y !== (drop ?? p.wants[0])); }
}
export const pruneWants = (p, pos) => { p.wants = p.wants.filter(y => !(['acted', 'dropped'].includes(y.stage) && pos - y.at > 40)); };
// What experience leaves: the same kind and about-the-same thing grows; one report is weak, repetition makes it strong.
export const IMPRINT_KINDS = ['conditioning', 'association', 'expectation', 'rationalisation', 'sensitivity', 'dependence', 'trust', 'fixation', 'habit', 'principle'];
export function stepImprint(p, x, pos) {
    const kind = IMPRINT_KINDS.includes(x.kind) ? x.kind : 'habit';
    let m = p.imprints.find(y => y.kind === kind && overlap(y.text, x.text) >= 0.5 && low(y.about) === low(x.about ?? ''));
    if (x.broken) { if (m) { m.n = Math.max(0, m.n - 2); m.at = pos; m.broken = pos; if (!m.n) p.imprints = p.imprints.filter(y => y !== m); } return; }
    if (!m) { m = { kind, text: x.text, about: x.about ?? '', n: 0, at: pos, first: pos, ev: [] }; p.imprints.push(m); }
    // 5.1.30: reported again within LINK_REST (about three replies) of the last report is the note's line said back,
    // not experience again: it only counts after a gap.
    else { const said = pos - (m.seen ?? m.ev.at(-1) ?? -99) < LINK_REST; m.seen = pos; if (said) return; }
    m.seen = pos;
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

// ---- 5.1.32: needs, facts and need-like feelings the story resolves ----
const AROUSAL_IDS = { horny: 1, heated: 1, desperate_for_it: 1, sexually_frustrated: 1, teased_to_breaking: 1, craving: 1, starved_for_them: 1, touchy: 1, pent_up: 1 };
const NEED_FACTS = { hunger: ['hungry', 'starving'], bladder: ['needs_toilet'], hygiene: ['dirty', 'sweaty', 'smells_of_sex'], energy: ['up_all_night'] };
const RELIEF_BY = (() => { const out = {}; for (const [need, x] of Object.entries(RELIEVES)) for (const id of x.by) (out[id] ??= []).push([need, x.k]); return out; })();
// A fact ending: off the list (its after-state follows when it was on: drunk leaves hungover), and off for good for
// whatever she or the card set by hand (the view reads facts.off), unless pinned. Blocked from coming straight back
// while a report keeps copying it.
export function endFact(p, id, pos, block = true) {
    if (!p?.facts) return;
    const was = p.facts.on?.[id];
    if (was) { delete p.facts.on[id]; const then = BY_ID[id]?.then; if (then && BY_ID[then] && !p.facts.on[then]) { p.facts.on[then] = { v: Math.round((was.v ?? 60) * 0.8), at: pos, h: 0 }; delete p.facts.off[then]; } }
    const st = p.facts.story; if (st?.ids?.includes(id)) st.ids = st.ids.filter(x => x !== id);
    p.facts.off[id] = pos; if (block) (p.facts.ran ??= {})[id] = pos;
    if (p.facts.eased) delete p.facts.eased[id];
}
// Eased (a rub, a painkiller for the soreness): half the time it had left goes the first time, the second time it ends.
function easeFact(p, id, pos) {
    const on = p.facts.on?.[id], st = p.facts.story, hers = st?.ids?.includes(id);
    const n = ((p.facts.eased ??= {})[id] = (p.facts.eased[id] ?? 0) + 1);
    if (n >= 2) { if (on || hers || p.role) endFact(p, id, pos); return; }
    const lasts = BY_ID[id]?.lasts ?? 0;
    if (on && lasts > 0) on.h = Math.max(on.h ?? 0, (on.h ?? 0) + (lasts - (on.h ?? 0)) * 0.5);
    if (hers && lasts > 0) st.age[id] = Math.max(st.age?.[id] ?? 0, (st.age?.[id] ?? 0) + (lasts - (st.age?.[id] ?? 0)) * 0.5);
}
// Need-like feelings eased: k 1 or more ends one, less takes off about 40 x k. aim: only a need with no target, or one
// aimed at whoever answered it (being hugged by her doesn't end missing his wife).
function relieve(p, ids, pos, by, aim) {
    for (const [key, f] of Object.entries(p.feel)) {
        const k = ids[f.id]; if (!(k > 0)) continue;
        if (f.about && aim !== null && !(aim && sameName(f.about, aim))) continue;
        const v = k >= 1 ? 0 : Math.round(f.v - 40 * k);
        if (v < 8) delete p.feel[key]; else { f.v = v; f.top = Math.min(f.top ?? v, v); }
        (p.relieved ??= {})[key] = pos;
        if (p.feel[key]) p.feel[key].eased = { by, at: pos };
    }
}
// A landed feeling relieving the need-like ones it answers, by its own strength. Aimed relief answers needs aimed at
// the same person; unaimed relief answers unaimed needs and needs aimed at the two main people (they're in the scene).
function relieveLanded(p, rid, strength, about, pos, ctx) {
    for (const [need, k] of RELIEF_BY[rid] ?? []) for (const [key, f] of Object.entries(p.feel)) {
        if (f.id !== need) continue;
        if (f.about && !(about ? sameName(f.about, about) : (sameName(f.about, ctx.char ?? '') || sameName(f.about, ctx.player ?? '')))) continue;
        const v = Math.round(f.v - strength * k);
        if (v < 8) delete p.feel[key]; else { f.v = v; f.top = Math.min(f.top ?? v, v); f.eased = { by: rid, at: pos }; }
        (p.relieved ??= {})[key] = pos;
    }
}
const first5 = s => String(s ?? '').trim().split(/\s+/).find(w => !/^(?:doctor|dr\.?|mr\.?|mrs\.?|ms\.?|miss|nurse|professor|the)$/i.test(w)) ?? String(s ?? '');
// 5.1.40: grudge-like feelings at a person, and the warm ones that wear them down.
export const GRUDGE = new Set(['resentful', 'sour', 'sullen', 'petulant', 'grumpy', 'snappish', 'passive_aggressive', 'icy', 'frosty_politeness', 'arms_length', 'silent_treatment', 'stonewalling', 'dismissive', 'unimpressed', 'wounded_pride', 'spiteful', 'petty', 'petty_rage', 'indignant', 'frustrated', 'exasperated']);
export const WARM = new Set(['happy', 'affectionate', 'grateful', 'grateful_joy', 'flattered', 'charmed', 'smitten', 'proud_of_them', 'warm', 'soft', 'soft_spot', 'melting', 'deeply_moved', 'tender_after_cruelty', 'indulgent', 'cherishing', 'sweet_on_them', 'fond_exasperation', 'grudging_fondness', 'forgiving', 'tickled', 'basking', 'cosy_happiness', 'savouring', 'content', 'cuddly', 'caring', 'romantic', 'devotion_quiet', 'openhearted']);
function easeGrudges(p, landed, pos, ctx) {
    const at = x => x.about && !sameName(x.about, p.name) ? x.about : '';
    const hits = (f, who) => who ? sameName(f.about, who) || sameName(who, f.about) : (sameName(f.about, ctx.player ?? '') || sameName(f.about, ctx.char ?? ''));
    for (const [key, f] of Object.entries(p.feel)) {
        if (p.role === 'user' || !(GRUDGE.has(f.id) || ['cruel', 'cold'].includes(BY_ID[f.id]?.category)) || !f.about || f.src === 'you') continue;
        // Held up again for real this reply (it landed, not an echo of the note's line copied back): no easing.
        if (f.at === pos) continue;
        const warm = landed.filter(x => x.delta > 0 && WARM.has(feelingId(x.feeling)) && hits(f, at(x)));
        if (!warm.length) continue;
        const by = Math.max(...warm.map(x => Math.round(step5(x.delta) * 0.25)));
        const v = f.v - Math.max(3, by);
        if (v < 8) { delete p.feel[key]; (p.relieved ??= {})[key] = pos; continue; }
        // top stays where it last landed, so the note's line copied back ("resentful, strongly, same reason") is still
        // an echo and doesn't lift it back up.
        f.v = v; f.eased = { by: warm[0].feeling, at: pos };
    }
}
// What the story's prose did (engine/resolve.js actsIn, worked out in app/v5/world.js): acts.char and acts.user.
function applyActs(W, acts, ctx, pos) {
    const people = { char: Object.values(W.people).find(x => x.role === 'char') ?? personOf(W, ctx.char, ctx), user: personOf(W, ctx.player, ctx) };
    for (const k of ['char', 'user']) {
        const p = people[k], list = acts[k] ?? []; if (!p || !list.length) continue;
        const { off, ease } = factsEnded(list);
        for (const id of off) endFact(p, id, pos);
        for (const id of ease) easeFact(p, id, pos);
        const other = k === 'char' ? ctx.player : ctx.char;
        relieve(p, feelingsRelieved(list), pos, list[0]?.text ?? 'the story', other ?? '');
        // Someone coming back ends the other's missing them and waiting on them.
        if (arrivals(list)) { const q = people[k === 'char' ? 'user' : 'char']; if (q) relieve(q, { missing_them: 1, waiting_on_them: 1, separation_anxiety: 0.6, left_behind: 1 }, pos, 'came back', p.name); }
    }
}

// One step: a message. input = { pos, key, user, who, report, hours, cap(name) }. ctx = { char, player }.
// edits: the player's own changes at this position { feel: [{ who, label, about, v }], wants: [...] }.
export function stepWorld(W, input, ctx, edits = null) {
    W.pos = input.pos; W.steps++;
    passTime(W, input.hours, input.fade, input.heal ?? 1, input.pos, input.ease === true || (input.ease && typeof input.ease === 'object') ? input.ease : false);
    const r = input.report;
    if (r && !input.user) {
        const writer = personOf(W, input.who || ctx.char, ctx);
        const capOf = (p, x) => (input.pace?.(p?.name, x?.feeling) ?? 1);
        // 5.1.30: in a group chat, one character's report doesn't move another member's state (each writes their own).
        const otherMember = who => (ctx.members ?? []).some(m => sameName(who, m) && !sameName(who, writer?.name ?? '') && !sameName(who, ctx.player ?? ''));
        const pOf = x => x.who ? (otherMember(x.who) ? null : personOf(W, x.who, ctx)) : writer;
        const moment = { pos: input.pos, key: input.key, text: r.moment ?? '', meant: r.meant ?? [], feelings: [], her: [], stirred: r.stirred ?? [], wants: r.wantSteps ?? [] };
        for (const x of r.landed ?? []) {
            if (bodyNotFeeling(x)) continue;
            const p = pOf(x); if (!p) continue;
            // 5.1.2: her character's feelings move from what the report reads in her own message (her words, thoughts and
            // actions), the same way as everyone's; marked 'read' so pages can say where they came from. The note never
            // asks Claude to write them (prompt.js keeps her side the player's to write). Still listed as readings for the log.
            let about = x.about && !sameName(x.about, p.name) ? x.about : '';
            // 5.1.40: an unaimed grudge or anger whose reason names one side character ("Alice taught Lamb what she
            // shouldn't know") is at that character. Left bare, it went out as "resentful, strongly" and was played at
            // whoever was in the room. Only side characters: never guessed onto the main two.
            if (!about && x.cause && ['angry', 'cold', 'cruel'].includes(BY_ID[feelingId(x.feeling)]?.category)) {
                const named = Object.values(W.people).filter(q => q.role === 'cast' && q !== p && new RegExp(`\\b${first5(q.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(x.cause));
                if (named.length === 1) about = named[0].name;
            }
            // 5.1.32: a need just relieved (he ate, they played) said back within a few replies is the old wording.
            { const fk = feelKey(x.feeling, about); if (NEED_FEEL.has(fk.id) && p.relieved?.[fk.key] != null && input.pos - p.relieved[fk.key] <= 4 && x.delta > 0 && x.delta < 25 && !p.feel[fk.key]) continue; }
            if (p.role === 'user') { const rd = { feeling: x.feeling, about: x.about, cause: x.cause, at: input.pos }; p.readings = [...p.readings, rd].slice(-30); moment.her.push(rd); }
            const f = landFeeling(p, x, input.pos, capOf(p, x), p.role === 'user' ? 'read' : 'story', about);
            // Aimed only when the target is a person: someone in the story, or a name ("the exam" and "traffic" aren't).
            if (f && about) f.aimed = Boolean(personOf(W, about, ctx, false)) || /^(?:[A-Z]|her\b|him\b|them\b|his\b)/.test(about.trim());
            moment.feelings.push({ who: p.name, feeling: x.feeling, delta: x.delta, about, cause: x.cause, v: f?.v ?? 0 });
        }
        // 5.1.44: wants move on their ladder (this line was lost in 5.1.32, so no want the story named was ever kept).
        for (const x of r.wantSteps ?? []) { const p = pOf(x); if (p) stepWant(p, x, input.pos, p.role === 'user' ? 'read' : 'story'); }
        // 5.1.32: a feeling that answers a need-like one relieves it (entertained ends bored, cuddly ends lonely, sated
        // ends horny). Ordinary opposites (angry and calm) are left alone: mixed feelings are wanted.
        for (const x of r.landed ?? []) { if (!(x.delta > 0) || bodyNotFeeling(x)) continue; const p = pOf(x); if (!p) continue;
            const rid = feelingId(x.feeling); if (rid) relieveLanded(p, rid, step5(x.delta), x.about && !sameName(x.about, p.name) ? x.about : '', input.pos, ctx); }
        // 5.1.40: warmth at someone wears down a grudge at them. A reply where he's pleased with her, grateful, charmed
        // or touched by what she did eases resentment, sourness, sulking and coldness at her a little (more the stronger
        // the warmth), unless the same report lands the grudge again for a new reason (the note's line said back is an
        // echo and doesn't count). Deep wounds (hurt, betrayed, hateful, vengeful)
        // and anything she set by hand stay as they are; only the story or she moves those. Before, a grudge at her never
        // eased unless a report said so in as many words, so it was sent every reply and he kept playing it.
        for (const p of new Set((r.landed ?? []).map(x => bodyNotFeeling(x) ? null : pOf(x)).filter(Boolean))) easeGrudges(p, (r.landed ?? []).filter(x => !bodyNotFeeling(x) && pOf(x) === p), input.pos, ctx);
        // Release (the desire field) ends his arousal.
        if (r.desire?.release && writer) relieve(writer, AROUSAL_IDS, input.pos, 'release', '');
        // The report's needs: a need it calls fine or okay ends the facts that went with it (he ate: not hungry).
        for (const [need, v] of Object.entries(r.needs ?? {})) if (writer && Number(v) >= 60) for (const id of NEED_FACTS[need] ?? []) endFact(writer, id, input.pos, false);
        for (const x of r.imprints ?? []) { const p = pOf(x); if (p) stepImprint(p, x, input.pos); }
        // Expectations from the old field are imprints of their own kind.
        for (const x of r.expects ?? []) { const p = pOf(x); if (p) stepImprint(p, { kind: 'expectation', text: x.text ?? '', about: '', broken: x.broken }, input.pos); }
        for (const x of r.faces ?? []) { const p = pOf(x); if (p) p.faces = [...p.faces, { to: x.to ?? '', shows: [].concat(x.shows ?? []).join(', '), at: input.pos }].slice(-20); }
        for (const x of r.self ?? []) { const p = pOf(x); if (p) p.self = [...p.self, { text: x.text ?? '', at: input.pos }].slice(-12); }
        // Facts the story put on or took off, for whoever they belong to (the character's own list, hers from "you").
        // A fact coming on takes its opposite off (Drunk takes off Tipsy), unless this report put both on. Only an
        // opposite the story put on: one she set by hand stays hers. input.opposites: Settings' "Opposite facts" switch.
        const onNow = new Set((r.facts ?? []).filter(x => x.id && !x.off).map(x => x.id));
        for (const x of r.facts ?? []) { const id = x.id; if (!id) continue; if (x.off) { delete writer.facts.on[id]; writer.facts.off[id] = input.pos; } else { const was = writer.facts.on[id];
            // Just wore off by time: reports that keep repeating it are the old wording, not a new hurt. Once a report has
            // left it out (and a couple of replies have passed), a new one counts again.
            if (!was && writer.facts.ran?.[id] != null) continue;
            writer.facts.on[id] = was ? { ...was } : { v: 60, at: input.pos, h: 0 }; delete writer.facts.off[id];
            if (input.opposites !== false) for (const o of OPPOSITE_OF[id] ?? []) if (!onNow.has(o) && writer.facts.on[o]) { delete writer.facts.on[o]; writer.facts.off[o] = input.pos; } } }
        for (const id of Object.keys(writer.facts.ran ?? {})) if (!onNow.has(id) && input.pos - writer.facts.ran[id] > 4) delete writer.facts.ran[id];
        if (Array.isArray(r.youIds)) { const her = personOf(W, ctx.player, ctx); if (her) {
            // 5.1.32: a fact of hers the story ended (she ate, dried off, was untied) stays ended while the list keeps
            // copying it; once a list leaves it out and a few replies pass, a new mention counts again.
            const ran = her.facts.ran ??= {}, ids = r.youIds.filter(id => ran[id] == null);
            for (const id of Object.keys(ran)) if (!r.youIds.includes(id) && input.pos - ran[id] > 4) delete ran[id];
            const age = Object.fromEntries(ids.map(id => [id, her.facts.story?.age?.[id] ?? 0]));
            her.facts.story = { ids: ids.filter(id => !(BY_ID[id]?.lasts > 0 && age[id] >= BY_ID[id].lasts)), at: input.pos, age }; } }
        if (r.youOff?.length) { const her = personOf(W, ctx.player, ctx); if (her) for (const id of r.youOff) endFact(her, id, input.pos); }
        for (const x of r.links ?? []) { const p = pOf(x); if (p) stepLink(W, p, x, input.pos); }
        for (const x of r.power5 ?? []) W.power.push({ ...x, at: input.pos });
        // 5.1.5: the same shared thing named again (supper at nine, every night) refreshes the entry instead of piling up copies.
        for (const x of r.us ?? []) { const same = W.profile.findIndex(e => e.kind === x.kind && String(e.text).toLowerCase() === String(x.text).toLowerCase()); const first = same >= 0 ? W.profile[same].first ?? W.profile[same].at : input.pos; if (same >= 0) W.profile.splice(same, 1); W.profile.push({ ...x, at: input.pos, first }); }
        // 5.1.30: the same story said back (overlapping the last one for that person) isn't a new shift.
        for (const x of r.stories ?? []) { const last = W.stories.filter(y => sameName(y.who ?? '', x.who ?? '')).at(-1); if (last && overlap(last.text, x.text) >= 0.6) continue; W.stories.push({ ...x, at: input.pos }); }
        for (const x of r.proposals ?? []) W.proposals.push({ ...x, at: input.pos });
        // The dice: each spare die the report says it used, checked against the dice offered for this reply (input.dice,
        // kept on the message), and the skill checks it says were used (r.used, "name: skill") matched to the checks
        // offered. A very bad or brilliant result rolls its fallout's shape now (engine/v5/dice.js), by the code's own result.
        const offered = input.dice ?? null, dc = offered?.dc ?? 12, results = [];
        // 5.1.30: with "Roll for your character" off, a die the report says it used for her counts for nothing (her
        // own writing decides how her tries go), so it leaves no result and no fallout.
        const herDie = x => input.herRolls === false && x?.who && sameName(x.who, ctx.player ?? '');
        (r.draws ?? []).forEach((x, i) => { if (herDie(x)) return; const c = checkDraw(x, offered?.draws, dc, i); W.dice.push({ ...x, at: input.pos, ok: c.ok, why: c.why, want: c.want }); results.push({ who: x.who, what: x.what, result: c.want }); });
        for (const u of r.used ?? []) {
            const [who, skill] = String(u).split(/:\s*/); if (!skill) continue; if (herDie({ who })) continue;
            const hit = (offered?.rolls ?? []).find(k => sameName(who, k.a) && overlap(skill, k.skill) >= 0.5); if (!hit) continue;
            const result = hit.tier ? TIER_RESULT[hit.tier] : hit.win ? 'good' : 'poor';
            W.dice.push({ who: hit.a, what: hit.skill, roll: hit.roll, level: hit.level, total: hit.total, result, kind: hit.kind, at: input.pos, ok: true, used: true });
            results.push({ who: hit.a, what: String(hit.skill).replace(/\s*\(.*$/, ''), result });
        }
        W.fallout ??= [];
        for (const x of results) { const f = rollFallout(input.key ?? String(input.pos), { ...x, pos: input.pos, hours: W.hours }); if (f) W.fallout.push(f); }
        W.fallout = W.fallout.slice(-20);
        if (moment.text || moment.feelings.length || moment.meant.length) { W.moments.push(moment); if (W.moments.length > 300) W.moments = W.moments.slice(-300); }
        // 5.1.30: an open thing reported again keeps when it first came up (since), so the note can let an old one go.
        const prevStirred = W.stirred ?? [];
        W.stirred = (r.stirred ?? []).map((x, i) => { const old = prevStirred.find(y => sameName(y.who ?? '', x.who ?? '') && overlap(y.what ?? y.text ?? '', x.what ?? x.text ?? '') >= 0.6); return { ...x, at: input.pos, i, since: old?.since ?? old?.at ?? input.pos }; });
        W.power = W.power.slice(-60); W.profile = W.profile.slice(-80); W.stories = W.stories.slice(-20); W.proposals = W.proposals.slice(-20); W.dice = W.dice.slice(-200);
    }
    if (!input.user && input.acts) applyActs(W, input.acts, ctx, input.pos);
    if (!input.user) for (const p of Object.values(W.people)) pruneWants(p, input.pos);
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
    const moods = {}, about = {}, aims = {};
    for (const f of Object.values(p?.feel ?? {})) {
        if (!f.id || !(f.v > 0)) continue;
        if (!(moods[f.id] >= f.v)) { moods[f.id] = f.v; if (f.about) about[f.id] = f.about; else delete about[f.id]; }
        // 5.1.49: everyone each feeling is at ('' for at no one), so "possessive at Lamb" still counts when a stronger
        // possessive is at someone else.
        if (f.v >= 21) (aims[f.id] ??= []).push(f.about ?? '');
    }
    return { moods, about, aims };
}
