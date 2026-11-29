// Time skips move feelings on (2.0.49). When the story jumps ahead ("the next morning", "two days later", a board
// clock that leaps), the feelings of the scene before don't carry over as they were: arousal, adrenaline and
// in-the-moment heat are gone, anger and fear cool, while grief, love and attachment linger far longer. Runs before
// the reply's own hidden line, so what the new scene brings is added on top of what's left. Pinned feelings stay.
import { BY_ID, sectionOf } from '../data/catalogue.js';

// What's left of a feeling after a skip, by mood family, at each size of skip: [a few hours, next day, days, months].
const KEEP = {
    desire: [0.3, 0, 0, 0],
    energy: [0, 0, 0, 0],
    headspace: [0.2, 0, 0, 0],
    angry: [0.6, 0.35, 0.1, 0],
    scared: [0.6, 0.35, 0.15, 0],
    happy: [0.6, 0.35, 0.1, 0],
    bold: [0.6, 0.35, 0.1, 0],
    cruel: [0.7, 0.4, 0.15, 0],
    calm: [0.7, 0.5, 0.2, 0],
    masks: [0.8, 0.6, 0.3, 0],
    cold: [0.8, 0.7, 0.4, 0.15],
    sad: [0.9, 0.75, 0.5, 0.3],
    closeness: [0.9, 0.85, 0.7, 0.6],
    attachment: [0.95, 0.9, 0.8, 0.6],
};
// Feelings that are a longing rather than heat, so they outlast the scene even though they sit under desire.
const LINGER = new Set(['starved_for_them', 'forbidden_want', 'intellectual_chemistry', 'admiration_to_desire']);
export const SKIP_MIN = 2;
const tier = h => h >= 24 * 30 ? 3 : h >= 48 ? 2 : h >= 9 ? 1 : 0;
export const skipWords = h => h >= 24 * 30 ? 'months later' : h >= 48 ? 'days later' : h >= 9 ? 'the next day' : 'hours later';

// moods: someone's values; pins: what they pinned. Returns { id: [before, after] } for every feeling that changed.
export function skipFade(moods = {}, hours = 0, pins = {}) {
    if (!(hours >= SKIP_MIN)) return {};
    const t = tier(hours), out = {};
    for (const [id, v] of Object.entries(moods ?? {})) {
        const m = BY_ID[id];
        if (!(v > 0) || !m || m.kind !== 'mood' || sectionOf(m) !== 'mood' || pins?.[id]) continue;
        const keep = LINGER.has(id) ? KEEP.attachment[t] : KEEP[m.category]?.[t];
        if (keep === undefined) continue;
        const next = Math.round(v * keep), after = next < 10 ? 0 : next;
        if (after !== v) out[id] = [v, after];
    }
    return out;
}
