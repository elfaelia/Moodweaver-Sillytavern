// 4.7.0 freedom and power, in depth (underlying only: no new meters). What keeps each of them with the other, whether
// they chose it, whether they could leave and whether they believe they could, whether they want to stay, go or both;
// and the kinds of power between them: over circumstances (keys, money, papers, the job, the door) and emotional sway
// (who needs whom), which can run the other way and which the one holding it may not know they have.
// Code gives the circumstances; what anyone does with them is the story's.

// Hidden line `stays:` "Lamb: the lab job and him / chose it / thinks she can't leave"; "Lamb: free" when what kept
// them is gone. Each part is optional after the first.
const CHOICE = [['both', /\bboth\b|half|partly|chose it,? then/i], ['trapped', /no choice|trapped|forced|made to|didn'?t choose|against (her|his|their) will/i], ['chose', /\bchose|choos|willing|wants? to|by choice/i]];
// 4.9.1: what is so and what they believe are read separately, so "could leave / thinks she can't" keeps both, and
// "can't leave, though he thinks he could" too. Wanting to stay or go comes only from the story's own words.
const BELIEF = /\b(thinks|believes|feels|is sure|convinced)\s+(that\s+)?(she|he|they|it)?\s*('?s\s+)?([^/;,.]*)/i;
const CAN = [['cant', /\b(can'?t|cannot|couldn'?t|no way out|not allowed|locked|isn'?t (allowed|free)|unable)/i], ['can', /\b(could|can|free to)\s+(leave|go|walk)|door'?s open|free to go|\bcan\b|\bcould\b/i]];
const WANTS = [['both', /\b(torn|wants? (both|to stay and (to )?go|to go and (to )?stay)|half wants)/i], ['go', /\bwants? (out|to (leave|go|get out|escape))|longs to leave/i], ['stay', /\bwants? to stay|doesn'?t want to (leave|go)|won'?t leave/i]];
const pick = (rows, t) => rows.find(([, re]) => re.test(t))?.[0] ?? '';
export function staysOf(items) {
    return (items ?? []).map(({ who, rest }) => {
        const parts = String(rest ?? '').split(/\s*\/\s*/).map(s => s.trim()).filter(Boolean); if (!parts.length) return null;
        if (/^(free|nothing|gone|ended|released|let go)\.?$/i.test(parts[0])) return { who, free: true, why: '', choice: '', can: 'can', thinks: 'can', wants: '' };
        const tail = parts.slice(1).join(' / ');
        const b = tail.match(BELIEF), believed = b ? pick(CAN, b[5] || b[0]) : '', fact = pick(CAN, b ? tail.replace(b[0], ' ') : tail);
        // A belief alone ("thinks she can't") says what is believed; what is so stays unknown unless it is said.
        return { who, free: false, why: parts[0].slice(0, 90), choice: pick(CHOICE, tail), can: fact, thinks: believed || fact, wants: pick(WANTS, tail) };
    }).filter(Boolean).slice(0, 2);
}

// What kind of tie a reason is. Ties of the heart and ties of circumstance are told apart, so "stays for love and for
// the passport he keeps" reads as both.
export const TIES = [
    ['captivity', /\b(lock|cage|cell|captiv|kept (her|him|them)|confin|chain|won'?t let|can'?t leave|ward|commit|door)/i, 'held'],
    ['papers', /\b(papers?|passport|signs? for|guardian|legal|custody|court|parole|commit(ted|ment) papers?)/i, 'held'],
    ['money', /\b(money|paid|pays|debt|owe|rent|keeps? (her|him|them)|allowance|kept woman|kept man|salary|wage)/i, 'circumstance'],
    ['work', /\b(job|work|lab|research|career|position|boss|employ|study|trial|programme|project)/i, 'circumstance'],
    ['home', /\b(home|house|roof|nowhere (else )?to go|place to live|flat|apartment)/i, 'circumstance'],
    ['family', /\b(child|children|kids?|son|daughter|family|mother|father|baby)/i, 'circumstance'],
    ['marriage', /\b(marri|wife|husband|vows?|wedding|divorce)/i, 'circumstance'],
    ['secret', /\b(secret|knows? what|would tell|expose|blackmail|photos?|evidence|ruin)/i, 'held'],
    ['threat', /\b(threat|kill|hurt (her|him|them|me)|afraid of what|scared of what|would come after|punish)/i, 'held'],
    ['substance', /\b(drugs?|supply|fix|pills|bottle|dose|addict)/i, 'held'],
    ['love', /\b(love|loves|in love|can'?t live without|devot|adore|obsess)/i, 'heart'],
    ['need', /\b(needs? (him|her|them)|only one|nobody else|depend|lonely|alone without|approval|wants? (his|her|their) approval)/i, 'heart'],
    ['desire', /\b(want(s)? (him|her|them)|desire|the sex|body|touch)/i, 'heart'],
    ['guilt', /\b(guilt|owes? (him|her|them)|duty|promise|loyal)/i, 'heart'],
    ['hope', /\b(hope|might change|will change|believes? (he|she|they) can|potential)/i, 'heart'],
    ['habit', /\b(habit|used to|always been|years|routine|comfortable)/i, 'heart'],
];
export const tieOf = text => TIES.find(([, re]) => re.test(String(text ?? ''))) ?? null;
const TIE_FACT = { captive: ['captivity', 'held captive'], committed: ['papers', 'committed, can\u2019t sign out'], ward_of_someone: ['papers', 'someone else signs for them'],
    enrolled_in_trial: ['work', 'enrolled in a trial'], kept: ['money', 'kept: someone pays for their life'], in_debt: ['money', 'in debt'], on_parole: ['papers', 'on parole'] };
const TIE_ORIGIN = { captivity: 'captivity', dependence: 'need', threat: 'threat', secrets: 'secret', desire: 'desire', care: 'love', protection: 'need', approval: 'need' };

// freedom(side): { ties: [{ kind, sort: 'held'|'circumstance'|'heart', text, from }], choice, can, thinks, wants }
// in: { stays: [{ why, choice, can, free, pos }] newest last, facts: { id: v }, origins: { kind: weight },
//   holds: [texts the other one holds over this side], dials: { d, a, t, x, g } this side's toward the other }.
export function freedomOf({ stays = [], facts = {}, origins = {}, holds = [], dials = {} } = {}) {
    const ties = [], add = (kind, text, from) => { const t = TIES.find(([k]) => k === kind); if (t && !ties.some(x => x.kind === kind)) ties.push({ kind, sort: t[2], text, from }); };
    const lastFree = stays.findLastIndex(s => s.free), story = stays.slice(lastFree + 1);
    // "the lab job and her need for his approval" is two ties: each piece is read on its own.
    for (const s of [...story].reverse()) for (const piece of s.why.split(/\s*(?:,|;|\band\b|\bplus\b)\s*/i).filter(x => x.length > 2)) { const t = tieOf(piece); add(t?.[0] ?? 'need', piece, 'story'); }
    for (const [id, [kind, text]] of Object.entries(TIE_FACT)) if (facts[id] > 0) add(kind, text, 'fact');
    // A hold the other one has (a secret, a debt) is leverage, not by itself a reason to stay: it counts only where it
    // plainly reads as one ("would tell his wife if she left").
    for (const h of holds) if (/\b(if (she|he|they) (left|leaves|goes)|leav|stay)/i.test(h)) { const t = tieOf(h); add(t?.[0] ?? 'secret', h, 'hold'); }
    for (const [o, w] of Object.entries(origins).sort((a, b) => b[1] - a[1])) if (w >= 6 && TIE_ORIGIN[o]) add(TIE_ORIGIN[o], `${o} between them`, 'reasons');
    const said = story.at(-1) ?? null;
    // 4.9.1: per person, from this person's own record only. Choosing it once says nothing about now; a release
    // starts the story again (what came before stays history); wanting to stay or go is the story's word, never dials.
    const held = ties.some(t => t.sort === 'held'), heart = ties.some(t => t.sort === 'heart');
    // Could they leave, really? The story's own word wins; else anything that holds them by force or papers says no;
    // a belief alone leaves the fact open unless nothing holds them at all.
    const can = said?.can || (held ? 'cant' : said?.thinks === 'cant' ? 'can' : ties.length && !said?.thinks ? 'can' : '');
    const thinks = said?.thinks || can;
    const choice = said?.choice || (held && heart ? 'both' : held ? 'trapped' : '');
    const wants = said?.wants || '';
    return { ties: ties.slice(0, 5), choice, can, thinks, wants, free: lastFree >= 0 && !story.length, said: { choice: said?.choice || '' } };
}

// Kinds of power. control (p): + the character holds the circumstances. pull (l): + the player is hooked on the
// character. need: each side's attachment toward the other. Returns { circumstance: 'char'|'user'|'', sway: 'char'|'user'|'',
// crossed: true when they run opposite ways (the one in charge is the one who needs) }.
export function powerKinds({ p = 0, l = 0, needC = 0, needU = 0 } = {}) {
    const circumstance = Math.abs(p) >= 15 ? (p > 0 ? 'char' : 'user') : '';
    // Sway: whoever the other one needs more. The pull meter and the gap in attachment both count.
    const s = l * 0.6 + (needU - needC) * 0.4, sway = Math.abs(s) >= 12 ? (s > 0 ? 'char' : 'user') : '';
    return { circumstance, sway, crossed: Boolean(circumstance && sway && circumstance !== sway) };
}

const CHOICE_WORD = { chose: 'chose it', trapped: 'didn\u2019t choose it', both: 'chose some of it and not the rest' };
// One person's part of the note line: "Lamb: kept by the lab job and her need for his approval, held by what he knows;
// chose some of it and not the rest; could leave but believes she can't; wants to stay and to go".
// 4.11.0 (New note test) opts.onlySaid: whether they chose it goes only where the story said so (for the player's
// character, nothing is worked out on her behalf); opts.plain: "held by held captive" reads "held captive".
export function freedomPart(name, f, opts = {}) {
    if (!f || (!f.ties.length && !f.wants)) return '';
    const by = sort => f.ties.filter(t => t.sort === sort).map(t => t.text);
    const join = (w, xs) => opts.plain && xs.every(x => x.toLowerCase().startsWith(w.split(' ')[0])) ? xs.join(' and ') : `${w} ${xs.join(' and ')}`;
    const bits = [['heart', 'kept by'], ['circumstance', 'tied by'], ['held', 'held by']].map(([s, w]) => by(s).length ? join(w, by(s).slice(0, 2)) : '').filter(Boolean);
    if (opts.onlySaid) f = { ...f, choice: f.said?.choice ?? '' };
    const can = f.can === 'can' && f.thinks === 'cant' ? 'could leave, but doesn\u2019t believe it' : f.can === 'cant' && f.thinks === 'can' ? 'believes leaving is possible, and it isn\u2019t' : f.can === 'cant' ? 'can\u2019t simply leave' : '';
    const wants = f.wants === 'both' ? 'wants to stay and to go' : f.wants === 'go' ? 'wants out' : '';
    const rest = [CHOICE_WORD[f.choice] ?? '', can, wants].filter(Boolean);
    const all = [bits.join(', '), ...rest].filter(Boolean);
    return all.length ? `${name}: ${all.join('; ')}` : '';
}
// 4.11.0 (New note test) circumstancesOnly: who holds the circumstances (the door, the money, the facility), and nothing
// when nobody does. Sway is read from both sides' attachment, so it would be a guess about the player's character.
export function powerPart(n, u, k, circumstancesOnly = false) {
    if (circumstancesOnly) return k.circumstance ? `${k.circumstance === 'char' ? n : u} holds the circumstances` : '';
    if (!k.circumstance && !k.sway) return '';
    const who = x => x === 'char' ? n : u, other = x => x === 'char' ? u : n;
    if (k.crossed) return `${who(k.circumstance)} holds the circumstances, but ${who(k.sway)} has a sway over ${other(k.sway)} the circumstances don\u2019t show, maybe more than ${who(k.sway)} knows`;
    if (k.circumstance && k.sway) return `${who(k.circumstance)} holds both the circumstances and the sway`;
    return k.circumstance ? `${who(k.circumstance)} holds the circumstances; neither has the upper hand in sway` : `${who(k.sway)} has the sway; the circumstances are even`;
}
