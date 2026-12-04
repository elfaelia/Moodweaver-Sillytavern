// 3.1: trauma bonds, as their own system. Runs on either side of a pair, from what the story does:
//   the cycle: tension building, the incident, reconciliation, calm, read from each reply's side steps;
//   intermittent reinforcement: warmth after harm bonds harder than steady warmth, and that grows the bond;
//   power imbalance and few alternatives speed it up;
//   dissonance: attachment rising while regard and trust stay low, the gap Claude writes;
//   trauma response: fight, flight, freeze or fawn, from who the bonded one is.
// "Consequences for me" (Settings): off, body only, or body and impulses, for what Claude may write in the player's
// character. Their words and big choices always stay theirs.
import { pt } from './util.js';

export const STAGES = { tension: 'tension building', incident: 'the incident', reconcile: 'reconciliation', calm: 'calm' };
export const CONSEQUENCES = [['off', 'Off'], ['body', 'Body only'], ['impulses', 'Body and impulses']];
// One reply's step on the bonded side (how they feel toward the other), and the other's toward them.
// harm: fear up or trust down hard; warmth: the other turns kind (their attachment, desire or regard up, or the
// bonded one's attachment rising).
const harmOf = (mine, theirs) => Math.max(0, (mine?.x ?? 0)) + Math.max(0, -(mine?.t ?? 0)) + Math.max(0, -(theirs?.a ?? 0)) / 2;
const warmthOf = (mine, theirs) => Math.max(0, theirs?.a ?? 0) + Math.max(0, theirs?.d ?? 0) / 2 + Math.max(0, mine?.a ?? 0);
// steps: [{ pos, me, them }] oldest first (me: the bonded side's step, them: the other's). side: where me stands now.
// power: control held over them, 0..100. alone: few alternatives (no one else close in the scene's world).
export function computeCycle(steps = [], side = {}, { power = 0, alone = false } = {}) {
    let stage = 'calm', strength = 0, since = 99, cycles = 0, steady = 0;
    const speed = 1 + Math.max(0, power) / 100 + (alone ? 0.4 : 0);
    for (const s of steps) {
        const harm = harmOf(s.me, s.them), warm = warmthOf(s.me, s.them);
        since++;
        if (harm >= 5) { stage = 'incident'; since = 0; steady = 0; continue; }
        if (warm >= 4 && since <= 4 && stage === 'incident') { stage = 'reconcile'; cycles++; strength += 14 * speed; continue; }
        if (warm >= 4) { steady++; strength += Math.max(0, 3 - steady) * speed; if (stage === 'reconcile' && since > 4) stage = 'calm'; continue; }
        if (harm >= 2) { stage = 'tension'; continue; }
        if (stage === 'reconcile' && since > 4) stage = 'calm';
        strength = Math.max(0, strength - 0.5);
    }
    const dissonance = Math.max(0, (side.a ?? 0) - Math.max(side.g ?? 0, side.t ?? 0));
    return { stage, strength: Math.min(100, Math.round(strength)), cycles, dissonance, on: strength >= 25 && cycles >= 1 };
}
// Fight, flight, freeze or fawn, from the bonded one's traits and feelings ({ id: value }).
const RESPONSE = [
    ['fight', /defian|fierce|temper|aggress|stubborn|rebel|brat|feisty|combative|violent|wrath/],
    ['flight', /avoid|flight|restless|indepen|runaway|escap|detached|aloof/],
    ['freeze', /timid|shy|anxious|passive|numb|dissociat|frozen|quiet|withdrawn/],
    ['fawn', /pleas|submiss|eager|agreeable|gentle|devot|people|soft|meek|obedien/],
];
export function responseOf(moods = {}) {
    const on = Object.entries(moods).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([id]) => id).join(' ');
    return RESPONSE.find(([, re]) => re.test(on))?.[0] ?? 'freeze';
}
const STAGE_NOTE = {
    tension: 'fear and fawning rise, and every small sign is read for danger',
    incident: 'the harm is fresh, and the body reacts before any thought',
    reconcile: 'any kindness now hits hardest and binds tightest',
    calm: 'the calm gets taken as proof it was never that bad',
};
const RESPONSE_NOTE = { fight: 'lashing out', flight: 'pulling away or looking for a way out', freeze: 'going still and quiet', fawn: 'placating and pleasing' };
// The line for one bonded side. who: the bonded one, other: the one they're bonded to. player: who is the player's
// character, so their line follows Consequences for me.
export function cycleLine(c, who, other, { player = false, consequences = 'off', response = 'freeze' } = {}) {
    if (!c?.on) return '';
    const depth = c.strength >= 70 ? 'deep' : c.strength >= 45 ? 'taking hold' : 'forming';
    const gap = c.dissonance >= 25 ? ` ${pt(who)}'s need for ${pt(other)} runs ahead of what ${pt(who)} thinks of ${pt(other)}, and that gap is the confusion and self-disgust to write.` : '';
    const base = `A trauma bond, ${pt(who)} to ${pt(other)} (${depth}), at ${STAGES[c.stage]}: ${STAGE_NOTE[c.stage]}.${gap}`;
    if (!player) return `${base} Under pressure ${pt(who)} falls back on ${RESPONSE_NOTE[response]}.`;
    if (consequences === 'off') return '';
    const body = `The story may write ${pt(who)}'s involuntary reactions to ${pt(other)}: a flinch, a freeze, ${RESPONSE_NOTE[response]}, the pull to look at ${pt(other)}`;
    const urge = consequences === 'impulses' ? `, and small compulsions: the urge to go back, defending ${pt(other)}, panic when ${pt(other)} leaves` : '';
    return `${base} ${body}${urge}. ${pt(who)}'s words and choices stay the player's.`;
}
// Consequences for me, beyond the bond: after-effects of danger and injury land on the player's character's body.
export const consequenceLine = (u, level) => level === 'off' ? '' : `After-effects land on ${pt(u)} too: pain, shock, exhaustion and fear show in ${pt(u)}'s body as hard as they really would${level === 'impulses' ? ', along with small involuntary urges' : ''}, while ${pt(u)}'s words and choices stay the player's.`;
