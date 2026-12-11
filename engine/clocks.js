// 3.1: clocks. Circles of 4 to 8 segments for things that are coming: found out for an affair, breaking for
// captivity, the deal's last day for a contract. Risky moments fill segments; when a clock is full it lands.
//   mode 'ask' (the default): when full, a "Let it land now?" chip, and nothing happens until it's tapped.
//   mode 'auto': it lands by itself on the next reply. mode 'off': it doesn't tick.
// Clocks tick only while the people in them are in the scene (a cast member's clock waits while they're away), and
// follow Pace. Everything is read back from the chat, so a swipe takes its ticks with it.
import { pt } from './util.js';

// The clock a shape brings, [label, size, words that tick it]. Shapes without one bring none.
export const SHAPE_CLOCKS = {
    captor: ['Breaks, or breaks out', 8, 'escape run door key window lock break broke breaking gave in'],
    affair: ['Found out', 6, 'almost caught nearly suspicious noticed lipstick perfume phone late lie lied'],
    secrets: ['The secret comes out', 6, 'suspect suspects noticed slip slipped almost nearly lie lied'],
    contract: ['The deal\u2019s last day', 6, 'contract deal terms days end deadline'],
    forbidden: ['Caught together', 6, 'almost caught seen nearly someone saw door'],
    revenge: ['The plan is ready', 6, 'plan revenge payback ready close closer'],
    triangle: ['Forced to choose', 6, 'choose choice jealous between both other'],
    cat_mouse: ['Caught', 6, 'caught trap close closer corner cornered found'],
    corruption: ['Past the point of no return', 8, 'further again crossed line worse first time'],
    conditioning: ['It takes hold', 8, 'believe believes remember forgot doubt again'],
    second_chance: ['The real apology', 6, 'sorry apology forgive forgave chance'],
    slow_burn: ['Someone says it', 6, 'almost nearly want feel love kiss'],
    pining: ['Someone says it', 6, 'almost nearly want feel love'],
    hate_lust: ['Someone gives in', 4, 'kiss grab pin wall bed'],
    on_off: ['The next blow-up', 4, 'fight shout slam leave again'],
    toxic: ['The next blow-up', 4, 'fight shout slam leave again cruel'],
    predator: ['Cornered', 4, 'corner cornered close trap run'],
    obsession: ['Crosses a line', 6, 'follow followed watch watched took kept'],
};
export const CLOCK_MODES = [['ask', 'Ask me'], ['auto', 'Auto'], ['off', 'Off']];
const PACE_RATE = { slow: 0.6, steady: 1, quick: 1.4 };
// How often a clock creeps a segment by itself while its shape is the one they're in, in replies, by pace.
const DRIFT = { slow: 10, steady: 6, quick: 4 };
export const clockKey = t => String(t ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 40);
export function cleanClocks(raw) {
    return (Array.isArray(raw) ? raw : []).filter(c => c && typeof c.label === 'string' && c.label.trim()).slice(0, 8).map(c => ({
        key: clockKey(c.key ?? c.label), label: String(c.label).replace(/[<>\n]/g, '').trim().slice(0, 40), size: Math.max(4, Math.min(8, Math.round(Number(c.size) || 6))),
        mode: ['ask', 'auto', 'off'].includes(c.mode) ? c.mode : 'ask', who: Array.isArray(c.who) ? c.who.map(x => String(x).slice(0, 40)).filter(Boolean).slice(0, 3) : [],
        shape: typeof c.shape === 'string' ? c.shape.slice(0, 20) : '', words: typeof c.words === 'string' ? c.words.slice(0, 200) : '',
        made: Number.isFinite(c.made) ? c.made : 0, approved: Number.isFinite(c.approved) ? c.approved : null, extra: Number.isFinite(c.extra) ? Math.max(-8, Math.min(8, c.extra)) : 0,
        ...(typeof c.mk === 'string' && c.mk ? { mk: c.mk.slice(0, 120) } : {}),
    }));
}
// One hidden-line "clock" field: "found out +1; caught +2" or a new one, "Jake forced to choose +1". [{ name, step }].
export function readClockTicks(raw) {
    const out = [];
    for (const part of String(raw ?? '').split(';')) {
        const m = part.trim().replace(/[\u2212\u2013]/g, '-').match(/^(.{3,40}?)\s*([+-]\s*\d)\s*$/);
        if (m) out.push({ name: m[1].trim(), step: Math.max(-2, Math.min(3, Number(m[2].replace(/\s/g, '')))) });
    }
    return out.slice(0, 3);
}
const sameClock = (name, c) => { const a = clockKey(name), b = c.key; return a === b || a.includes(b) || b.includes(a) || b.split(' ').filter(w => w.length > 3).every(w => a.includes(w)); };
// Where each clock stands after the replies in list ([{ pos, ticks, shape, words, present }] oldest first).
//   ticks: [{ name, step }] from the hidden line; shape: the shape that reply; words: its text; present: names in it.
// Returns [{ ...clock, filled, full, fullAt, lands, landed, rate, odds }].
// 3.6.0: wild: how much faster clocks fill with How wild the story runs (Restless x1.15, Volatile x1.3, Chaos x1.5).
export function computeClocks(clocks = [], list = [], { pace = 'steady', now = 0, wild = 1 } = {}) {
    const rate = (PACE_RATE[pace] ?? 1) * wild, drift = DRIFT[pace] ?? 6;
    return clocks.map(c => {
        let filled = c.extra, fullAt = null, lastTick = -1, ticks = 0, inShape = 0, landed = null;
        const words = new Set(String(c.words ?? '').split(/\s+/).filter(Boolean));
        for (const x of list.filter(x => x.pos >= c.made)) {
            if (c.mode === 'off' || landed !== null) continue;
            // Only while its people are in the scene: a cast member's clock waits while they're away.
            if (c.who.length && !c.who.some(w => (x.present ?? []).some(p => p.toLowerCase().startsWith(w.toLowerCase().split(' ')[0])))) continue;
            let step = 0;
            for (const t of x.ticks ?? []) if (sameClock(t.name, c)) step += t.step;
            if (!step && words.size && (x.words ?? []).filter(w => words.has(w)).length >= 2) step = 0.5;
            if (!step && c.shape && x.shape === c.shape && ++inShape % drift === 0) step = 1;
            if (step) { filled = Math.max(0, Math.min(c.size, filled + step * rate)); if (step > 0) { ticks++; lastTick = x.pos; } }
            if (filled >= c.size && fullAt === null) fullAt = x.pos;
            if (fullAt !== null && x.pos > fullAt && (c.mode === 'auto' || (c.approved !== null && x.pos > c.approved))) landed = x.pos;
        }
        const full = filled >= c.size;
        // It lands on the next reply once it's full and allowed: Auto, or Ask me after the tap.
        const lands = full && landed === null && c.mode !== 'off' && (c.mode === 'auto' || c.approved !== null);
        // 5.1.35: a new clock read "This reply: certain" after one tick; the guess now waits for a few replies of history.
        const seen = list.filter(x => x.pos >= c.made).length || 1, per = ticks / Math.max(seen, 10);
        return { ...c, filled: Math.round(filled * 10) / 10, full, fullAt, lands, landed, lastTick, rate: per, odds: full ? 1 : Math.min(0.95, per) };
    });
}
// Lines for this reply: a clock that lands, and the ones over half full (about 10 tokens each).
// 3.6.4: scene and now: a clock still building ("Coming: ...") goes only when the scene touches it (its words or its
// people) or one reply in three, so an off-scene thread doesn't get pulled into every reply.
// 3.6.8: whether the player's words touch a clock (its words, its label's words or its people).
export function clockTouched(c, scene = '') {
    const t = ` ${String(scene).toLowerCase().replace(/[^a-z' ]/g, ' ')} `;
    return [...String(c.words ?? '').split(/\s+/), ...String(c.label ?? '').toLowerCase().split(/[^a-z']+/).filter(w => w.length > 3), ...(c.who ?? []).map(w => String(w).toLowerCase().split(' ')[0])]
        .filter(Boolean).some(w => t.includes(` ${w}`));
}
export function clockLines(list = [], n = '', u = '', { scene = '', now = 0, turn = now } = {}) {
    const out = [], touches = c => clockTouched(c, scene);
    for (const c of list) {
        if (c.mode === 'off' || c.landed !== null) continue;
        // 3.6.8: one reply in eight, not three, for a clock nobody mentioned.
        if (!c.lands && !c.full && !touches(c) && turn % 8 !== 0) continue;
        if (c.lands) out.push(`${pt(c.label)} lands this reply: it happens now, in full, and the story deals with what it brings${c.who.length ? ` for ${pt(c.who.join(' and '))}` : ''}.`);
        else if (c.full) out.push(`Right at the edge: ${pt(c.label)}. Everything points at it, and it hasn't happened yet.`);
        else if (c.filled / c.size >= 0.5) out.push(`Coming: ${pt(c.label)} (${Math.floor(c.filled)} of ${c.size}). Small signs build toward it${c.filled / c.size >= 0.75 ? ', and it is close' : ''}.`);
    }
    return out.slice(0, 3);
}
// The forecast for one clock, panel only: about how many replies until it fills at its recent rate.
export function clockForecast(c) {
    if (c.mode === 'off' || c.landed !== null) return '';
    if (c.full) return c.mode === 'ask' && c.approved === null ? 'Full: waiting for you' : 'Lands next reply';
    const left = c.size - c.filled;
    return c.rate > 0.02 ? `At this rate, full in about ${Math.max(1, Math.round(left / c.rate))} replies` : 'Not moving lately';
}
export const oddsWord = p => p >= 0.95 ? 'certain' : p >= 0.5 ? `about ${Math.round(p * 10)} in 10` : p >= 0.08 ? `about 1 in ${Math.max(2, Math.round(1 / p))}` : 'unlikely';
