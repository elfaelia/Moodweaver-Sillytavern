// 4.6.0 response repertoire: each person's own ways of handling what they feel. Two people can feel almost the same
// jealousy and deal with it completely differently: one goes colder, one tightens control, one comes apart.
// It sits next to the 4.1.0 readings (how they TAKE what happened) and says what they tend to DO with the feeling.
// Code gives circumstances, never the response: the note names a few of this person's known ways and what they did
// the last time, as a lean. Any of them, none, or something new; whether the feeling shows at all is the scene's.
//
// Where the ways come from, all added together and never averaged (contradictions stay side by side):
//   traits and feelings (strong ones, value-scaled), defences, attachment, their own ways of coping (engine/stress.js),
//   and what the story has shown them do before (hidden-line `handled:`), which lets the repertoire grow and change.
// What shifts them now: who is watching, how attached they are, how strained they are.

// Ways: plain words, no pronouns, so they read for anyone. Soft and healthy ways sit beside the dark ones.
export const WAYS = {
    conceal: 'hiding it behind a composed face',
    cold: 'going colder and more formal',
    sweet: 'turning too sweet, too attentive',
    spite: 'getting back at them in small, deniable ways',
    withdraw: 'pulling away into silence, work or another room',
    control: 'tightening control: rules, questions, keeping track',
    claim: 'making a point of who belongs to whom',
    cling: 'holding on tighter and needing to be reassured',
    beg: 'pleading for reassurance or forgiveness',
    lash: 'lashing out with something cruel',
    selfdestruct: 'turning it inward: drink, risk, self-damage',
    indifferent: 'acting as if it doesn\u2019t matter at all',
    displace: 'taking it out on something or someone safer',
    distract: 'throwing themself into something else',
    rationalise: 'explaining it away with good-sounding reasons',
    compartment: 'boxing it off and carrying on as if nothing happened',
    joke: 'joking it away',
    pushaway: 'pushing them away, crude or harsh, before it gets closer',
    sabotage: 'spoiling the very thing they want',
    perform: 'putting on the face that\u2019s expected',
    breakdown: 'coming apart, sometimes in the middle of something else',
    punish: 'making them pay for it',
    project: 'accusing them of what they feel themself',
    intellectual: 'analysing it coolly instead of feeling it',
    sublimate: 'pouring it into work, craft or something they are good at',
    open: 'saying plainly what they feel',
    accept: 'letting themself have it, awkwardly or gladly',
    comfort: 'looking for comfort from someone',
};

