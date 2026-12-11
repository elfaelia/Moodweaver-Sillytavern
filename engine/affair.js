// Affairs (5.1.33). Her report: Easterman, married to a wife far away, told Lamb to keep it between them, but
// nothing behind it showed: no wife in his head, no risk, no care taken. The note never said it was an affair in a
// scene with only the two of them (the web's affair line needs a third person there, and a shared secret goes only
// when her message names it). This works out, from the card, the Family boxes, the cast and the secrets, who the
// married one is betraying, and gives one short line now and then: who, where, how he holds it, what he'd lose,
// and who could walk in. It sits underneath; nothing here asks for it to be shown.
// Data and pure functions; app/note.js calls affairLines().
import { keyName, pt, firstName } from './util.js';

const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const NAME = "([A-Z][a-z\\u00e0-\\u00ff'\\-]+(?: [A-Z][a-z\\u00e0-\\u00ff'\\-]+)?)";
const ROLE_RX = /^(wife|husband|spouse|missus|mrs\.?)$/i;
const roleWord = r => /husband/i.test(r) ? 'husband' : /wife|missus|mrs/i.test(r) ? 'wife' : 'spouse';
const NOT_NAME = new Set(['He', 'She', 'They', 'The', 'His', 'Her', 'Their', 'And', 'But', 'Who', 'Was', 'Is', 'When', 'While', 'Back', 'Now', 'Dr', 'Mr', 'Mrs', 'Miss']);
const sameAs = (a, b) => !!a && !!b && keyName(a) === keyName(b);

