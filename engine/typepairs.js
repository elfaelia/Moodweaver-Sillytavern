// 2.3.0: how two personality types tend to get on (Myers-Briggs letters and Enneagram pairings), as one short line
// in the between-them block on some replies. Writing lenses drawn from the usual pop-psychology compatibility talk,
// not predictions: the story decides. Roles {A} and {B} are filled with names; romance or friendship sets the frame.
import { activePersonalities, enneagramName } from './personality.js';

// Myers-Briggs: one letter pair per line. Different letters say where they rub and what each gives the other.
const DIFF = {
    EI: '{E} gets energy from people and pulls {I} out; {I} needs time alone to recharge and can be worn thin by {E}\u2019s pace',
    SN: '{S} lives in facts and the practical now, {N} in ideas and what might be; they talk past each other, or cover each other\u2019s blind spots',
    TF: '{T} decides by logic, {F} by what it means to people; in a fight {T}\u2019s bluntness wounds and {F}\u2019s hurt looks unreasonable to {T}',
    JP: '{J} plans and wants things settled, {P} keeps options open; they clash over plans, time and mess, or {J} anchors and {P} loosens',
};
const SAME = {
    E: 'both outgoing, so it\u2019s lively and they compete for the room', I: 'both need time alone, so silence is easy but nobody makes the first move',
    S: 'both practical and grounded, sharing the same everyday sense', N: 'both lost in ideas, so talk runs deep and practical things slip',
    T: 'both logical, so they argue cleanly and leave feelings unspoken', F: 'both feeling-led, warm and sensitive, and quick to take things to heart',
    J: 'both like plans and order, so life runs smoothly until they disagree on whose plan', P: 'both spontaneous, so it\u2019s fun and loose and nothing gets settled',
};
// The pairs pop typology calls a natural pull: the same mental strengths in opposite order.
const PULL = new Set(['INFP-ENFJ', 'INFP-ENTJ', 'INFJ-ENFP', 'INFJ-ENTP', 'INTJ-ENFP', 'INTJ-ENTP', 'INTP-ENTJ', 'INTP-ESTJ',
    'ISFP-ESFJ', 'ISFP-ESTJ', 'ISFP-ENFJ', 'ISTP-ESFJ', 'ISTP-ESTJ', 'ISTJ-ESFP', 'ISTJ-ESTP', 'ISFJ-ESFP', 'ISFJ-ESTP']);
const pullOf = (a, b) => PULL.has(`${a}-${b}`) || PULL.has(`${b}-${a}`);

function mbtiLine(a, b, names, seed) {
    const dims = ['EI', 'SN', 'TF', 'JP'].map((d, i) => ({ d, x: a[i], y: b[i] }));
    const diff = dims.filter(k => k.x !== k.y), same = dims.filter(k => k.x === k.y);
    const who = (k, letter) => (k.x === letter ? names.a : names.b);
    const pool = [...diff.map(k => DIFF[k.d].replace(/\{([A-Z])\}/g, (_, L) => who(k, L))), ...same.map(k => `${names.a} and ${names.b} are ${SAME[k.x]}`)];
    const pick = pool[seed % pool.length];
    return `${pick}${a === b ? ' (the same type: easy understanding, shared blind spots)' : pullOf(a, b) ? ' (a classic pull: each is strong where the other is weak)' : ''}`;
}

