// Affairs (5.1.33). Her report: Easterman, married to a wife far away, told Lamb to keep it between them, but
// nothing behind it showed: no wife in his head, no risk, no care taken. The note never said it was an affair in a
// scene with only the two of them (the web's affair line needs a third person there, and a shared secret goes only
// when her message names it). This works out, from the card, the Family boxes, the cast and the secrets, who the
// married one is betraying, and gives one short line now and then: who, where, how he holds it, what he'd lose,
// and who could walk in. It sits underneath; nothing here asks for it to be shown.
// Data and pure functions; app/note.js calls affairLines().
import { keyName, pt } from './util.js';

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
export const HOLDS = [['auto', 'Auto'], ['guilty', 'Guilty'], ['excuses', 'It doesn\u2019t count'], ['none', 'No guilt'], ['thrill', 'Loves the risk'], ['duty', 'Marriage is duty'], ['quiet', 'Won\u2019t think about it']];
// {he} {his} {him} {himself} are filled for the person's gender; the name is said once, at the start of the line.
const HOLD_LINE = {
    guilty: s => `It weighs on {him}: guilt about ${s} that {he} keeps down, and that comes up at odd moments.`,
    excuses: s => `{He} tells {himself} it doesn\u2019t really count: the marriage to ${s} is one life, this is another, and {he} keeps them apart.`,
    none: s => `{He} feels no guilt about ${s}; what {he} guards is the arrangement, not a conscience.`,
    thrill: () => `The secrecy is part of the pull for {him}: the risk sharpens it.`,
    duty: s => `The marriage to ${s} is duty and appearances; {his} heart is here, and {he} resents what keeps {him} tied.`,
    quiet: s => `{He} doesn\u2019t let {himself} think about ${s} for long, and is short with anything that makes {him}.`,
    auto: s => `{He} has thought about it, even if {he} never says so: ${s} is never quite out of {his} mind.`,
};
// Feelings keyed "id>name" (Moodweaver 5): guilt or shame about the spouse reads guilty; scorn or cold reads duty.
export function autoHold({ feel = {}, spouse, cardText = '' } = {}) {
    const k = keyName(spouse?.name || spouse?.role || ''), at = id => Object.entries(feel).some(([key, f]) => key.startsWith(`${id}>`) && key.endsWith(`>${k}`) && (f?.v ?? 0) >= 15);
    if (['guilty', 'ashamed', 'guilt_sick', 'remorseful'].some(at)) return 'guilty';
    if (['resentful', 'contemptuous', 'cold', 'bitter', 'trapped', 'scornful'].some(at)) return 'duty';
    if (/\bno (?:remorse|conscience|guilt)\b|\bremorseless\b|\bconscienceless\b|\bpsychopath/i.test(cardText)) return 'none';
    if (/\bloveless marriage\b|\bmarriage of convenience\b|\barranged marriage\b|\bfor appearances\b/i.test(cardText)) return 'duty';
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
const MARRIAGE_WORDS = /\b(wife|husband|married|marriage|ring|divorce|affair|cheat\w*|mistress|letter from home|anniversary)\b/i;
// 5.1.33 her answer: scenes run 6 to 30+ replies, so the line goes one reply in ten (or when the marriage comes up
// in the newest messages); traces one reply in sixteen at most, and only ones that fit.
export function affairLines({ n, u, spouse, hold = 'auto', autoPick = 'auto', g = 'he', stakes = '', watchers = [], turn = 0, recent = '', newest = '', traces = 'some', climax = false, seed = 1, spouseHere = false, spouseKnows = false, card = '', cut = false, herKnows = '', secretState = '' } = {}) {
    if (!spouse) return [];
    const s = pt(spouse.name || `{his} ${spouse.role}`);
    const near = MARRIAGE_WORDS.test(newest) || (spouse.name && new RegExp(`\\b${spouse.name.split(' ')[0]}\\b`).test(newest));
    const risky = watchers.length > 0;
    const out = [];
    if (near || spouseHere || turn % 10 === 0) {
        const where = spouseHere ? ', who is here' : spouse.where ? `, who is in ${pt(spouse.where)}` : spouse.away ? ', who is away' : '';
        const secret = spouseKnows ? `; ${s} knows about it.` : secretState === 'out' ? '; it has come out.' : secretState === 'suspected' ? ', and a secret someone has begun to suspect.' : ', and a secret.';
        const her = herKnows === 'knows' ? ` ${pt(u)} knows {he} is married.` : herKnows === 'suspects' ? ` ${pt(u)} suspects {he} is married.` : herKnows === 'no' ? ` ${pt(u)} doesn\u2019t know {he} is married, and {he} keeps that from ${pt(u)} too.` : '';
        const kept = risky && !spouseKnows ? ` ${cap(watchers.map(pt).join(', '))} ${watchers.length > 1 || watchers[0] === 'people around' ? 'are' : 'is'} about, and {he} keeps it from them.` : '';
        const how = (HOLD_LINE[hold === 'auto' ? autoPick : hold] ?? HOLD_LINE.auto)(s);
        out.push(forG(`${pt(n)} is married to ${s}${where}; what {he} has with ${pt(u)} is an affair${secret}${her}${kept} ${how}${near && stakes ? ` ${stakes}` : ''} This sits underneath: it shapes the care {he} takes, what {he} notices and what {he} won\u2019t say, and it needn\u2019t come up.`, g));
    }
    const tr = traces !== 'off' && !spouseHere && !climax && !near && turn % 16 === 7 ? traceOf({ spouse, seed, recent, g, card, cut }) : '';
    if (tr) out.push(`If it fits the moment, ${forG(s, g)} can come into it: ${pt(tr)}. If it doesn\u2019t fit, leave it out.`);
    return out;
}

// The affair's clock (her answer: she likes clocks, but near misses must be rare). Slow (8), no drift, and two of
// these words in one reply move it half a segment; the story's hidden line can also tick it. It lands only when you
// say so (Ask me), like every clock.
export const AFFAIR_CLOCK_WORDS = 'suspicious suspects suspected lipstick perfume caught almost nearly rumour rumor gossip';
export const affairClockLabel = spouse => `${spouse?.name ? spouse.name.split(' ')[0] : 'Someone'} finds out`.slice(0, 40);
