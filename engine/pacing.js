// 4.4.0: quiet versus stuck. A quiet scene is fine and stays quiet; a stuck one has circled the same beat for a while.
// Read from what the replies did and from what the player asked for, never from how short her messages are, from
// silence or from punctuation: a short message is not boredom.
//   asked: her newest message asks to move on (skip, time skip, next morning, cut to...)
//   repeat: the character's last four replies keep doing the same things (most of their content words shared)
//   same: the scene's make-up hasn't changed for five replies (same leading kind of tension, level flat)
// stuck = asked, or repeat and same together. Either signal alone is a quiet scene.
const ASK = /\b(?:move (?:it|things|this|the (?:scene|story)) (?:on|along|forward)|skip (?:ahead|forward|to|the)|time ?skip|fast[- ]?forward|let'?s move on|(?:cut|jump) (?:to|ahead)|next (?:morning|day|scene)|(?:a few|some|two|three) (?:hours|days|weeks) later|later that (?:day|night|evening))\b/i;
const STOP = new Set('about above after again against their there these those which while would could should still where when what with from into onto over under just only very much more most some such than that this then them they your yours have having been being were said says says asks asked like back down even ever away each other another before behind'.split(' '));
const plain = t => String(t ?? '').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').toLowerCase();
export const contentWords = (t, skip = new Set()) => new Set((plain(t).match(/[a-z']{5,}/g) ?? []).filter(w => !STOP.has(w) && !skip.has(w)));
const jaccard = (a, b) => { if (!a.size || !b.size) return 0; let n = 0; for (const w of a) if (b.has(w)) n++; return n / (a.size + b.size - n); };
export const REPEAT_AT = 0.3;
export function pacing({ own = [], said = '', tension = [], names = [] } = {}) {
    const asked = ASK.test(plain(said).replace(/\(ooc:?/g, ' '));
    const skip = new Set(names.flatMap(n => String(n ?? '').toLowerCase().split(/\s+/)));
    const last = own.slice(-4).map(t => contentWords(t, skip)), sims = last.slice(1).map((w, i) => jaccard(last[i], w));
    const repeat = sims.length >= 3 && sims.every(s => s >= REPEAT_AT);
    const t = tension.slice(-5), vals = t.map(r => r.value ?? 0);
    const same = t.length >= 5 && t.every(r => r.kind === t[0].kind) && Math.max(...vals) - Math.min(...vals) <= 12;
    const stuck = asked || (repeat && same);
    const why = asked ? 'the player asked to move on' : stuck ? `the last replies have kept to the same ${t[0]?.kind ?? ''} beat and the same actions`.replace('same  beat', 'same beat') : '';
    return { asked, repeat, same, stuck, why, sims: sims.map(s => Math.round(s * 100) / 100) };
}
// The scene line (the per-character "Keep scenes moving" switch). Quiet stays quiet, without anyone going passive.
export function paceLine(p = {}) {
    if (p.asked) return ' The player has asked to move on: take the scene where they asked, out of what is already here; it ends when something in the story ends it.';
    if (p.stuck) return ` The scene has circled for a while (${p.why}): it can move on now, out of what is already here, and it ends when something in the story ends it.`;
    return ' The scene goes at its own pace and stays open: a quiet scene can stay quiet, the people in it still want things and act on them, and it ends when something in the story ends it.';
}
