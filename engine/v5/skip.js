// 5.1.44 (her ask): a time skip she writes ("two weeks later") carries the whole story forward. The world has
// already lived through the time at her message (app/v5/world.js): needs seen to, passing moods gone, lasting ones
// eased by what they are, wounds further along. This line tells the reply the time has passed and what is still
// carried, and leaves what became of it to the reply: nothing here says how anyone feels about it now.
export const SKIP_LINE_MIN = 8;
const round = (v, unit) => Math.max(1, Math.round(v / unit));
export function skipSpan(h) {
    if (h >= 24 * 300) { const n = round(h, 24 * 365); return n === 1 ? 'about a year' : `about ${n} years`; }
    if (h >= 24 * 28) { const n = round(h, 24 * 30); return n === 1 ? 'about a month' : `about ${n} months`; }
    if (h >= 24 * 7) { const n = round(h, 24 * 7); return n === 1 ? 'about a week' : `about ${n} weeks`; }
    if (h >= 36) { const n = round(h, 24); return `about ${n} days`; }
    if (h >= 20) return 'about a day';
    return `about ${round(h, 1)} hours`;
}
// hours: the skip. carried: [{ name, items: [labels] }] (conditions still on after the time, health notes).
export function skipLine(hours, { carried = [] } = {}) {
    if (!(hours >= SKIP_LINE_MIN)) return '';
    const span = skipSpan(hours), long = hours >= 72;
    const still = carried.filter(c => c.items?.length).map(c => `${c.name}: ${c.items.slice(0, 4).join(', ')}`).join('; ');
    return `Time skip: ${span} passes before this reply. Over that time everyday needs were seen to unless the story has said otherwise, and passing moods have settled.`
        + (long ? ` Wounds and illnesses have had time to mend or to get worse, as fits each one${still ? ` (still with them: ${still})` : ''}, and what was left open between people can have eased or hardened.` : still ? ` Still with them: ${still}.` : '')
        + ' Start the reply in the new time and give the info board the new date and time.';
}