// Enneagram: all 45 pairings, lower type first as {A}.
const ENNEA = {
    '1-1': 'both hold the line on standards; they respect each other\u2019s discipline, but criticism doubles and neither lets things go',
    '1-2': '{A} sets the standards and {B} tends to people; dutiful and caring together, until {A}\u2019s criticism meets {B}\u2019s need to be appreciated',
    '1-3': 'both hard-working; {A} cares about doing it right, {B} about doing it well and being seen to, so shortcuts turn into fights',
    '1-4': '{A} wants things correct, {B} wants them true to feeling; {A} finds {B} self-indulgent, {B} finds {A} cold, and each sharpens the other',
    '1-5': 'two private, principled minds; {A} acts on conviction, {B} on knowledge, and both hold back warmth until trust is earned',
    '1-6': 'dutiful and loyal together; {A} brings certainty, {B} caution, and under pressure both turn rigid and accusing',
    '1-7': 'opposites who attract: {A} brings discipline, {B} brings fun; {A} envies {B}\u2019s freedom and resents the carelessness, {B} finds {A} judgemental',
    '1-8': 'two strong wills with a sense of justice; {A} argues from principle, {B} from power, so clashes are loud but each respects the other\u2019s spine',
    '1-9': '{A} pushes to improve things, {B} wants peace; nagged, {B} quietly digs in, and the more passive {B} goes, the harder {A} criticises',
    '2-2': 'warmth both ways, each competing to give; resentment builds when neither says what they need',
    '2-3': 'a charming, image-aware pair; {A} gives attention, {B} wins admiration, and both can lose themselves in being liked',
    '2-4': 'emotional and intense; {A} rescues, {B} wants to be truly seen, and {A}\u2019s fixing can feel to {B} like not being understood',
    '2-5': '{A} moves in close, {B} needs distance; {A} feels shut out, {B} feels crowded, yet {A} draws {B} out and {B} steadies {A}',
    '2-6': 'loyal and supportive; {A} soothes {B}\u2019s doubts, {B} gives {A} the commitment {A} craves, and both fear being let go',
    '2-7': 'lively and affectionate; {A} wants closeness, {B} wants freedom, and {A} takes {B}\u2019s restlessness personally',
    '2-8': '{B} protects and {A} nurtures; a passionate, classic match that fights hard when {A} feels used or {B} feels managed',
    '2-9': 'gentle and easy, both accommodating, but each puts the other first for so long that nobody steers',
    '3-3': 'two polished achievers; admiration turns easily into competition and keeping up appearances',
    '3-4': 'both care how they come across; {A} wants success, {B} authenticity, and {B} sees through {A}\u2019s image while envying it',
    '3-5': '{A} acts fast and wants results, {B} watches and wants to understand first; {A} finds {B} slow, {B} finds {A} shallow',
    '3-6': '{A} drives forward, {B} checks for danger; {B}\u2019s doubts slow {A} down and {A}\u2019s confidence calms {B}',
    '3-7': 'high-energy, ambitious and fun; both dodge painful feelings, so problems pile up behind the shine',
    '3-8': 'a power pair: both strong, ambitious and direct, quick to respect each other and quick to fight over control and status',
    '3-9': '{A} pushes and {B} goes along; {B} backs {A}\u2019s goals, {A} gives {B} direction, but {B} can vanish into {A}\u2019s life',
    '4-4': 'deep, dramatic and understanding; their moods mirror and spiral, and they compete over who feels it more',
    '4-5': 'introspective outsiders; {A} feels, {B} thinks, both value depth and privacy, and both can withdraw at once',
    '4-6': 'emotionally honest and loyal; {A} wants depth, {B} wants security, and their worries feed each other',
    '4-7': 'creative and intense; {A} dwells in feeling, {B} escapes it, so {B} lifts {A} but seems shallow when it hurts',
    '4-8': 'passionate and intense; both feel hard and hate fakeness, so the blowups are big and so is making up',
    '4-9': 'gentle and idealistic; {A} brings feeling, {B} brings calm, and {B}\u2019s evenness can read to {A} as not caring',
    '5-5': 'mutual privacy and long silences; respectful and cerebral, but nobody reaches out first',
    '5-6': 'two thinkers: {A} analyses, {B} questions; trust grows slowly and both prepare for the worst',
    '5-7': '{A} goes deep, {B} goes wide; {B} finds {A} withdrawn, {A} finds {B} scattered, yet they spark each other\u2019s ideas',
    '5-8': '{B}\u2019s force meets {A}\u2019s distance; {B} respects {A}\u2019s mind, {A} respects {B}\u2019s strength, and both guard against being controlled',
    '5-9': 'quiet and low-pressure; easy company that can drift into living side by side without really touching',
    '6-6': 'loyal and suspicious together; they bond over shared threats and can talk each other into fear',
    '6-7': '{A} worries and {B} jollies {A} out of it; {B} lifts {A}\u2019s mood, {A} grounds {B}, and {A} distrusts {B}\u2019s promises',
    '6-8': '{A} tests and {B} protects; {A} feels safe in {B}\u2019s strength but doubts {B}\u2019s motives, and {B} hates being doubted',
    '6-9': 'steady and loyal; {B} calms {A}\u2019s anxiety, {A} gets {B} moving, and both put off facing problems',
    '7-7': 'nonstop fun and plans; neither wants to deal with the boring or the painful',
    '7-8': 'bold, loud and adventurous; big appetites, big fights, and both want to lead',
    '7-9': 'easygoing and cheerful; {A} brings excitement, {B} ease, and conflict gets sidestepped until it bursts',
    '8-8': 'two forces: respect through strength, and a power struggle over every decision',
    '8-9': '{B} softens {A} and {A} protects {B}; {B} can be steamrolled, and goes stubbornly silent when pushed',
    '9-9': 'peaceful and comfortable; both avoid conflict, so problems go unsaid and nothing changes',
};
function enneaLine(a, b, names) {
    const [lo, hi] = Number(a) <= Number(b) ? [[a, names.a], [b, names.b]] : [[b, names.b], [a, names.a]];
    const t = ENNEA[`${lo[0]}-${hi[0]}`];
    return t ? t.replace(/\{A\}/g, lo[1]).replace(/\{B\}/g, hi[1]) : '';
}