// Who n is married to, from the card text, Family boxes and cast. u is the other main person (never the spouse:
// married to each other is not an affair). Returns { name, role, where, away } or null.
export function spouseOf({ text = '', family = [], cast = [], u = '' } = {}) {
    for (const m of family) if (ROLE_RX.test(String(m?.role ?? '').trim()) && !sameAs(m.name, u))
        return withWhere({ name: m.name || '', role: roleWord(m.role) }, `${m.name || m.role} ${m.info ?? ''}\n${text}`);
    const t = String(text ?? '');
    const tries = [
        [new RegExp(`\\b(?:[Hh]is|[Hh]er|[Tt]heir) ([Ww]ife|[Hh]usband)(?:,| named| called)? ${NAME}`), m => ({ role: m[1], name: m[2] })],
        [new RegExp(`\\b${NAME},? (?:his|her|their) ([Ww]ife|[Hh]usband)\\b`), m => ({ role: m[2], name: m[1] })],
        [new RegExp(`\\bmarried to (?:his wife |her husband |a (?:woman|man) (?:named|called) )?${NAME}`), m => ({ role: '', name: m[1] })],
        [/\b(?:his|her|their) (wife|husband)\b/i, m => ({ role: m[1].toLowerCase(), name: '' })],
        [/\b(?:is|was|been|has been|still|happily|unhappily) married\b/i, () => ({ role: '', name: '' })],
    ];
    for (const [rx, take] of tries) {
        const m = t.match(rx); if (!m) continue;
        // 5.1.34: a marriage that has ended (his late wife, she passed away, divorced, ex-wife) is no spouse now.
        if (ENDED.test(sentenceAt(t, m.index))) continue;
        const x = take(m); x.name = (x.name ?? '').trim();
        if (x.name && (NOT_NAME.has(x.name.split(' ')[0]) || sameAs(x.name, u))) { if (rx.source.includes('married to') && sameAs(x.name, u)) return null; x.name = ''; }
        if (!x.name) { const c = cast.find(p => /\b(wife|husband|spouse)\b/i.test(`${p.role ?? ''} ${p.rel ?? ''} ${p.about ?? ''}`) && !sameAs(p.name, u)); if (c) x.name = c.name; }
        return withWhere({ name: x.name, role: x.role ? roleWord(x.role) : 'spouse' }, t);
    }
    return null;
}
// 5.1.35: the spouse's name when the card only says "his wife". Her report: the panel read "married to their wife"
// although the story calls her Irene. Looks in the story so far (and the rules and notes passed in) for
// "my wife, Irene", "wife Irene", "Irene, his wife", "Mrs. Easterman", then for a proper name that keeps turning up
// in the same sentence as wife/marriage/ring (twice or more, never a cast member or one of the two).
const SPOUSE_WORD = /\b(wife|husband|married|marriage|wedding|ring|missus|spouse)\b/i;
const COMMON = new Set([...NOT_NAME, 'I', 'It', 'We', 'You', 'My', 'Your', 'Our', 'This', 'That', 'Then', 'There', 'What', 'Why', 'How', 'Not', 'No', 'Yes', 'Never', 'Mind', 'If', 'So', 'Oh', 'Well', 'God', 'Christ', 'Lord', 'Sir', 'Ma', 'Doctor', 'Mister', 'Mrs.', 'Mr.', 'Dr.', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Christmas', 'Easter', 'America', 'American', 'English', 'Murkoff', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'Date', 'Time', 'Location', 'Weather', 'Autumn', 'Winter', 'Spring', 'Summer']);
export function spouseNameIn(text = '', { role = '', u = '', n = '', cast = [] } = {}) {
    // Trackers and status boxes in the reply (dates, places) are not the story.
    const t = String(text ?? '').replace(/<(div|details|span|table|p)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '); if (!t.trim()) return '';
    const R = role === 'husband' ? 'husband' : role === 'wife' ? 'wife' : '(?:wife|husband)';
    const skip = x => !x || NOT_NAME.has(x.split(' ')[0]) || COMMON.has(x.split(' ')[0]) || sameAs(x, u) || sameAs(x, n) || [u, n].some(y => y && keyName(y).split(' ').includes(keyName(x)));
    const tries = [
        new RegExp(`\\b(?:[Hh]is|[Hh]er|[Tt]heir|[Mm]y|[Yy]our) ${R}(?:,| named| called)? ${NAME}`),
        new RegExp(`\\b${R},? ${NAME}\\b`),
        new RegExp(`\\b${NAME},? (?:his|her|their|my|your) ${R}\\b`),
    ];
    for (const rx of tries) {
        for (const m of t.matchAll(new RegExp(rx.source, 'g'))) { const name = m[1]; if (!skip(name) && !ENDED.test(sentenceAt(t, m.index))) return name; }
    }
    const sur = String(n ?? '').trim().split(/\s+/).pop();
    if (role !== 'husband' && sur && sur.length > 2 && new RegExp(`\\bMrs\\.? ${sur}\\b`).test(t)) return `Mrs. ${sur}`;
    // A name that keeps coming up with the marriage. Proper names only: seen capitalised mid-sentence, never lower case.
    const castKeys = new Set(cast.flatMap(c => [keyName(c.name ?? ''), ...keyName(c.name ?? '').split(' ')]).filter(x => x && x.length > 2)), hits = new Map();
    const proper = new Set([...t.matchAll(/(?<=[a-z,;:"\u201c\u2018'] )([A-Z][a-z]{2,})\b/g)].map(m => m[1]));
    const sens = t.split(/(?<=[.!?\n])\s+/);
    sens.forEach((sen, i) => {
        if (!SPOUSE_WORD.test(sen) || ENDED.test(sen)) return;
        const near = new Set([sens[i - 1], sen, sens[i + 1]].filter(Boolean).flatMap(x => [...x.matchAll(/\b([A-Z][a-z]{2,})\b/g)].map(m => m[1])));
        for (const w of near) if (proper.has(w) && !skip(w) && !castKeys.has(keyName(w))) hits.set(w, (hits.get(w) ?? 0) + 1);
    });
    const person = w => new RegExp(`\\b${w}(?:'s|\u2019s)\\b|\\b${w},? (?:said|says|wrote|writes|had|has|was|is|would|could|called|calls|knew|knows|thought|wanted|loved|loves|asked)\\b|\\b(?:tell|told|call|called|about|mind|miss|missed|love|loved|with|and|to) ${w}\\b`).test(t);
    const best = [...hits].filter(([w, c]) => c >= 2 && person(w) && !new RegExp(`\\b${w.toLowerCase()}\\b`).test(t)).sort((a, b) => b[1] - a[1])[0];
    return best?.[0] ?? '';
}
const ENDED = /\b(?:late|dead|died|dies|passed (?:away|on)|widow(?:er|ed)?|divorc\w*|ex-?(?:wife|husband)|former (?:wife|husband)|left (?:him|her|them) for|walked (?:out on|away from)|killed|murdered|buried|lost (?:his|her|their) (?:wife|husband)|mourn\w*|grave|was married|used to be married)\b/i;
const sentenceAt = (t, i) => { const a = Math.max(t.lastIndexOf('.', i), t.lastIndexOf('\n', i), t.lastIndexOf(';', i)) + 1, ends = [t.indexOf('.', i), t.indexOf('\n', i), t.indexOf(';', i)].filter(x => x >= 0); return t.slice(a, ends.length ? Math.min(...ends) : t.length); };
// Where the spouse is: "who lives in Boston", "back home in Ohio", "long distance", "away".
function withWhere(sp, text) {
    const t = String(text ?? ''), at = sp.name ? t.indexOf(sp.name) : t.search(/\b(wife|husband|married)\b/i);
    const near = at >= 0 ? t.slice(Math.max(0, at - 80), at + 220) : '';
    const m = near.match(new RegExp(`\\b(?:lives|living|stays|staying|is|remains|waits|waiting|back(?: home)?)(?: back)?(?: home)? in ${NAME}`));
    sp.where = m && !NOT_NAME.has(m[1]) ? m[1] : '';
    sp.away = !!sp.where || /\blong[- ]distance\b|\b(?<!passed |walked |ran |went |taken |put )(?:far )?away\b(?! from)|\bapart\b|\bseparated\b|\brarely see\b|\bsee each other rarely\b|\bliving apart\b/i.test(near);
    return sp;
}

// What the other one knows of the marriage: 'knows' | 'suspects' | 'no' | '' (nothing says). claims: their Who knows
// what rows ({ claim, stance }); secretState: a secret about the marriage itself; text: card, first message, persona.
const MARRIED_CLAIM = /\b(married|wife|husband|marriage|wedding ring)\b/i;
export function knowsMarried({ claims = [], secretState = '', text = '', u = '', n = '' } = {}) {
    const c = claims.find(x => MARRIED_CLAIM.test(x.claim ?? '') && !x.wrong);
    if (c) return c.stance === 'knows' || c.stance === 'believes' ? 'knows' : c.stance === 'suspects' ? 'suspects' : c.stance === 'denies' ? 'no' : '';
    if (['known', 'out', 'used'].includes(secretState)) return 'knows';
    if (secretState === 'suspected') return 'suspects';
    if (secretState === 'hidden') return 'no';
    const who = `(?:${[u, keyName(u), 'she', 'he', 'they'].filter(Boolean).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`;
    if (new RegExp(`\\b${who} (?:doesn['\\u2019]t|does not|has no idea|never) know[s]?(?: that)? (?:he|she|they|${keyName(n)})(?:['\\u2019]s| is| are)? married`, 'i').test(text)) return 'no';
    if (new RegExp(`\\b${who} (?:knows|knew|is aware|has always known)(?: that)? (?:he|she|they|${keyName(n)})(?:['\\u2019]s| is| are| was)? married|\\b${who} knows about (?:his|her|their) (?:wife|husband)`, 'i').test(text)) return 'knows';
    return '';
}
// Is this an affair between n and u? start: the bond's start id; text: card + scenario; secrets: secret lines of
// both; warm: n's strongest desire/love toward u (0-100, from the world).
const START_AFFAIR = new Set(['affair', 'secret_relationship', 'lovers', 'situationship', 'friends_with_benefits']);
export const AFFAIR_WORDS = /\b(affair|cheat(?:s|ing|ed)?(?: on)?|unfaithful|mistress|adulter\w*|seeing (?:him|her) behind|behind (?:his|her) (?:wife|husband)'?s? back|sleeping with)\b/i;
export function isAffair({ spouse, start = '', text = '', secrets = [], warm = 0 } = {}) {
    if (!spouse) return false;
    return START_AFFAIR.has(start) || AFFAIR_WORDS.test(text) || secrets.some(s => AFFAIR_WORDS.test(s)) || warm >= 40;
}

// How the married one holds it. Auto reads the world's feelings and the card; a pick holds until set back to Auto.
// 5.1.35 (her ask): more ways to feel about it, including before anything has happened.
export const HOLDS = [['auto', 'Auto'], ['nothing', 'Nothing\u2019s happened'], ['torn', 'Torn'], ['guilty', 'Guilty'], ['excuses', 'It doesn\u2019t count'], ['owed', 'Feels owed it'], ['falling', 'Falling for them'],
    ['none', 'No guilt'], ['thrill', 'Loves the risk'], ['duty', 'Marriage is duty'], ['quiet', 'Won\u2019t think about it'], ['reckless', 'Reckless']];
// How far it has gone. Auto: started once the story has them sleeping together or kissing, else on the edge.
export const STAGES = [['auto', 'Auto'], ['edge', 'On the edge'], ['started', 'It\u2019s started'], ['long', 'Been going a while']];
// How the spouse comes up when the two of them talk. Subtle by default (her note: comparisons yes, but small).
export const TALKS = [['subtle', 'Subtle'], ['never', 'Never'], ['open', 'Openly']];
// How big it plays: Quiet keeps it under the surface; Dramatic lets it break out when the story gives a reason.
export const SIZES = [['quiet', 'Quiet'], ['dramatic', 'Dramatic']];
const STARTED = /\b(kiss(?:ed|es|ing)? (?:him|her|them|his mouth|her mouth)|made love|slept with|sleeping together|fuck(?:ed|ing)|inside (?:her|him)|(?:her|his) climax|orgasm|came (?:inside|apart)|undress(?:ed|es|ing) (?:him|her)|naked (?:beside|against|under) )/i;
export const autoStage = (text = '') => STARTED.test(String(text ?? '')) ? 'started' : 'edge';
const STAGE_LINE = {
    edge: (s, u) => `Nothing has really happened between them yet. It moves by small steps that can each be explained away (a touch that stays, a late hour, a favour, a closeness that has an excuse), and {he} knows where they lead even while {he} tells {himself} otherwise. Each step is a line {he} notices crossing, or chooses not to notice. Nothing has to go further this reply.`,
    started: () => `It has started; there is no pretending now that nothing happened.`,
    long: () => `It has been going on a while: it has habits and arrangements of its own, and the care {he} takes has become routine, which is its own risk.`,
};
const TALK_LINE = {
    subtle: (s, u) => `${s} comes up rarely, and in passing. Any comparison between ${s} and ${u} stays small: a thought, a half sentence, a detail {he} doesn\u2019t explain, never a speech.`,
    never: (s, u) => `{He} doesn\u2019t bring ${s} up with ${u}.`,
    open: (s, u) => `{He} can speak of ${s} to ${u} openly, and set them side by side in words.`,
};
const SIZE_LINE = {
    quiet: () => `It stays mostly under the surface.`,
    dramatic: () => `It can break out in big moments when the story gives a reason: a confession, a row, jealousy, tears, a reckless risk taken.`,
};
// 5.1.35 (her ask): toeing the line. Lines crossed before anything "happens", by kind, each a small step that can be
// explained away (from writing on micro-cheating and emotional affairs: a friendship turns into something else once it
// is kept secret; a wall goes up against the person it is kept from and a window opens to the other; small compromises
// pile up). Weight 1 is easy to excuse, 3 is hard to call anything else. Era-neutral wording; {he} is filled in later.
export const LADDER = [
    ['touch', 1, 'a touch that lasts a moment past its excuse'], ['touch', 1, 'a hand on the arm or back that didn\u2019t need to be there'],
    ['touch', 2, 'a closeness with a practical excuse (a massage, a hand held for comfort, a dance)'], ['touch', 2, 'sitting closer than the room needs, and neither moving'],
    ['touch', 3, 'an almost-kiss, and who pulls back'], ['touch', 3, 'holding each other with no excuse left'],
    ['time', 1, 'a reason found to stay a little longer than needed'], ['time', 1, 'turning up where the other will be, as if by chance'],
    ['time', 2, 'arranging the day around time alone together'], ['time', 3, 'choosing time with the other over a duty or a call home'],
    ['heart', 1, 'telling the other something {he} hasn\u2019t told anyone at home'], ['heart', 2, 'talking about the trouble at home with the other'],
    ['heart', 2, 'the other being the first one {he} wants to tell'], ['heart', 3, 'saying something that only fits a lover'],
    ['hidden', 1, 'leaving the other out of a letter or a conversation at home'], ['hidden', 2, 'a small lie to cover the time spent together'],
    ['hidden', 2, 'the door closed, or the voice lowered, when it doesn\u2019t need to be'], ['hidden', 3, 'a cover story, or something that would give it away put out of sight'],
    ['gifts', 1, 'a small gift for no occasion'], ['gifts', 2, 'a favour or an exception made for the other that others don\u2019t get'],
    ['gifts', 2, 'money or a rule bent for the other that {he} would have to explain'],
    ['mind', 1, 'thinking of the other at a moment {he} shouldn\u2019t'], ['mind', 2, 'setting the other beside the one at home, in {his} head'], ['mind', 3, 'picturing a life with the other'],
    ['words', 1, 'flirting dressed up as teasing'], ['words', 1, 'a name for the other that nobody else uses'], ['words', 2, 'jealousy shown at someone else\u2019s attention'],
    ['words', 3, 'one of them saying out loud that they shouldn\u2019t'],
];
const DIM_WORDS = { hidden: /\b(lie|lied|cover|hide|hid|letter|door|quiet|lower)/i, gifts: /\b(gift|present|bought|money|favour|favor|exception|rule|privilege)/i, touch: /\b(touch|hand|hold|held|massage|rub|closer|close|lean|kiss|hug|embrace|lap|thigh|shoulder|neck|hair|dance)/i, heart: /\b(told|tell|confid|secret|trouble|problem|marriage|first one|lover|feel)/i, time: /\b(stay|stayed|late|later|alone|visit|time|night|chance|arrang)/i, mind: /\b(think|thought|picture|imagin|dream|compar)/i, words: /\b(flirt|teas|name|jealous|shouldn|called her|called him|pet)/i };
export const dimOf = text => Object.entries(DIM_WORDS).find(([, rx]) => rx.test(String(text ?? '')))?.[0] ?? 'words';
// The next step, paced: in one kind (desire leans it toward touch), at most one weight above what that kind has
// already crossed. guilt: sometimes it is a step back instead.
// 5.1.36: crave = the kind a craving pulls toward ('touch' for in-bed wants, 'words' or 'heart' for how they're treated):
// two times in three the next step comes from that kind. It still moves one rung at a time.
export function nextLine({ crossed = [], seed = 1, desire = 0, guilt = 0, crave = '' } = {}) {
    const r = Math.abs(Math.trunc(seed));
    if (guilt >= 25 && r % 4 === 0) return 'one of them pulling back from a line already crossed, and what that costs';
    const dims = [...new Set(LADDER.map(x => x[0]))], dim = crave && dims.includes(crave) && r % 3 !== 0 ? crave : desire >= 25 && r % 3 !== 0 ? 'touch' : dims[r % dims.length];
    // A crossed line counts at the weight of the rung it is most like (its own words against the rung's).
    const words = t => new Set(String(t).toLowerCase().match(/[a-z]{4,}/g) ?? []), like = (a, b) => { const A = words(a), B = words(b); let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.max(1, Math.min(A.size, B.size)); };
    const weightOf = c => LADDER.filter(x => x[0] === dimOf(c)).map(x => [like(c, x[2]), x[1]]).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0]?.[0] >= 0.34 ? LADDER.filter(x => x[0] === dimOf(c)).map(x => [like(c, x[2]), x[1]]).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0][1] : 1;
    const mine = crossed.filter(c => dimOf(c) === dim), top = Math.max(0, ...mine.map(weightOf));
    const pool = LADDER.filter(x => x[0] === dim && x[1] >= Math.max(1, top) && x[1] <= Math.min(3, top + 1) && !mine.some(c => like(c, x[2]) >= 0.5));
    return (pool.length ? pool : LADDER.filter(x => x[0] === dim))[r % Math.max(1, pool.length || 1)]?.[2] ?? LADDER[0][2];
}
// {he} {his} {him} {himself} are filled for the person's gender; the name is said once, at the start of the line.
const HOLD_LINE = {
    guilty: s => `It weighs on {him}: guilt about ${s} that {he} keeps down, and that comes up at odd moments.`,
    excuses: s => `{He} tells {himself} it doesn\u2019t really count: the marriage to ${s} is one life, this is another, and {he} keeps them apart.`,
    none: s => `{He} feels no guilt about ${s}; what {he} guards is the arrangement, not a conscience.`,
    thrill: () => `The secrecy is part of the pull for {him}: the risk sharpens it.`,
    duty: s => `The marriage to ${s} is duty and appearances; {his} heart is here, and {he} resents what keeps {him} tied.`,
    quiet: s => `{He} doesn\u2019t let {himself} think about ${s} for long, and is short with anything that makes {him}.`,
    nothing: s => `{He} tells {himself} nothing has happened, so there is nothing to feel about ${s}; the excuses get thinner and {he} keeps making them.`,
    torn: s => `{He} is torn: {he} wants this and is ashamed of wanting it, and ${s} sits between the two.`,
    owed: s => `{He} feels {he} is owed this: the marriage to ${s} has given {him} little for a long time, and {he} holds that as {his} reason.`,
    falling: s => `It has stopped being only want: {he} is falling for this person, and that frightens {him} more than ${s} finding out.`,
    reckless: () => `{He} is careless with it and half knows it: {he} takes chances {he} wouldn\u2019t take with anything else.`,
    auto: s => `{He} has thought about it, even if {he} never says so: ${s} is never quite out of {his} mind.`,
};
// Feelings keyed "id>name" (Moodweaver 5): guilt or shame about the spouse reads guilty; scorn or cold reads duty.
export function autoHold({ feel = {}, spouse, cardText = '', principles = '' } = {}) {
    const k = keyName(spouse?.name || spouse?.role || ''), at = id => Object.entries(feel).some(([key, f]) => key.startsWith(`${id}>`) && key.endsWith(`>${k}`) && (f?.v ?? 0) >= 15);
    if (['guilty', 'ashamed', 'guilt_sick', 'remorseful'].some(at)) return 'guilty';
    if (['resentful', 'contemptuous', 'cold', 'bitter', 'trapped', 'scornful'].some(at)) return 'duty';
    if (/\bno (?:remorse|conscience|guilt)\b|\bremorseless\b|\bconscienceless\b|\bpsychopath/i.test(cardText)) return 'none';
    if (/\bloveless marriage\b|\bmarriage of convenience\b|\barranged marriage\b|\bfor appearances\b/i.test(cardText)) return 'duty';
    // 5.1.38: principles of faith or faithfulness (his Profile, passed in with the card) make it something he is torn over.
    if (/\b(faithful(?:ness)?|fidelity|(?:wedding |marriage )?vows|adultery|devout|church ?goer|god-fearing|catholic)\b/i.test(principles)) return 'torn';
    return 'auto';
}
// Fix the pronouns in a hold line for n's gender: g 'he' | 'she' | 'they'.
const PRON = { he: { he: 'he', his: 'his', him: 'him', himself: 'himself' }, she: { he: 'she', his: 'her', him: 'her', himself: 'herself' }, they: { he: 'they', his: 'their', him: 'them', himself: 'themselves' } };
export const forG = (t, g) => String(t).replace(/\{(he|his|him|himself|He|His)\}/g, (_, w) => { const x = (PRON[g] ?? PRON.he)[w.toLowerCase()]; return w[0] === 'H' ? cap(x) : x; });

// What they'd lose, from the era and who they are. decade: 1960 etc. or 0 for now; job: n's work words in the card;
// under: what u is to n (patient, student...) or ''.
const JOBS = /\b(psychiatrist|psychologist|therapist|doctor|physician|surgeon|professor|teacher|headmaster|priest|minister|pastor|reverend|rabbi|senator|congressman|politician|mayor|judge|lawyer|attorney|detective|police (?:officer|chief)|sheriff|officer|captain|colonel|general|ceo|boss|director|principal)\b/i;
export const jobOf = text => String(text ?? '').match(JOBS)?.[1]?.toLowerCase() ?? '';
const UNDER = /\b(patient|student|pupil|secretary|employee|assistant|parishioner|client|ward|intern|nurse|maid|nanny|tenant|subject)\b/i;
export function underOf(text, u) {
    const t = String(text ?? ''), k = keyName(u); if (!k) return '';
    for (const s of t.split(/(?<=[.!?])\s+/)) if (s.toLowerCase().includes(k) && UNDER.test(s)) return s.match(UNDER)[1].toLowerCase();
    return '';
}
// 5.1.34 her note: a career isn't always at risk (Murkoff only cares about results; the man above Easterman wouldn't
// care beyond some judgement). So the job only counts when you pick it. level: 'auto' (the marriage and how people
// see them, plus the era's divorce law), 'job' (and their place at work; with their own patient or student, their
// career), 'little' (people would judge, little more).
export const STAKES = [['auto', 'Marriage and name'], ['job', 'Job too'], ['little', 'Not much']];
export function stakesLine({ spouse, decade = 0, job = '', under = '', level = 'auto' } = {}) {
    const s = spouse?.name || `{his} ${spouse?.role ?? 'marriage'}`;
    if (level === 'little') return `If it came out, ${s} would know and people would judge {him}, but little else would come of it.`;
    const lose = [s, 'how people see {him}'];
    if (level === 'job' && job && !under) lose.push(`{his} place as a ${job}`);
    const old = decade && decade < 1970 ? ', and face a divorce on grounds of adultery' : '';
    const worse = level === 'job' && under ? `; with {his} own ${under}, it could cost {him} {his} career${job ? ` as a ${job}` : ''}` : level === 'job' && !job ? '; and {his} work' : '';
    return `If it came out, {he}\u2019d lose ${lose.length > 2 ? `${lose.slice(0, -1).join(', ')} and ${lose.at(-1)}` : lose.join(' and ')}${old}${worse}.`;
}

// Small traces of the absent spouse, offered rarely (never a scene). Only what fits the story: things on him or in
// his head anywhere; a call or a visit only where the card has them, and never where no one can reach the place
// (Easterman's hidden facility). key: the word that, seen in the recent replies, means it was used and should rest.
const TRACES = [
    ['ring', () => `{his} wedding ring, on or off`, 'any'],
    ['photo', s => `a photograph of ${s} among {his} things`, 'any'],
    ['home', s => `the life {he} goes back to with ${s}`, 'any'],
    ['letter', s => `a letter {he} owes ${s}`, 'reach'],
    ['call', s => `a call from ${s}, due or missed`, 'phone'],
    ['visit', s => `${s}\u2019s next visit, not far off`, 'visit'],
];
export const CUT_OFF = /\b(underground|hidden (?:facility|base|lab)|secret (?:facility|base|lab)|bunker|cut off from|no contact with|locked away|sealed off|nobody can (?:reach|find))\b/i;
export function traceOf({ spouse, seed = 1, recent = '', g = 'he', card = '', cut: cutOff = false } = {}) {
    const s = spouse?.name || `{his} ${spouse?.role ?? 'spouse'}`, cut = cutOff || CUT_OFF.test(card);
    const fits = ([, , need]) => need === 'any' || (need === 'reach' && !cut) || (need === 'phone' && !cut && /\b(phone|telephone|calls? (?:home|her|him))\b/i.test(card)) || (need === 'visit' && !cut && /\bvisits?\b/i.test(card));
    const can = TRACES.filter(fits), fresh = can.filter(([k]) => !new RegExp(`\\b${k}`, 'i').test(recent));
    if (!fresh.length) return '';
    const [, make] = fresh[Math.abs(seed) % fresh.length];
    return forG(make(s), g);
}

// Who could see: people in the scene who aren't in on it, or a public place. Nobody is made up to walk in.
export function watchersOf({ present = [], knows = [], isPublic = false } = {}) {
    const out = present.filter(p => !knows.some(k => sameAs(k, p)));
    if (!out.length && isPublic) out.push('people around');
    return out.slice(0, 3);
}

// The lines for this reply. turn: reply number; near: the newest messages name the spouse, the marriage or the
// affair; climax: the scene is at a peak. hold: the pick; traces: 'off' | 'some'.
const MARRIAGE_WORDS = /\b(wife|husband|married|marriage|wedding ring|ring finger|divorce|affair|cheat\w*|mistress|letter from home|anniversary)\b/i;
// 5.1.33 her answer: scenes run 6 to 30+ replies, so the line goes one reply in ten (or when the marriage comes up
// in the newest messages); traces one reply in sixteen at most, and only ones that fit.
export function affairLines({ n, u, spouse, hold = 'auto', autoPick = 'auto', g = 'he', stakes = '', watchers = [], turn = 0, recent = '', newest = '', traces = 'some', climax = false, seed = 1, spouseHere = false, spouseKnows = false, card = '', cut = false, herKnows = '', secretState = '', stage = 'edge', talk = 'subtle', size = 'quiet', crossed = [], desire = 0, guilt = 0, crave = '', suspects = [] } = {}) {
    if (!spouse) return [];
    const s = pt(spouse.name || `{his} ${spouse.role}`);
    const near = MARRIAGE_WORDS.test(newest) || (spouse.name && new RegExp(`\\b${firstName(spouse.name)}\\b`).test(newest));
    const risky = watchers.length > 0;
    const out = [];
    if (near || spouseHere || turn % 10 === 0) {
        const where = spouseHere ? ', who is here' : spouse.where ? `, who is in ${pt(spouse.where)}` : spouse.away ? ', who is away' : '';
        const secret = spouseKnows ? `; ${s} knows about it.` : secretState === 'out' ? '; it has come out.' : secretState === 'suspected' ? ', and a secret someone has begun to suspect.' : ', and a secret.';
        const her = herKnows === 'knows' ? ` ${pt(u)} knows {he} is married.` : herKnows === 'suspects' ? ` ${pt(u)} suspects {he} is married.` : herKnows === 'no' ? ` ${pt(u)} doesn\u2019t know {he} is married, and {he} keeps that from ${pt(u)} too.` : '';
        const kept = risky && !spouseKnows ? ` ${cap(watchers.map(pt).join(', '))} ${watchers.length > 1 || watchers[0] === 'people around' ? 'are' : 'is'} about, and {he} keeps it from them.` : '';
        // 5.1.36: someone in the scene who suspects (from Who knows what) is watched more carefully than someone who doesn't.
        const wary = suspects.length && !spouseKnows ? ` ${cap(suspects.slice(0, 2).map(pt).join(' and '))} ${suspects.length > 1 ? 'suspect' : 'suspects'} something, and {he} is more careful around ${suspects.length > 1 ? 'them' : 'that person'}.` : '';
        const how = (HOLD_LINE[hold === 'auto' ? autoPick : hold] ?? HOLD_LINE.auto)(s);
        // 5.1.35: how far it has gone, how the spouse comes up between them, and how big it plays.
        const what = stage === 'edge' ? `what is growing between {him} and ${pt(u)} would be an affair` : `what {he} has with ${pt(u)} is an affair`;
        const lines = stage === 'edge' && crossed.length ? ` Lines already crossed: ${crossed.slice(-4).map(pt).join('; ')}; each makes the next easier to excuse.` : '';
        const st = `${(STAGE_LINE[stage] ?? STAGE_LINE.started)(s, pt(u))}${lines}`, tk = spouseHere ? '' : ` ${(TALK_LINE[talk] ?? TALK_LINE.subtle)(s, pt(u))}`;
        const tail = size === 'dramatic' ? ` ${SIZE_LINE.dramatic()} Most of the time it sits underneath, in the care {he} takes, what {he} notices and what {he} won\u2019t say.` : ' This sits underneath: it shapes the care {he} takes, what {he} notices and what {he} won\u2019t say, and it needn\u2019t come up.';
        out.push(forG(`${pt(n)} is married to ${s}${where}; ${what}${secret}${her}${kept}${wary} ${st} ${how}${tk}${near && stakes ? ` ${stakes}` : ''}${tail}`, g));
    }
    const tr = traces !== 'off' && !spouseHere && !climax && !near && turn % 16 === 7 ? traceOf({ spouse, seed, recent, g, card, cut }) : '';
    if (tr) out.push(`If it fits the moment, ${forG(s, g)} can come into it: ${pt(tr)}. If it doesn\u2019t fit, leave it out.`);
    // 5.1.35: on the edge, one small line-crossing now and then (about one reply in twelve), only if it fits.
    else if (traces !== 'off' && stage === 'edge' && !spouseHere && !climax && !near && turn % 12 === 5) {
        const m = nextLine({ crossed, seed, desire, guilt, crave });
        out.push(forG(`A small thing between ${pt(n)} and ${pt(u)} that could come into it, if it fits the moment: ${m}. If it doesn\u2019t fit, leave it out.`, g));
    }
    return out;
}

// The affair's clock (her answer: she likes clocks, but near misses must be rare). Slow (8), no drift, and two of
// these words in one reply move it half a segment; the story's hidden line can also tick it. It lands only when you
// say so (Ask me), like every clock.
export const AFFAIR_CLOCK_WORDS = 'suspicious suspects suspected lipstick perfume caught almost nearly rumour rumor gossip';
export const affairClockLabel = spouse => `${spouse?.name ? spouse.name.split(' ')[0] : 'Someone'} finds out`.slice(0, 40);

// 5.1.35 (her ask): secret relationships that aren't cheating. Which kind, from the Bonds roles and the both-ways tags:
// kept from family, from work or school (a professor, a boss, a doctor), from their own side, from everyone, or a
// situationship nobody has named. Each kind says who it is kept from and what is at stake. A role that only says who
// holds power (boss, teacher) counts only with a romance or secrecy signal beside it.
const KIND_ROLES = {
    family: ['hidden_from_family', 'friends_sibling', 'friends_parent', 'siblings_ex'], sides: ['enemies_public', 'cop_crook'], plain: ['secret_couple', 'forbidden', 'friends_partner'],
};
const KIND_TAGS = { family: ['star_crossed'], work: ['office_romance', 'student_of'], sides: ['public_rivals_private_allies'], plain: ['secret_relationship', 'forbidden_love', 'secret_admirer'], unnamed: ['situationship'] };
const WORK_ROLES = ['boss', 'secretary', 'teacher', 'professor', 'tutor', 'mentor', 'doctor', 'psychiatrist', 'therapist', 'photographer', 'muse', 'teaching_assistant', 'supervisor', 'coach', 'landlord', 'bodyguard', 'priest', 'pastor'];
export function hiddenKind({ roles = [], tags = [], romance = false } = {}) {
    const has = (list, ids) => ids.some(id => list.includes(id));
    for (const k of ['family', 'sides', 'plain']) if (has(roles, KIND_ROLES[k])) return k;
    for (const k of ['family', 'work', 'sides', 'plain', 'unnamed']) if (has(tags, KIND_TAGS[k])) return k;
    if (romance && has(roles, WORK_ROLES)) return 'work';
    return '';
}
const KEPT_FROM = { family: 'their families', work: 'the people at work or school, and anyone who could report it', sides: 'their own sides', plain: 'everyone', unnamed: '' };
const KIND_STAKES = {
    family: 'If it came out: their families\u2019 anger, maybe being cut off, and having to choose.',
    work: 'If it came out: a job, a place, a licence or a name, and the other could be the one who pays more.',
    sides: 'If it came out: their standing with their own side, and maybe their safety.',
    plain: 'If it came out: what people would say, and whatever made it forbidden in the first place.',
    unnamed: '',
};
// The line for a kept-secret relationship (no spouse). Same picks as an affair: how it is held, how far it has gone,
// how big it plays, lines crossed. Rare like the affair line: one reply in ten, or when her message touches it.
export function hiddenLines({ n, u, kind, hold = 'auto', g = 'he', turn = 0, newest = '', stage = 'edge', size = 'quiet', crossed = [], desire = 0, guilt = 0, seed = 1, traces = 'some', climax = false, stakes = 'auto', crave = '' } = {}) {
    if (!kind) return [];
    const near = /\b(secret|hide|hiding|hidden|caught|find out|found out|tell (?:anyone|them)|what (?:is|are) we|what this is|forbidden|families|your (?:father|mother|brother|sister)|my (?:father|mother|brother|sister))\b/i.test(newest);
    const out = [];
    if (near || turn % 10 === 0) {
        const what = kind === 'unnamed' ? `what ${pt(n)} and ${pt(u)} have has no name yet: neither has asked what it is, and asking would cost something` : `what ${pt(n)} and ${pt(u)} have is kept from ${KEPT_FROM[kind]}`;
        const st = stage === 'edge' ? `Nothing has really happened between them yet; it moves by small steps that can each be explained away, and {he} knows where they lead.${crossed.length ? ` Lines already crossed: ${crossed.slice(-4).map(pt).join('; ')}; each makes the next easier to excuse.` : ''}` : stage === 'long' ? 'It has been going on a while, with habits and hiding places of its own.' : 'It has started; there is no pretending now that nothing happened.';
        const how = hold === 'auto' ? '' : ` ${(HOLD_LINE[hold] ?? (() => ''))('the people it is kept from')}`;
        const risk = stakes === 'little' ? '' : near && KIND_STAKES[kind] ? ` ${KIND_STAKES[kind]}` : '';
        const tail = size === 'dramatic' ? ` ${SIZE_LINE.dramatic()} Most of the time it sits underneath.` : ' This sits underneath: it shapes the care {he} takes and what {he} won\u2019t say, and it needn\u2019t come up.';
        out.push(forG(`${cap(what)}. ${st}${how}${risk}${tail}`, g));
    } else if (traces !== 'off' && stage === 'edge' && !climax && turn % 12 === 5) {
        out.push(forG(`A small thing between ${pt(n)} and ${pt(u)} that could come into it, if it fits the moment: ${nextLine({ crossed, seed, desire, guilt, crave })}. If it doesn\u2019t fit, leave it out.`, g));
    }
    return out;
}

// 5.1.36: which ladder kind a craving pulls toward, from the turn-on (In bed / Kinks / Fetishes -> touch; How they're
// treated -> words for praise and being spoken to, touch for being held, otherwise heart). '' when nothing is craved.
export function craveKind(list = []) {
    const t = list.find(x => x && x.group) ?? {}, g = String(t.group ?? ''), what = `${t.label ?? ''} ${t.id ?? ''}`;
    if (/^(?:In bed|Kinks|Fetishes)/.test(g)) return 'touch';
    if (!/^How they're treated/.test(g)) return '';
    if (/held|holding|carri|lap|kiss|hair|rub|bathed|dress|hand-fed|warm|dancing/i.test(what)) return 'touch';
    if (/spoil|cooked|taken out|courted|kept\b|keeping/i.test(what)) return 'gifts';
    if (/prais|pet name|renamed|title|sung|teased|dared|told what|orders|scold|correct/i.test(what)) return 'words';
    if (/secret|other one|cheated|lied|caught in a lie|blackmail|running away/i.test(what)) return 'hidden';
    if (/missed|walked home|checked on|chased|followed|remembered/i.test(what)) return 'time';
    if (/stared|studied|compared|seen through|understood|exception|chosen/i.test(what)) return 'mind';
    return 'heart';
}