// Situations: what they are dealing with. `ways` limits what fits (punishing someone for caring is still there, via
// idealise/devalue). From: a trigger in the player's newest message (engine/readings.js TRIGGERS) or a feeling of
// their own that just rose (its name read with `felt`).
export const SITUATIONS = {
    jealousy: { label: 'jealousy', stir: 'jealousy', trigger: 'elsewhere', felt: /jealous|envious|envy|replaced|rival|possessive/i,
        ways: ['conceal', 'cold', 'sweet', 'spite', 'withdraw', 'control', 'claim', 'cling', 'beg', 'lash', 'selfdestruct', 'indifferent', 'displace', 'joke', 'punish', 'project', 'open', 'breakdown', 'sabotage', 'intellectual'] },
    rejection: { label: 'being turned down', stir: 'the sting of being turned down', trigger: 'refused', felt: /reject|rebuff|spurn|turned down|unwanted|hurt\b/i,
        ways: ['conceal', 'cold', 'withdraw', 'beg', 'cling', 'lash', 'spite', 'indifferent', 'selfdestruct', 'rationalise', 'joke', 'punish', 'control', 'open', 'breakdown', 'sublimate', 'comfort'] },
    left: { label: 'being left', stir: 'the fear of being left', trigger: 'leaving', felt: /abandon|left behind|lonely|alone\b|deserted/i,
        ways: ['cling', 'beg', 'control', 'cold', 'indifferent', 'withdraw', 'lash', 'selfdestruct', 'distract', 'pushaway', 'sabotage', 'conceal', 'open', 'breakdown', 'comfort'] },
    cared: { label: 'being cared for', stir: 'something about being cared for', trigger: 'cared', felt: /cherished|cared for|tender(ness)? toward|loved\b|grateful/i,
        ways: ['accept', 'open', 'joke', 'cold', 'pushaway', 'sabotage', 'perform', 'cling', 'indifferent', 'conceal', 'intellectual', 'breakdown', 'sweet', 'punish'] },
    humiliation: { label: 'humiliation', stir: 'humiliation', trigger: 'mocked', felt: /humiliat|mortif|embarrass|belittled|ridicul/i,
        ways: ['conceal', 'cold', 'lash', 'punish', 'spite', 'joke', 'withdraw', 'indifferent', 'displace', 'selfdestruct', 'perform', 'breakdown', 'sublimate', 'open'] },
    defiance: { label: 'being defied', stir: 'the sense of being defied', trigger: 'defied', felt: /defied|disobeyed|undermined/i,
        ways: ['control', 'lash', 'cold', 'punish', 'rationalise', 'indifferent', 'perform', 'joke', 'spite', 'claim', 'open', 'withdraw'] },
    guilt: { label: 'guilt', felt: /guilt|ashamed|shame|remorse/i,
        ways: ['open', 'sweet', 'conceal', 'rationalise', 'selfdestruct', 'project', 'withdraw', 'beg', 'breakdown', 'distract', 'lash', 'compartment', 'sublimate', 'joke'] },
    fear: { label: 'fear', felt: /afraid|scared|fear|panick|terrif|frighten|vulnerable|exposed/i,
        ways: ['control', 'conceal', 'lash', 'cling', 'withdraw', 'joke', 'perform', 'intellectual', 'breakdown', 'distract', 'open', 'comfort', 'rationalise'] },
    anger: { label: 'anger', felt: /angry|anger|furious|fury|rage|outraged|livid|seething/i,
        ways: ['lash', 'cold', 'displace', 'punish', 'spite', 'conceal', 'sublimate', 'open', 'selfdestruct', 'withdraw', 'compartment', 'joke', 'intellectual'] },
    pressure: { label: 'pressure', stir: 'the feeling of being pressed', trigger: 'questioned', felt: /cornered|pressured|overwhelmed|trapped|strained/i,
        ways: ['control', 'conceal', 'lash', 'rationalise', 'compartment', 'joke', 'distract', 'selfdestruct', 'withdraw', 'perform', 'open', 'sublimate', 'project'] },
    betrayal: { label: 'betrayal', stir: 'a sense of betrayal', trigger: 'hidden', felt: /betray|deceived|lied to|cheated on/i,
        ways: ['cold', 'punish', 'spite', 'control', 'withdraw', 'breakdown', 'beg', 'rationalise', 'open', 'lash', 'conceal', 'indifferent'] },
};
export const SITUATION_IDS = Object.keys(SITUATIONS);
export const situationOf = text => SITUATION_IDS.find(id => SITUATIONS[id].felt.test(String(text ?? ''))) ?? null;

