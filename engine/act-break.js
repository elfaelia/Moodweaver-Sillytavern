// 3.10.0 the act cracking and dropping (her ask): very strong sadness or anger, or extreme stress, wears through the
// act (Traits \u203a Shows). Cracking thins it for the reply; dropped means it's gone and the real person and the
// feeling run the moment, anger as an outburst. Afterwards it comes back over a reply or two, not at once.
// How well the act holds (its hold setting) moves where it cracks and drops.
import { BY_ID } from '../data/catalogue.js';

export const BREAK_GROUPS = new Set(['sad', 'angry']);
const BACK_REPLIES = 2;
// [hold below, cracks at, drops at]
const LIMITS = [[30, 75, 85], [70, 80, 90], [101, 85, 95]];
export const actLimits = hold => { const [, crack, drop] = LIMITS.find(([max]) => (hold ?? 60) < max); return { crack, drop }; };
// st: the character's state; stress: stressNow() result or null; records: applied records (oldest first).
// Returns { mode: '' | 'crack' | 'drop' | 'back', feel: mood id or '', stress: bool }.
export function actBreak(st, stress = null, records = []) {
    if (!(st?.mask?.ids ?? []).length || st.mask.breaks === false) return { mode: '', feel: '', stress: false };
    const { crack, drop } = actLimits(st.mask.hold);
    const hot = Object.entries(st.moods ?? {}).filter(([id, v]) => v > 0 && BREAK_GROUPS.has(BY_ID[id]?.category) && BY_ID[id]?.kind === 'mood').sort((a, b) => b[1] - a[1])[0];
    const v = hot?.[1] ?? 0, feel = hot?.[0] ?? '';
    if (v >= drop || stress?.breaking) return { mode: 'drop', feel: v >= drop ? feel : '', stress: !(v >= drop) };
    if (v >= crack || (stress?.value ?? 0) >= 67) return { mode: 'crack', feel: v >= crack ? feel : '', stress: !(v >= crack) };
    // Coming back: a sad or angry feeling was at the drop line in the last couple of replies, or stress just broke.
    const was = records.slice(-BACK_REPLIES).some(r => Object.entries(r?.m ?? {}).some(([id, [a, b]]) => BREAK_GROUPS.has(BY_ID[id]?.category) && Math.max(a, b) >= drop));
    if (was || stress?.after) return { mode: 'back', feel: '', stress: false };
    return { mode: '', feel: '', stress: false };
}