const SCENE = /\b(argu\w*|fight\w*|row|plan\w*|late|mess\w*|alone|space|quiet|party|talk\w*|feel\w*|decid\w*|worr\w*|trust\w*|control\w*)\b/i;
// One line, on about one reply in three (or when the last messages touch what the pairing is about), alternating
// between the two systems when both are set. romance: their romance meter, to frame it as lovers or as friends.
export function typePairLine(mine, theirs, names, { seed = 0, text = '', romance = 0, every = 3 } = {}) {
    const a = activePersonalities(mine), b = activePersonalities(theirs), lines = [];
    const pa = a.find(p => p.system === 'personality'), pb = b.find(p => p.system === 'personality');
    const ea = a.find(p => p.system === 'enneagram'), eb = b.find(p => p.system === 'enneagram');
    const nm = { a: names.n, b: names.u };
    if (pa && pb) lines.push({ tag: `${pa.type} and ${pb.type}`, text: mbtiLine(pa.type, pb.type, nm, Math.floor(seed / every / (ea && eb ? 2 : 1))) });
    if (ea && eb) lines.push({ tag: `${enneagramName(ea)} and ${enneagramName(eb)}`, text: enneaLine(ea.type, eb.type, nm) });
    const usable = lines.filter(l => l.text);
    if (!usable.length || (seed % every !== 0 && !SCENE.test(text))) return '';
    const l = usable[Math.floor(seed / every) % usable.length];
    return `How their types get on${romance >= 41 ? ' as lovers' : romance <= 0 ? ' as friends' : ''} (${l.tag}, a lens, not a rule): ${l.text}.`;
}
// Every pairing that applies right now, for the panel (2.4.0): [{ tag, text }], one per system set on both sides.
export function typePairsAll(mine, theirs, names) {
    const a = activePersonalities(mine), b = activePersonalities(theirs), nm = { a: names.n, b: names.u };
    const pa = a.find(p => p.system === 'personality'), pb = b.find(p => p.system === 'personality');
    const ea = a.find(p => p.system === 'enneagram'), eb = b.find(p => p.system === 'enneagram');
    return [pa && pb && { tag: `${pa.type} and ${pb.type}`, text: mbtiLine(pa.type, pb.type, nm, 0) },
        ea && eb && { tag: `${enneagramName(ea)} and ${enneagramName(eb)}`, text: enneaLine(ea.type, eb.type, nm) }].filter(x => x && x.text);
}
