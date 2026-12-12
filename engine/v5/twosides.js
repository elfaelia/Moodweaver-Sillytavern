// Moodweaver 5.1.52: two sides of one person toward another, when both are strongly in them: craving the other
// person and holding power over them. Pure.
//
// Her ask (Dec 12): Easterman should crave Lamb, give her things, let her have her way and hate being ignored by her,
// while quietly guiding her toward who he wants her to be; the harder, controlling man comes out only when she truly
// defies him. Contradictions coexist, never averaged (her Dec 7 brief). Code gives the circumstance (which side the
// moment presses on, and why); how he acts on it is Claude's.
//
// Nothing is stored: the side in front is read from her last few messages and his fresh feelings at her, so a swipe,
// edit or delete changes it back.

const low = s => String(s ?? '').toLowerCase();
const short = (s, n = 70) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}\u2026` : t; };

// Feelings that make up each side, with how much each one counts.
export const CRAVE = { devoted: 1, obsessed: 1, limerent: 1, hooked: 1, love_addiction: 1, devotion_cult: 1, worshipful: 1, lovesick: 1, yearning: 1,
    clingy: 1, codependent: 1, fawning: 0.9, cant_let_go: 0.9, holding_on_too_tight: 0.8, afraid_to_be_replaced: 0.8, reassurance_loop: 0.8, indulgent: 0.8,
    cherishing: 0.8, missing_them: 0.7, separation_anxiety: 0.8, resentful_need: 1, idealised_stranger: 0.8, devotion_quiet: 1, wanting_to_belong_to: 1,
    push_pull: 0.8, sweet_on_them: 0.6, romantic: 0.6, touch_starved: 0.6, affectionate: 0.5, deeply_moved: 0.5, lonely: 0.5 };
export const HOLD = { possessive: 1, controlling: 1, paternalistic_control: 1, keeping_tabs: 0.9, staking_a_claim: 1, isolating: 1, coercive: 1,
    jealous: 0.7, possessive_tenderness: 0.6, punitive: 0.8, withheld_recognition: 0.8, playing_god: 0.9, dangling_it: 0.9, intimidating: 0.7,
    condescending: 0.5, possessive_cruelty: 0.8, manipulative: 0.6, dominant_hunger: 0.8 };
// Traits (card, not feelings) that count toward the power side.
const HOLD_TRAITS = { control_freak: 0.8, domineering: 0.9, authoritarian: 0.9, possessive_trait: 0.8 };
export const ON_AT = 45;

// True defiance, in what she writes: refusing, disobeying, leaving or slipping away, lying to him, another man.
// Ordinary words ("no", "won't" alone) don't count; she has to actually set herself against him.
const DEFY = /\b(disobey\w*|defi(?:es|ed|ant|ance)|defy(?:ing)?|refus(?:e|es|ed|ing)|i won'?t|i will not|you can'?t (?:make|keep|stop|tell) me|let me go|i'?m leaving|i want to leave|sneak\w* (?:out|off|away)|snuck (?:out|off|away)|slip(?:s|ped|ping)? (?:out|off|away)|escap\w*|run(?:s|ning)? away|ran away|broke (?:the|his|your|a) rules?|break(?:s|ing)? (?:the|his|your|a) rules?|talk(?:s|ed|ing)? back|lie[sd]? to (?:him|you)|lying to (?:him|you)|another man|other men|someone else|behind (?:his|your) back|without (?:his|your) (?:permission|leave)|goes? against (?:him|you|his|your))\b/i;
// The cause of a fresh feeling of his, when it names her defying him.
const DEFY_CAUSE = /\b(left|leave|leaving|tried to go|gone|escap\w*|disobey\w*|defi\w*|defy\w*|lied|lie|lying|broke|refus\w*|someone else|another man|ran|out of (?:her|his|the) room|without (?:permission|leave|asking)|snuck|sneak\w*|talked back)\b/i;
const ANGRY = new Set(['angry', 'furious', 'enraged', 'irritated', 'resentful', 'betrayed', 'jealous', 'abandonment_rage', 'possessive_cruelty', 'punitive', 'cold_fury']);
// Her holding back from him: ignoring him, not answering, turning away, shutting him out.
const WITHHOLD = /\b(ignor(?:e|es|ed|ing)|(?:doesn'?t|does not|didn'?t|won'?t|will not) (?:answer|look at|reply|respond|talk to|speak to|touch)|turns? (?:away|her back|his back|their back)|silent treatment|cold shoulder|says nothing|said nothing|pulls? away|shrugs? (?:him |her )?off|leave me alone|not talking to (?:him|you)|too (?:tired|busy) for (?:him|you)|barely looks|keeps? (?:her|his|their) distance)\b/i;
const HURT = new Set(['lonely', 'hurt', 'rejected', 'stung', 'missing_them', 'abandoned', 'neglected', 'insecure']);

// Her coming round: warmth, giving in or making up, which ends the hard side the defiance brought out.
const WARM = /\b(sorry|apologi\w*|forgive|sits? back down|sat back down|does as (?:he|she|they) (?:says|said|asks?)|obey\w*|nods?|smil(?:e|es|ed|ing)|kiss(?:es|ed|ing)?|hug(?:s|ged|ging)?|rests? (?:her|his|their) head|leans? (?:in|into|against)|curls? (?:up )?(?:against|into)|holds? (?:his|her|their) hand|hums?|thank\w*)\b/i;
// The sentence her words came from, short, so the reason reads as what she did.
function sentenceOf(text, m) {
    const t = String(text ?? ''), at = m?.index ?? t.indexOf(m?.[0] ?? '');
    if (at < 0) return short(m?.[0] ?? '', 70);
    const from = Math.max(t.lastIndexOf('.', at - 1), t.lastIndexOf('!', at - 1), t.lastIndexOf('?', at - 1), t.lastIndexOf('\n', at - 1)) + 1;
    const ends = ['.', '!', '?', '\n'].map(c => t.indexOf(c, at)).filter(x => x >= 0), to = ends.length ? Math.min(...ends) + 1 : t.length;
    return short(t.slice(from, to).replace(/^[\s"\u201c]+|[\s"\u201d]+$/g, ''), 70);
}
const aimedAt = (f, who, same) => !f.about || same(f.about, who);
function pole(feel, table, who, same) {
    const vals = Object.values(feel ?? {}).filter(f => table[f.id] && aimedAt(f, who, same)).map(f => (f.v ?? 0) * table[f.id] * (f.about ? 1 : 0.9)).sort((a, b) => b - a);
    return vals.length ? Math.min(100, vals[0] + 0.25 * (vals[1] ?? 0)) : 0;
}
// The two sides' strength: CRAVE and HOLD feelings at her (or unaimed), card traits, and power he holds over her.
export function sidesOf({ feel = {}, traits = {}, power = [], n = '', u = '', same = (a, b) => low(a) === low(b) } = {}) {
    const crave = pole(feel, CRAVE, u, same);
    let hold = pole(feel, HOLD, u, same);
    for (const [id, w] of Object.entries(HOLD_TRAITS)) hold = Math.max(hold, (traits[id] ?? 0) * w);
    const held = new Set((power ?? []).filter(x => x && same(x.who, n) && same(x.over, u) && x.act !== 'lost').map(x => x.kind));
    hold = Math.min(100, hold + Math.min(30, 15 * held.size));
    return { crave: Math.round(crave), hold: Math.round(hold), on: crave >= ON_AT && hold >= ON_AT };
}
// Which side the moment presses on. hers: her last messages, oldest first (story text only). feel: his feelings.
// now: the newest message's position. Defiance holds the hard side for her next few messages (DEFY_HOLD), then it eases.
export const DEFY_HOLD = 4;
// 5.1.52 (her ask): playful brattiness is never true defiance. Pushing back with a grin, a pout or a tongue out is
// acting up for a reaction; a refusal that comes with these reads as bratty, not as defiance.
const BRAT = /\b(grin(?:s|ned|ning)?|giggl\w*|smirk\w*|teas(?:e|es|ed|ing)|tongue out|sticks? (?:her|his|their) tongue|pout\w*|cheek(?:y|ily|iness)|sass\w*|bratt?\w*|wink\w*|playful\w*|mock(?:ing)? (?:pout|glare|salute|frown)|dares? (?:him|you)|just to see|innocently|bats? (?:her|his|their) (?:eyes|lashes)|sing-?song)\b/i;
export function sideNow({ hers = [], feel = {}, u = '', now = 0, herBratty = 0, same = (a, b) => low(a) === low(b) } = {}) {
    // Defiance in her newest message, or in the one before unless she has come round since (warm or giving in).
    const recent = hers.slice(-2), lastI = recent.length - 1, lastT = String(recent[lastI] ?? '');
    for (let i = lastI; i >= 0; i--) {
        const t = String(recent[i] ?? ''), m = t.match(DEFY);
        if (!m) continue;
        if (BRAT.test(t) || (i === lastI && herBratty >= 41)) { if (i === lastI) return { side: 'brat', why: sentenceOf(t, t.match(BRAT) ?? m) }; continue; }
        if (i < lastI && (WARM.test(lastT) || BRAT.test(lastT))) break;
        return { side: 'power', why: sentenceOf(t, m), fresh: i === lastI };
    }
    const bm = lastT.match(BRAT);
    if (bm || herBratty >= 41) return { side: 'brat', why: bm ? sentenceOf(lastT, bm) : 'in a bratty mood' };
    const fresh = Object.values(feel ?? {}).filter(f => f.src === 'story' && f.about && same(f.about, u) && Number.isFinite(f.at) && now - f.at <= 2 && (f.v ?? 0) >= 20);
    const mad = WARM.test(lastT) ? '' : fresh.filter(f => ANGRY.has(f.id)).map(f => (f.causes ?? [])[0]?.text ?? '').find(t => DEFY_CAUSE.test(t));
    if (mad) return { side: 'power', why: short(mad, 60), fresh: false };
    const w = lastT.match(WITHHOLD);
    if (w) return { side: 'withheld', why: sentenceOf(lastT, w) };
    const sore = fresh.filter(f => HURT.has(f.id)).map(f => (f.causes ?? [])[0]?.text ?? '').find(Boolean);
    if (sore) return { side: 'withheld', why: short(sore, 60) };
    return { side: 'want', why: '' };
}
const PRON = { she: ['her', 'her'], he: ['him', 'his'], they: ['them', 'their'] };
// The line. The default (want) is a standing nature, sent now and then or when the moment touches it, so it never
// turns into the same gesture every reply; the withheld and power sides go while they hold.
export function twoSidesLine(s, now, { n = '', u = '', herPro = 'she', hisPro = 'he', brat = 'encourage' } = {}) {
    if (!s?.on || !now) return '';
    const [obj, pos] = PRON[herPro] ?? PRON.they, [hobj] = PRON[hisPro] ?? PRON.they;
    const want = s.crave >= 60 ? `craves ${u}, would beg for scraps of ${obj}` : `wants ${u} more than ${n} lets on`;
    const bratBit = brat === 'encourage' ? ` Brattiness from ${u} isn't defiance to ${hobj}: ${n} quietly enjoys it and eggs it on.` : brat === 'tame' ? ` Brattiness from ${u} isn't defiance to ${hobj}: ${n} enjoys putting it back in its place.` : '';
    const base = `${n} with ${u} is two things at once, both real: ${n} ${want}, indulges ${obj}, gives ${obj} things and lets ${obj} have ${pos} way, and all the while quietly guides ${obj} toward who ${n} wants ${obj} to be. The craving and the tenderness are sincere, not tactics. The harder, controlling side of ${n} comes out only when ${u} truly defies ${hobj}.${bratBit}`;
    if (now.side === 'power') return `${base} Right now ${u} has defied ${hobj} (${now.why}): that harder side is out, with the power ${n} holds over ${obj}. The craving is still under it, and the hard side eases back once this is past.`;
    if (now.side === 'brat') return brat === 'off' ? base : `${base} Right now ${u} is being bratty (${now.why}), not defying ${hobj}.`;
    if (now.side === 'withheld') return `${base} Right now ${u} is holding back from ${hobj} (${now.why}), and being ignored by ${obj} is the thing ${n} can least stand.`;
    return base;
}