// Traits, feelings and psyche rows -> ways, by id. [regex on the id, { way: weight }]. A strong trait (41+) counts by
// its value; several matching rows add up, so a person who is both stoic and explosive keeps both.
const FROM = [
    [/^(cold|aloof|stoic|reserved|masking_coldness|ice_queen|cold_blooded|cold_calculator|calculating_coldness|emotionally_starved_cold|emotionless|cold_surgeon|detached_professional)$/, { cold: 1, conceal: 0.8, indifferent: 0.6 }],
    [/^(repressed|represses|keeps_up_appearances|respectability_obsessed|composed|secretive|hidden_heart|secretly_sentimental|cant_say_it)$/, { conceal: 1, compartment: 0.5, perform: 0.4 }],
    [/^(withdrawn|avoidant|avoidant_attachment|avoidant_personality|introverted|lone_wolf|sim_loner|emotionally_unavailable|hyper_independent|touch_averse)$/, { withdraw: 1, cold: 0.5, indifferent: 0.5, pushaway: 0.4 }],
    [/^(clingy|needy_for_touch|dependent|anxious_attachment|abandonment_issues|attached_to_potential|obsessive_lover|people_pleaser)$/, { cling: 1, beg: 0.7, sweet: 0.5 }],
    [/^(abandonment_dread|fearful_avoidant|preemptive_betrayal|self_sabotage|sim_commitment_issues)$/, { pushaway: 1, sabotage: 0.9, cling: 0.4, withdraw: 0.4 }],
    [/^(controlling|control_freak|possessive|possessive_nature|domestic_tyrant|isolator|petty_tyrant|paternalistic_control|smother_mother|collector|captor|devoted_captor|god_complexed)$/, { control: 1, claim: 0.7, punish: 0.3 }],
    [/^(jealous|jealous_nature|crazy_jealous|sim_jealous|yandere|romantic_stalker|stalker|fixated)$/, { control: 0.6, claim: 0.7, spite: 0.4, cling: 0.4, lash: 0.3 }],
    [/^(vindictive|vengeful|spiteful|petty_by_nature|running_on_spite|emotional_scorekeeping|eye_for_an_eye|withholding|shit_stirrer)$/, { spite: 1, punish: 0.8, cold: 0.3 }],
    [/^(cruel|sadistic_glee|calculating_cruelty|clinical_cruelty|possessive_cruelty|cruelty_as_intimacy|soft_spoken_sadist|sadistic_personality|pragmatic_cruelty|contempt_for_weakness|torturer)$/, { punish: 1, lash: 0.6, control: 0.4 }],
    [/^(volatile|hot_headed|explosive_rage|explosive_personality|temper_tantrum|violent|unhinged_nature|unpredictable|axe_crazy|sim_erratic|feral)$/, { lash: 1, breakdown: 0.4, displace: 0.4 }],
    [/^(self_destructive|reckless|death_wish|live_fast|addictive_personality|alcoholic|substance_abuser|thrill_seeker|burnout|self_directed_rage)$/, { selfdestruct: 1, lash: 0.3 }],
    [/^(prideful|arrogant|narcissistic|vain|entitled|snobbish|elitist|status_obsessed|covert_narcissist|vulnerable_narcissist)$/, { indifferent: 0.7, cold: 0.6, punish: 0.5, rationalise: 0.4, perform: 0.3 }],
    [/^(sarcastic|wry|deadpan|jester_role|sim_goofball|morbid_humour|roaster|self_deprecating|jokes_it_away|deflecting|good_sport|lovable_weirdo|trickster|gremlin)$/, { joke: 1, conceal: 0.3 }],
    [/^(crude|vulgar|crass|trashy|sleazy|politically_incorrect|insensitive|blunt)$/, { pushaway: 0.7, joke: 0.4, lash: 0.3 }],
    [/^(workaholic|perfectionist|ambitious|ruthless_ambition|disciplined|methodical|fastidious|sublimation|tortured_artist|mad_scientist|mad_artist|auteur|amoral_artist|research_absolutism)$/, { sublimate: 1, distract: 0.6, compartment: 0.3 }],
    [/^(logical|genius|clinical|intellectualising|pedantic|overexplainer|therapy_speak|cold_reader|genius_jerk)$/, { intellectual: 1, rationalise: 0.5 }],
    [/^(self_justifying|rationalises|believes_own_lies|moral_disengagement|hypocritical|ends_justify_means)$/, { rationalise: 1, project: 0.3 }],
    [/^(compartmentalising|compartmentalised_violence|mask_of_sanity|professional|company_man|grey_flannel_suit|complicit_functionary)$/, { compartment: 1, perform: 0.5, conceal: 0.4 }],
    [/^(manipulator|two_faced|social_chameleon|deceitful|compulsive_liar|charming_rogue|charming_predator|con_artist|love_bomber|suave|puppet_master|svengali|gaslighter|femme_fatale|black_widow)$/, { perform: 1, sweet: 0.5, sabotage: 0.3, project: 0.3 }],
    [/^(honest|sincere|straightforward|earnest|emotionally_intelligent|secure_attachment|mature)$/, { open: 1, accept: 0.6, comfort: 0.3 }],
    [/^(kind_hearted|warm_nature|empathetic|soft_hearted|nurturing|gentle|forgiving_nature|sunshine|hopeless_romantic)$/, { accept: 0.8, open: 0.5, comfort: 0.6, sweet: 0.3 }],
    [/^(sensitive|moody|emotional|sim_over_emotional|sim_dramatic|melodrama|worrier|self_doubting|insecure)$/, { breakdown: 1, cling: 0.4, withdraw: 0.3 }],
    [/^(projecting|paranoid_personality|suspicious_nature|suspicious)$/, { project: 1, control: 0.3, cold: 0.3 }],
    [/^(displacement)$/, { displace: 1.3 }],
    [/^(acting_out)$/, { lash: 0.8, selfdestruct: 0.8 }],
    [/^(reaction_formation)$/, { sweet: 1.1, indifferent: 0.5 }],
    [/^(idealise_devalue)$/, { punish: 0.8, sweet: 0.6, cold: 0.5 }],
    [/^(undoing_fixation)$/, { sweet: 0.8, open: 0.5, beg: 0.4 }],
    [/^(identifies_with_aggressor)$/, { control: 0.9, perform: 0.5, punish: 0.4 }],
    [/^(submissive|service_submissive|good_girl|good_victim|devoted_secretary|perfect_wife|dutiful)$/, { perform: 0.7, sweet: 0.6, beg: 0.4, conceal: 0.4 }],
    [/^(dominant|princess_dominance|enforcer|mob_boss|handler|handler_role|cult_leader|programme_director)$/, { control: 0.8, claim: 0.5, cold: 0.3 }],
];
// Their own ways of coping (engine/stress.js COPE rows, by base id) -> a way.
const COPE_WAY = { exercise: 'distract', art: 'sublimate', music: 'sublimate', photography: 'sublimate', writing: 'sublimate', reading: 'distract',
    talk: 'open', crying: 'breakdown', sleep: 'withdraw', outdoors: 'withdraw', animals: 'comfort', meditation: 'compartment', faith: 'comfort',
    routine: 'compartment', hands: 'distract', cooking: 'distract', humour: 'joke', sex: 'comfort', flirting: 'perform', partying: 'distract',
    work: 'sublimate', distraction: 'distract', cleaning: 'distract', planning: 'control', alone: 'withdraw', control: 'control', caring: 'sweet',
    deflecting: 'joke', appearances: 'perform', comfort_food: 'comfort', driving: 'withdraw', penance: 'selfdestruct', drink: 'selfdestruct',
    drugs: 'selfdestruct', smoke: 'distract', avoidance: 'withdraw', numbing: 'indifferent', fight: 'lash', lashing: 'lash', cruelty: 'punish',
    revenge: 'spite', reckless: 'selfdestruct', stealing: 'selfdestruct', gambling: 'selfdestruct', spending: 'distract', bingeing: 'selfdestruct', self_harm: 'selfdestruct' };

