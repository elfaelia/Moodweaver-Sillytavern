// Moodweaver 5: needs in the story (her ask, Dec 7: all needs exist, each can be switched off per person, bladder
// included; small occasional interruptions are fine, never constant; not everything is seen to off-screen).
// A body moment: once every few story hours (the Body dial: 10, 6, 4 or 3), the need that is lowest (at or under 60)
// may come up briefly in the reply, if the scene allows. Allowed, never required. Pure functions.
const CUE = { hunger: 'a hungry stomach', energy: 'tiredness', bladder: 'needing the toilet', hygiene: 'wanting a wash', comfort: 'being uncomfortable',
    social: 'wanting company', fun: 'restlessness', health: 'an ache or a sore spot' };
// needs: [{ id, value }] for them (switched-off ones already left out). hours: [story hours of each of their replies].
export function bodyMoment(needs = [], hours = [], every = 6) {
    if (!hours.length || !(every > 0)) return null;
    const now = hours.reduce((a, b) => a + b, 0), before = now - hours.at(-1);
    if (Math.floor(now / every) <= Math.floor(before / every)) return null;
    const low = needs.filter(nd => CUE[nd.id] && nd.value <= 60).sort((a, b) => a.value - b.value)[0];
    return low ? { id: low.id, cue: CUE[low.id] } : null;
}
export const bodyMomentLine = (m, n) => m ? `Body: if the scene allows, ${n}'s ${m.cue} can come up briefly this reply, then the scene goes on. It's allowed, not required.` : '';
// Her character's needs, from what the player wrote (never guessed): the low ones, as plain state.
export function herNeedsLine(needs = [], u) {
    const low = needs.filter(nd => nd.value <= 35);
    return low.length ? `From the player's own words, ${u}'s body right now: ${low.map(nd => `${nd.label.toLowerCase()} ${nd.value <= 15 ? 'critical' : 'low'}`).join(', ')}. What ${u} does about it is the player's to write.` : '';
}
