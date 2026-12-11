// 3.13.9 (her ask: stress "literally zero", make it more interesting and variable, from game systems). The new
// pressures on the character, worked out once when a reply arrives and kept with it (swipe-safe), on top of the
// standing strain in engine/stress.js:
//  - Fears (The Sims 2's wants and fears): who he is decides what in the player's words gets to him.
//    A jealous man feels another man named; a controlling one feels a no; an anxious one feels her pulling away; a
//    closeted or repressed one feels the risk of being seen; a proud one feels being laughed at.
//  - Touchstone (Vampire: the Masquerade): the player's character hurt, scared or crying weighs on someone who cares,
//    more on the protective, not at all on someone who enjoys it.
// Pure functions.
import { BY_ID } from '../data/catalogue.js';
import { firstName } from './util.js';

const P = s => new RegExp(s, 'i');
// [label for the Stress card, traits or moods that make it a pressure point, what in her message presses it].
export const PRESSURE_POINTS = [
    ['another man in the picture', ['jealous', 'possessive', 'jealous_nature', 'crazy_jealous', 'jealous_nature', 'retroactive_jealousy', 'insecure', 'ride_or_die_energy'],
        P("\\b(?:my ex|ex[- ]boyfriend|ex[- ]husband|boyfriend|another (?:guy|man)|some (?:guy|man)|other (?:guys|men)|this guy|a guy (?:at|from|who)|date(?:d|s)? (?:with )?(?:him|someone)|went out with|asked me out|hit on me|flirt(?:ed|ing) with (?:him|someone|me)|he'?s (?:cute|hot|handsome)|texting (?:him|someone)|my (?:coworker|boss|neighbor|neighbour|friend) (?:he|said|asked))\\b")],
    ['being told no', ['controlling', 'dominant', 'perfectionist', 'ocd', 'obsessive_personality', 'status_obsessed'],
        P("\\b(?:no(?:pe)?[,.!]|i won'?t|i'?m not (?:going to|gonna|doing)|you can'?t (?:make|tell) me|don'?t tell me what|stop telling me|i'?ll do what i (?:want|like)|i don'?t (?:need|have to)|leave me alone|back off|not your (?:call|business|decision)|i'?m going (?:out|anyway)|ignor(?:es|ed|ing) (?:him|his)|rolls? her eyes)\\b")],
    ['her pulling away', ['anxious_attachment', 'anxious_attachment', 'abandonment_dread', 'separation_anxiety', 'codependent', 'borderline', 'insecure'],
        P("\\b(?:i (?:have|need|got) to go|i'?m (?:leaving|going home|heading (?:out|home))|need (?:some )?space|break up|we'?re done|it'?s over|goodbye|i can'?t do this|not (?:tonight|now)|maybe later|i'?m busy|steps? back|pulls? away|turns? away|doesn'?t (?:answer|reply|look at him)|leaves (?:him|the room))\\b")],
    ['closeness pressed on him', ['avoidant_attachment', 'lone_wolf', 'commitment_phobic'],
        P("\\b(?:i love you|what are we|where is this going|move in|marry|meet my (?:parents|family|mom|dad)|talk about (?:us|this|feelings)|how do you feel about me|do you love me|let me in|open up)\\b")],
    ['the risk of being seen', ['repressed', 'closeted', 'keeps_up_appearances', 'secretive', 'paranoid_personality', 'having_an_affair'],
        P("\\b(?:someone (?:could|might|will) see|in public|people are (?:looking|watching|staring)|everyone (?:knows|will know|saw)|tell (?:everyone|someone|people|my)|what are you hiding|who was that|whose (?:phone|number|car)|your phone|the police|cops|neighbou?rs (?:saw|heard|know)|photos? of (?:us|you)|rumou?rs?)\\b")],
    ['his pride poked', ['proud', 'prideful', 'vain', 'narcissistic', 'covert_narcissist', 'grandiose_narcissist', 'covert_narcissist', 'high_functioning_narcissist', 'wounded_pride'],
        P("\\b(?:laughs? at (?:him|you)|you'?re (?:wrong|pathetic|ridiculous|embarrassing|old|a joke|a loser)|that'?s (?:embarrassing|pathetic|not how)|actually,? (?:it'?s|you)|mocks?|mocking|teases? him about|corrects? him|is that (?:all|it)\\?|try harder|not impressed)\\b")],
    ['crowds and company', ['social_anxiety', 'introverted', 'lone_wolf'],
        P("\\b(?:party|crowd(?:ed)?|my friends are|meet my friends|everyone'?s (?:here|coming)|family dinner|strangers|a lot of people|full room|packed)\\b")],
];
const strengthOf = (st, ids) => Math.max(0, ...ids.map(id => (BY_ID[id] ? st?.moods?.[id] ?? 0 : 0)));
// Feelings of hers that hurt to watch, and words for her being hurt.
const HER_HURT = /\b(?:hurt|bleed(?:s|ing)?|bled|bruis\w*|crying|cries|cried|sobb?\w*|tears? (?:run|roll|stream)|scream\w*|shak(?:es|ing) (?:with|from)|panic\w*|terrified|scared|flinch\w*|winc\w*|in pain|faint\w*|collaps\w*|sick|throws? up)\b/i;
const HER_FEEL = new Set(['scared', 'sad']);
// 5.1.30: her being hurt, not "I'm not scared of you", "Did I hurt you?" (said aloud), "You're hurt" (him), "the baby
// next door is crying", "sick with excitement" or "laughing until I'm crying".
const NOT_HER = /\b(?:not|never|no|isn'?t|wasn'?t|don'?t|doesn'?t|didn'?t|won'?t|nothing)\s+(?:\w+\s+){0,2}$/i;
function herHurt(text, her = '') {
    const mine = firstName(her);
    const t = String(text ?? '').replace(/"[^"\n]*"|\u201c[^\u201d\n]*\u201d/g, ' ').replace(/\b(?:sick with (?:excitement|nerves|anticipation)|laugh\w*\s+(?:[\w'\u2019]+\s+){0,3}(?:crying|tears)|crying with laughter|tears of (?:joy|laughter))\b/gi, ' ');
    for (const sentence of t.split(/(?<=[.!?\n])\s+/)) {
        const m = HER_HURT.exec(sentence); if (!m) continue;
        if (NOT_HER.test(sentence.slice(Math.max(0, m.index - 30), m.index))) continue;
        const before = sentence.slice(0, m.index);
        // Someone else is the subject of it (he, a name, the baby), and she isn't.
        if ((/\b(?:he|him|his|they|their|you|you'?re|your|the (?:baby|child|dog|cat|boy|girl|man|woman)|someone|somebody)\b/i.test(before) || [...before.matchAll(/\b(?!She\b|I\b)([A-Z][a-z]+)\s+(?:is|was|looks|seems)\b/g)].some(x => x[1] !== mine)) && !/\b(?:i|me|my|she|her)\b/i.test(before)) continue;
        return true;
    }
    return false;
}
const CARE = ['protective', 'protector_role', 'protective_fury', 'dirty_handed_protector', 'protective_rage', 'soft_hearted', 'empathetic', 'codependent', 'anxious_attachment'];
const ENJOYS = ['sadistic_personality', 'soft_spoken_sadist', 'psychopathic', 'sociopathic', 'malignant_narcissism'];
// st: the character. said: the player's message this reply answers. seems: feelings the hidden line read on her.
// Returns { v (0 to 8), why: labels }.
export function pressureFrom(st, said = '', seems = [], her = '') {
    const t = String(said ?? ''), why = [];
    let v = 0;
    const hits = PRESSURE_POINTS.map(([label, ids, re]) => [label, strengthOf(st, ids), re]).filter(([, s, re]) => s >= 21 && re.test(t)).sort((a, b) => b[1] - a[1]).slice(0, 2);
    for (const [label, s] of hits) { v += 2 + 4 * Math.min(1, s / 80); why.push(label); }
    if (strengthOf(st, ENJOYS) < 41) {
        const felt = (seems ?? []).map(x => BY_ID[x]).filter(m => m && HER_FEEL.has(m.category)).length;
        if (felt || herHurt(t, her)) { const care = strengthOf(st, CARE); v += (1.5 + Math.min(2, felt)) * (care >= 41 ? 1.6 : 1); why.push('seeing her hurting'); }
    }
    return { v: Math.round(Math.min(8, v) * 10) / 10, why };
}

// The quiet-stretch move (Apocalypse World's GM moves): after a long quiet stretch, pressure from outside arrives now and then.
// Each is something from his own life, picked by who he is. [label, traits/moods that make it likelier, what it is].
const OUTSIDE = [
    ['work', ['at_work', 'workaholic', 'doctor', 'surgeon', 'nurse', 'lawyer', 'teacher', 'professor', 'police_officer', 'journalist', 'photographer', 'artist', 'musician', 'drug_dealer'], 'something at work goes wrong or lands on him: a call, a deadline, a mistake that\u2019s his to fix'],
    ['money', ['in_debt', 'bankrupt', 'broke', 'gambling_compulsion', 'owes_dangerous_people'], 'money: a bill, a debt or a cost he wasn\u2019t ready for'],
    ['family', ['family_man', 'daddy_issues', 'mommy_issues', 'black_sheep', 'estranged_family'], 'family: a call or message from someone in his family that sits badly'],
    ['past', ['traumatised', 'haunted', 'guilty_past', 'dark_past', 'ex_con', 'veteran'], 'someone or something from his past turns up, in a message, a face, a place or a memory he can\u2019t shake'],
    ['body', ['insomniac', 'chronically_ill', 'hypochondriac', 'alcoholic', 'smoker'], 'his body lets him down: no sleep, a headache, a hangover or an old ache at the worst time'],
    ['law', ['wanted', 'on_the_run', 'suspected', 'suspected', 'drug_dealer', 'serial_killer'], 'the outside world gets a little closer: a car parked too long, a question asked about him, a name in the news'],
    ['small', [], 'something small breaks or goes wrong at the worst moment: a phone, a car, a lock, plans falling through'],
    ['news', [], 'a message or bit of news he doesn\u2019t want, about someone he knows'],
];
const roll = seed => { let h = Math.imul((seed | 0) + 0x7f4a, 2654435761) >>> 0; h ^= h >>> 15; return (Math.imul(h, 2246822519) >>> 0) / 4294967296; };
// quiet: replies in a row with stress low. seed: the reply number. Returns the pressure text, or ''.
// From six quiet replies, on every other reply, the chance climbs to about a third: one every six or so in a long calm.
export function outsidePressure(st, quiet, seed) {
    if (quiet < 6 || seed % 2 || roll(seed) >= Math.min(0.35, 0.07 * (quiet - 5))) return '';
    const weights = OUTSIDE.map(([, ids]) => 1 + 3 * Math.min(1, Math.max(0, ...ids.map(id => st?.moods?.[id] ?? 0)) / 60));
    let r = roll(seed + 17) * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < OUTSIDE.length; i++) { r -= weights[i]; if (r <= 0) return OUTSIDE[i][2]; }
    return OUTSIDE.at(-1)[2];
}

// Compulsions (Vampire: the Masquerade): badly strained, their strongest matching trait takes over until it's
// satisfied. [traits, what it drives them to].
const COMPULSIONS = [
    [['jealous', 'possessive', 'jealous_nature', 'crazy_jealous'], (u) => `needs to know where ${u} has been and who with`],
    [['controlling', 'perfectionist', 'ocd', 'obsessive_personality'], () => 'has to put something back in order: a room, a plan or a person'],
    [['anxious_attachment', 'codependent', 'anxious_attachment', 'separation_anxiety'], (u) => `needs ${u} close, and some sign that ${u} is staying`],
    [['avoidant_attachment', 'lone_wolf', 'withdrawn'], () => 'needs distance: a closed door, a drive, time alone'],
    [['proud', 'prideful', 'vain', 'narcissistic', 'grandiose_narcissist', 'covert_narcissist'], () => 'needs to win something back: an argument, a look, the upper hand'],
    [['paranoid_personality', 'secretive'], () => 'needs to check: locks, phones, who saw what'],
    [['hot_headed', 'volatile', 'explosive_rage', 'violent'], () => 'needs to hit or break something'],
    [['devout', 'puritanical', 'repressed'], () => 'needs to confess, or to punish the wanting'],
    [['womaniser', 'sim_flirty', 'slutty'], () => 'needs someone\u2019s attention, right now'],
];
// st: the character; level: the stress level (2 badly strained, 3 breaking point). Returns the line, or ''.
export function compulsionLine(st, level, n, u) {
    if (level < 2) return '';
    const best = COMPULSIONS.map(([ids, what]) => [what, Math.max(0, ...ids.map(id => st?.moods?.[id] ?? 0))]).filter(([, v]) => v >= 41).sort((a, b) => b[1] - a[1])[0];
    return best ? `Compulsion: the strain has got hold of ${n}, and ${n} ${best[0](u)}. The pull stays until it's satisfied in the story, then lets go; how it shows, and whether ${n} gives in or fights it, is ${n}'s.` : '';
}
// The quiet-stretch line for the note.
export const outsideLine = (what, n) => what ? `From outside, this reply: ${what}. It belongs to ${n}'s own life: a worry, not a disaster. It stays in the background unless ${n} brings it up, and the hidden line's stress counts it.` : '';