// What the story showed them do (hidden-line `handled:`), read into a way. Anything that doesn't fit one is kept as
// its own words, so "punished her, crying while he did it" stays exactly that.
const DID = [
    ['breakdown', /\b(cri(ed|es)|cry(ing)?|tears|sobb|broke down|came apart|fell apart|shook)\b/i],
    ['beg', /\b(begg|plead)/i],
    ['cling', /\b(clung|cling|held on|wouldn'?t let go|needed (to hear|reassurance))/i],
    ['punish', /\b(punish|made (her|him|them) pay|took (it )?out on (her|him|them))/i],
    ['lash', /\b(lash|snapp?|shout|yell|struck|hit|slapp|threw|smash|cruel|sneer)/i],
    ['claim', /\b(claim|mine\b|marked|showed (her|him|them) off|staked)/i],
    ['control', /\b(control|forbad|forbid|locked|rules?\b|checked|interrogat|watched (her|him|them)|kept track|ordered)/i],
    ['cold', /\b(cold|colder|icy|distant|formal|curt|clipped)/i],
    ['spite', /\b(spite|petty|needl|got (back|even))/i],
    ['selfdestruct', /\b(drank|drunk|drink|bottle|pills|reckless|cut (him|her|them)self|hurt (him|her|them)self)/i],
    ['displace', /\b(kicked|took it out on|snapped at (the|a|his|her) )/i],
    ['withdraw', /\b(withdr|retreat|silen|went quiet|left the room|walked out|shut (him|her|them)self|avoided)/i],
    ['indifferent', /\b(shrugg|didn'?t care|as if it didn'?t matter|indifferen|unbothered)/i],
    ['sweet', /\b(sweet|doting|too attentive|overly (kind|nice)|charm(ed|ing) (her|him|them))/i],
    ['joke', /\b(jok|quip|laughed it off|made light)/i],
    ['pushaway', /\b(push(ed)? (her|him|them) away|drove (her|him|them) off|crude|crass|vulgar)/i],
    ['sabotage', /\b(sabotag|ruined|spoil)/i],
    ['rationalise', /\b(rationali[sz]|explained it away|told (him|her|them)self|excuse)/i],
    ['intellectual', /\b(analy[sz]|clinical|diagnos)/i],
    ['sublimate', /\b(work(ed)?\b|lab|study|paint|wrote|research|scrubb|clean)/i],
    ['distract', /\b(busied|distract|threw (him|her|them)self into)/i],
    ['compartment', /\b(carried on|as if nothing|boxed|compartment)/i],
    ['perform', /\b(smiled through|put on|perform|played (the|his|her) part|pretended)/i],
    ['conceal', /\b(hid(e|ing)?\b|mask|composed|swallowed it|kept it (in|down)|calm face|said nothing)/i],
    ['project', /\b(accused|blamed (her|him|them))/i],
    ['open', /\b(admitted|confess|told (her|him|them) (how|what|that)|said (how|what) (he|she|they) felt|apologi)/i],
    ['accept', /\b(accepted|let (her|him|them) (hold|stay|help|care)|leaned into|let (him|her|them)self)/i],
    ['comfort', /\b(sought comfort|went to (her|him|them) for|reached for)/i],
];
export const wayOfText = text => DID.find(([, re]) => re.test(String(text ?? '')))?.[0] ?? null;

// handled raw items -> [{ who, situation, felt, did, way }]. "Easterman: jealousy -> went cold, scrubbed the floor".
export function handledOf(items) {
    return (items ?? []).map(x => {
        const m = String(x.rest ?? '').match(/^(.{2,40}?)\s*(?:->|\u2192|=>|:)\s*(.{2,140})$/);
        if (!m) return null;
        const felt = m[1].trim(), did = m[2].trim().replace(/\.$/, ''), situation = situationOf(felt);
        return situation ? { who: x.who, situation, felt, did, way: wayOfText(did) } : null;
    }).filter(Boolean).slice(0, 2);
}

const STRONG = 41, LEARN_HALF = 40, LEARN_CAP = 1.6;
// ways(moods, opts): every way this person has for one situation, weighed: [{ id, text, weight, from: [labels] }].
// moods: { id: value } traits and feelings. opts: { copes: [cope base ids], seen: [{ way, did, age }], label: id -> label,
//   watched: bool, attached: 0-100, strain: 0-100 }.
export function waysFor(situation, moods = {}, opts = {}) {
    const s = SITUATIONS[situation]; if (!s) return [];
    const fits = new Set(s.ways), out = new Map(), add = (id, w, from) => {
        if (!fits.has(id) || !(w > 0)) return;
        const x = out.get(id) ?? { id, text: WAYS[id], weight: 0, from: [] };
        x.weight += w; if (from && !x.from.includes(from)) x.from.push(from); out.set(id, x);
    };
    for (const [id, v] of Object.entries(moods)) {
        if (!(v >= STRONG)) continue;
        for (const [re, map] of FROM) if (re.test(id)) for (const [way, w] of Object.entries(map)) add(way, w * v / 100, opts.label?.(id) ?? id);
    }
    for (const c of opts.copes ?? []) if (COPE_WAY[c]) add(COPE_WAY[c], 0.5, 'their way of coping');
    // What the story showed: recent counts most, never past a cap, so one habit can't swallow the rest.
    const learned = {};
    for (const x of opts.seen ?? []) if (x.way) learned[x.way] = Math.min(LEARN_CAP, (learned[x.way] ?? 0) + 0.9 * 0.5 ** ((x.age ?? 0) / LEARN_HALF));
    for (const [id, w] of Object.entries(learned)) add(id, w, 'done before');
    // Context: who is watching, how attached, how strained. Shifts, never switches off.
    const mul = {};
    const times = (ids, f) => { for (const id of ids) mul[id] = (mul[id] ?? 1) * f; };
    if (opts.watched) { times(['conceal', 'perform', 'cold', 'indifferent', 'joke'], 1.5); times(['breakdown', 'beg', 'open', 'cling'], 0.5); }
    if ((opts.attached ?? 0) >= 60) { times(['breakdown', 'beg', 'cling', 'sweet', 'open'], 1.3); times(['indifferent'], 0.7); }
    if ((opts.strain ?? 0) >= 67) { times(['lash', 'selfdestruct', 'breakdown'], 1.4); times(['open', 'accept', 'intellectual'], 0.7); }
    for (const x of out.values()) x.weight = Math.round(x.weight * (mul[x.id] ?? 1) * 100) / 100;
    return [...out.values()].sort((a, b) => b.weight - a.weight);
}

// The note's line. Three ways at most, the order turning reply to reply among the strongest so the first-named one
// isn't always the same; the last time the story showed it, when there was one. Nothing when nothing is strong enough.
export const WAY_MIN = 0.6;
// from: 'trigger' (something the other one just did) or 'feeling' (their own feeling that just rose).
export function repertoireLine(n, u, situation, ways, last = null, turn = 0, from = 'trigger') {
    const s = SITUATIONS[situation]; if (!s) return '';
    const strong = ways.filter(w => w.weight >= WAY_MIN).slice(0, 4); if (!strong.length && !last) return '';
    const at = strong.length > 1 ? turn % Math.min(strong.length, 3) : 0, pick = [...strong.slice(at), ...strong.slice(0, at)].slice(0, 3).map(w => w.text);
    const list = pick.length > 1 ? `${pick.slice(0, -1).join('; ')}; or ${pick.at(-1)}` : pick[0] ?? '';
    const before = last ? `${list ? ' ' : ''}Last time it came up (${last.ago} ${last.ago === 1 ? 'reply' : 'replies'} ago), ${n} ${last.did}.` : '';
    return `${s.trigger && from === 'trigger' ? `If what ${u} just did stirs ${s.stir} in ${n}: ` : ''}${n}'s own ways with ${s.label}, from who ${n} is${last ? ' and what came before' : ''}: ${list ? `${list}.` : ''}${before} Any of these, a mix, or something new; whether it shows at all is the moment's.`;
}
