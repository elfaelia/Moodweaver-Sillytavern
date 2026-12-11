// Stress and breaking points (1.79), after Crusader Kings III's stress: acting against what someone believes or
// who they are, and strain they can't control, builds stress; at each level they cope the way that person would
// (drink, work, control, prayer, cruelty, withdrawal); past what they can hold, they break once, in character,
// and come down from it. Everything is read back from the hidden lines still in the chat, oldest first, so
// swiping or deleting a reply takes its stress with it. Data and pure functions; app/replies.js feeds them.
import { clamp, pt } from './util.js';
import { BY_ID } from '../data/catalogue.js';


// Levels: 0\u201333 nothing is sent, then three levels, each with its own word.
export const STRESS_LEVELS = [[90, 3, 'at breaking point'], [67, 2, 'badly strained'], [34, 1, 'under strain'], [0, 0, 'steady']];
export const stressLevel = v => STRESS_LEVELS.find(([min]) => v >= min);
// After a break, stress falls to this and no new break comes for BREAK_REST replies. 2.0.65: like The Sims 2, the
// break itself lets it out: they come out the other side mostly emptied of it (was 45).
const AFTER_BREAK = 12, BREAK_REST = 6;
// Moodweaver 5: where the edge starts (75; 60 when two or more needs are critical).
const TIP_LO = 75;
// 2.3.3: what a reply with nothing in it lets out (was 1, which kept everyday stress pinned at zero).
const REST = 0.5;

// Feelings that rise under strain, and ones that let it out. Per reply, at most +6 and \u22124 from feelings.
const STRAIN_FAMILIES = new Set(['scared', 'sad', 'angry']);
const STRAIN_HARD = new Set(['guilty', 'guilt_sick', 'ashamed', 'self_directed_rage', 'trapped', 'cornered', 'losing_control', 'overwhelmed', 'humiliated_rage',
    'status_panic', 'fear_of_being_found_out', 'helpless', 'despairing', 'spiralling', 'catastrophising', 'nervous_wreck', 'quietly_breaking', 'pent_up', 'frustrated']);
const RELIEF_FAMILIES = new Set(['calm', 'happy', 'closeness']);
const RELIEF_HARD = new Set(['sated', 'relieved', 'at_ease_with_them', 'feels_safe', 'content', 'afterglow', 'peaceful']);
// How fast stress builds for this person: high-strung people take it harder, steady ones shrug more off.
const FASTER = ['anxious', 'hysteria', 'neurasthenia', 'borderline', 'ocd', 'perfectionist', 'uptight', 'volatile', 'sensitive', 'insomniac', 'paranoid_personality', 'traumatised', 'people_pleaser', 'obsessive_personality'];
const SLOWER = ['stoic', 'unflappable', 'cold_blooded', 'resilient', 'psychopathic', 'sociopathic'];
const on = (st, id) => (st?.moods?.[id] ?? 0) > 0;
export function stressRate(st) {
    const fast = FASTER.filter(id => on(st, id)).length, slow = SLOWER.filter(id => on(st, id)).length;
    return clamp(1 + 0.2 * fast - 0.25 * slow, 0.5, 1.6);
}

// 2.0.62: what comes easy to someone isn't strain. Keeping a secret doesn't weigh on a secretive person or a good liar,
// a killer doesn't sweat the violence, a psychopath feels no guilt. Each row: [what, traits or moods (41+ or starred),
// skills (5+), feelings that then don't count as strain, secrets: true when keeping secrets is part of it].
export const EASY = [
    ['keeping secrets, lying and hiding things', ['secretive', 'deceitful', 'compulsive_liar', 'two_faced', 'manipulator', 'con_artist', 'cunning', 'mask_of_sanity', 'believes_own_lies', 'cold_calculator', 'drug_dealer'],
        ['lying', 'masking_emotions'], ['fear_of_being_found_out', 'lying', 'hiding_evidence', 'false_persona', 'covering_for_them', 'plausible_deniability', 'confessing_to_no_one'], true],
    ['violence and hurting people', ['cold_blooded', 'pragmatic_villain', 'serial_killer', 'vigilante_killer', 'yuppie_killer', 'soft_spoken_sadist', 'sadistic_personality', 'psychopathic', 'sociopathic', 'violent'],
        ['violence', 'knife_fighting'], []],
    ['guilt and shame over what they do to others', ['psychopathic', 'sociopathic', 'sociopathic_label', 'sexual_psychopath', 'cold_blooded', 'mask_of_sanity', 'serial_killer', 'yuppie_killer', 'pragmatic_villain'], [], ['guilty', 'guilt_sick', 'ashamed']],
    ['using and manipulating people', ['manipulator', 'con_artist', 'cold_calculator', 'cold_reader', 'two_faced'], [], []],
    ['casual sex and flirting with others', ['womaniser', 'slutty'], [], []],
    ['ruthless choices to get ahead', ['ruthless_ambition', 'cold_calculator', 'pragmatic_villain'], [], []],
    ['control and keeping people in line', ['controlling', 'dominant'], [], []],
];
// The rows that fit this person: { what: [...], feelings: Set, secrets }.
const EASY_KEYS = ['secrets', 'violence', 'guilt', 'manipulation', 'casual', 'ruthless', 'control'];
export function easyFor(st) {
    const core = new Set(st?.core ?? []), has = id => (st?.moods?.[id] ?? 0) >= 41 || (core.has(id) && (st?.moods?.[id] ?? 0) > 0);
    const skill = id => (Number(st?.skills?.[id]) || 0) >= 5, rows = EASY.filter(([, t, k]) => t.some(has) || k.some(skill));
    return { what: rows.map(r => r[0]), feelings: new Set(rows.flatMap(r => r[3])), secrets: rows.some(r => r[4]), keys: new Set(rows.map(r => EASY_KEYS[EASY.indexOf(r)])) };
}

// Crimes weigh on stress (2.0.65), by who someone is. A crime adds strain on the reply it happens, more for worse
// kinds; each thing about it that comes easy to them (violence, no guilt, ruthlessness, lying...) takes most of that
// away, so a cold killer barely feels it and a soft-hearted accomplice-turned-killer does. A conscience makes it
// heavier. Heat then sits on them every reply while it's real, unless hiding things comes naturally.
const CRIME_EASY = { murder: ['violence', 'guilt'], kidnapping: ['violence', 'control', 'guilt'], experiment: ['guilt', 'ruthless', 'violence'], arson: ['violence', 'ruthless'],
    disposal: ['violence', 'guilt'], assault: ['violence'], blackmail: ['manipulation', 'secrets'], fraud: ['manipulation', 'ruthless', 'secrets'], drugs: ['ruthless', 'secrets'], theft: ['secrets', 'ruthless'] };
const CONSCIENCE = ['soft_hearted', 'devout', 'puritanical', 'sensitive', 'people_pleaser', 'empathetic', 'principled'];
// view (2.0.67, engine/crimes.js crimeView): Worth it leaves a third of it, Sees nothing wrong none.
export function crimeStrain(kind, weight, st, easy = easyFor(st), view = 'guilty') {
    if (view === 'fine') return 0;
    const hits = (CRIME_EASY[kind] ?? []).filter(k => easy.keys.has(k)).length, base = weight >= 30 ? 10 : weight >= 15 ? 6 : 3;
    const heavy = view === 'worth' ? 0.3 : CONSCIENCE.some(id => (st?.moods?.[id] ?? 0) >= 41) ? 1.5 : 1;
    return Math.round(base * [1, 0.4, 0.15, 0][Math.min(hits, 3)] * heavy);
}
export const heatStrain = (level, easy) => Math.max(0, (level >= 3 ? 2 : level >= 2 ? 1 : level >= 1 ? 0.5 : 0) - (easy.secrets ? 1 : 0));

// Ways of coping (2.0.3): up to six (2.0.6) picked per person on the Stress card, or the one their traits suggest.
// When a reply shows them coping their own way, stress comes down (less each time in a row), and that act is
// never counted as strain. [id, label, how it shows, traits that suggest it].
// 2.0.62: some ways can be healthy for one person and unhealthy for another (art for one photographer is how they
// breathe, for another a way to own and control people). A row's alts give the other versions, each with its own way
// it shows; they're picked under that heading as "id:kind" and ease stress like that kind. One version per way.
// [id, label, kind, how, traits that suggest it, { other kind: how }].
const COPE_ROWS = [
    // Healthier: ease it a little each time, and keep working.
    ['exercise', 'Exercise', 'h', 'runs, lifts or trains until the body is too tired to think', ['disciplined'],
        { u: 'trains through pain and injury, punishing the body until there\u2019s nothing left to feel' }],
    ['art', 'Drawing or painting', 'h', 'loses themself in drawing or painting', ['artistic'],
        { u: 'pours it into dark, obsessive work for hours, and treats people as material for it' }],
    ['music', 'Music', 'h', 'plays, sings or listens until it settles', ['creative'],
        { u: 'plays the same songs on a loop for hours, sinking further into the feeling instead of out of it' }],
    ['photography', 'Photography', 'h', 'takes pictures of whatever is around until the world feels manageable', [],
        { u: 'photographs people to own the moment and control how they\u2019re seen, more fixated the worse it gets' }],
    ['writing', 'Writing it down', 'h', 'writes it out in a journal or letters never sent', [],
        { u: 'writes the same spiral over and over, picking at it until it hurts more' }],
    ['reading', 'Reading', 'h', 'disappears into a book until the world is far away', ['bookish']],
    ['talk', 'Talking it out', 'h', 'talks to someone they trust until it eases', ['open', 'extroverted']],
    ['crying', 'Crying it out', 'h', 'lets it out in tears somewhere private, then breathes again', ['sensitive']],
    ['sleep', 'Sleep', 'h', 'sleeps it off', [], { u: 'sleeps for most of the day to avoid being awake' }],
    ['outdoors', 'Walks and fresh air', 'h', 'walks for miles or sits outside until it settles', []],
    ['animals', 'Animals', 'h', 'spends time with an animal, a pet or a horse, until it settles', []],
    ['meditation', 'Breathing and stillness', 'h', 'sits still and breathes, slow, until it passes', []],
    ['faith', 'Faith', 'h', 'prays or sits somewhere quiet and holy until it settles', ['spiritual']],
    ['routine', 'Routine', 'h', 'leans on routine: the same small tasks, done properly, one after another', [],
        { u: 'needs rituals done exactly right, and starts again from the top if one goes wrong' }],
    ['hands', 'Working with their hands', 'h', 'fixes, cleans, cooks or builds something until their hands are steady', []],
    ['cooking', 'Cooking or baking', 'h', 'cooks or bakes something slow, for themself or someone else', [],
        { m: 'cooks far too much for everyone and won\u2019t sit down to eat it' }],
    ['humour', 'Humour', 'h', 'finds the joke in it and shares it', ['funny', 'witty']],
    // Middling: work well enough, but lean on them too hard and they cost something.
    ['sex', 'Sex', 'm', 'goes looking for sex or someone\u2019s attention to feel in charge again', ['womaniser', 'sim_flirty'],
        { h: 'reaches for closeness and sex with someone they trust, and comes back steadier', u: 'uses sex to disappear: with strangers or too much, and feels emptier after' }],
    ['flirting', 'Flirting', 'm', 'flirts with whoever is near to feel wanted again', []],
    ['partying', 'Going out', 'm', 'goes out and loses themself in a crowd, music and noise', [],
        { u: 'parties for days, chasing the next night so this one never has to end' }],
    ['work', 'Work', 'm', 'buries themself in work and stays late', ['workaholic'],
        { u: 'works until they collapse, and treats rest as failure' }],
    ['distraction', 'Distraction', 'm', 'keeps busy with anything but the problem: TV, games, errands, noise', []],
    ['cleaning', 'Cleaning', 'm', 'cleans and tidies until everything is in its place', [],
        { u: 'scrubs and orders compulsively, and can\u2019t stop until it\u2019s perfect' }],
    ['planning', 'Lists and plans', 'm', 'makes lists and plans for everything that could happen', []],
    ['alone', 'Withdrawing', 'm', 'disappears for hours and comes back quieter', ['lone_wolf', 'withdrawn', 'introverted'],
        { u: 'cuts everyone off for days and lets calls ring out' }],
    ['control', 'Control', 'm', 'tightens control: rules, order, routine and people put where they belong', ['controlling', 'perfectionist', 'ocd', 'uptight', 'stiff'],
        { u: 'controls everything and everyone around them, harder the more it slips' }],
    ['caring', 'Looking after others', 'm', 'fusses over everyone else so they don\u2019t have to look at themself', ['soft_hearted', 'caretaker', 'people_pleaser'],
        { u: 'lives for someone else\u2019s needs until nothing of their own is left' }],
    ['deflecting', 'Joking it away', 'm', 'jokes it away, louder the worse it gets', []],
    ['appearances', 'Keeping up appearances', 'm', 'polishes the surface until nothing is allowed to show', ['keeps_up_appearances', 'repressed']],
    ['comfort_food', 'Comfort eating', 'm', 'eats something rich and sweet, more than they meant to', []],
    ['driving', 'Driving', 'm', 'drives fast with nowhere to go', [], { u: 'drives far too fast or drunk, daring the road to do something' }],
    ['penance', 'Penance', 'm', 'prays harder, judges harder, and punishes their own wanting', ['devout', 'puritanical', 'fanatic']],
    // Unhealthy: ease it fast, then cost them: it comes back worse once it wears off.
    ['drink', 'Drinking', 'u', 'drinks more than usual, and earlier in the day', ['alcoholic'], { m: 'has a drink or two to take the edge off, and stops there' }],
    ['drugs', 'Substance abuse', 'u', 'uses to take the edge off', ['substance_abuser', 'addictive_personality']],
    ['smoke', 'Smoking', 'u', 'chain-smokes and paces', ['smoker'], { m: 'steps outside for a cigarette and a minute alone' }],
    ['avoidance', 'Avoidance', 'u', 'won\u2019t think about it, talk about it or go near anything that touches it', ['avoidant_attachment', 'in_denial']],
    ['numbing', 'Shutting down', 'u', 'goes numb and far away, and lets things happen around them', ['dissociative']],
    ['fight', 'Fighting', 'u', 'picks a fight or hits something until it\u2019s out of them', ['hot_headed', 'volatile', 'violent', 'explosive_rage'],
        { m: 'hits a heavy bag or sparring partner until it\u2019s out of them' }],
    ['lashing', 'Lashing out', 'u', 'snaps at whoever is closest and says the cruel thing first', ['bitter', 'spiteful']],
    ['cruelty', 'Cruelty', 'u', 'takes it out on someone who can\u2019t fight back, and feels calmer after', ['sadistic_personality', 'psychopathic', 'sociopathic']],
    ['revenge', 'Getting even', 'u', 'plots how to get even, and feels better only once someone pays', ['vengeful', 'spiteful']],
    ['reckless', 'Reckless thrills', 'u', 'does something reckless just to feel something else', ['death_wish', 'thrill_seeker']],
    ['stealing', 'Stealing', 'u', 'steals small things for the rush and the sense of getting away with it', []],
    ['gambling', 'Gambling', 'u', 'bets money they can\u2019t lose, chasing the rush', ['gambling_compulsion']],
    ['spending', 'Spending', 'u', 'spends money they shouldn\u2019t on things they don\u2019t need', ['materialistic'], { m: 'buys themself something small and nice' }],
    ['bingeing', 'Bingeing or starving', 'u', 'eats until they feel sick, or nothing at all', ['binge_eater', 'bulimic', 'anorexic']],
    ['self_harm', 'Hurting themself', 'u', 'hurts themself where nobody will see, to feel something they can control', []],
];
export const COPE_KIND = { h: 'healthy', m: 'middling', u: 'unhealthy' };
export const COPES = COPE_ROWS.flatMap(([id, label, kind, how, traits, alts = {}]) => [{ id, label, kind, how, traits, base: id },
    ...Object.entries(alts).map(([k, h]) => ({ id: `${id}:${k}`, label, kind: k, how: h, traits: [], base: id, alt: true }))]);
export const COPE_BY = Object.fromEntries(COPES.map(c => [c.id, c]));
// A way's name with which version it is, when it isn't the usual one ("Photography (unhealthy)").
export const copeName = id => { const c = COPE_BY[id]; return c ? `${c.label}${c.alt ? ` (${COPE_KIND[c.kind]})` : ''}` : ''; };
// Up to six picked (2.0.6). All of them go as short names on the hidden line every reply; the full "how" goes only
// while stress shows, and then three at most: the ones not used last first, taking turns reply to reply.
export const COPE_MAX = 6, COPE_SENT = 3;
const COPE_DEFAULT = 'is short with everyone, sleeps badly and loses the thread of things';
// 5.1.9: ways of coping that fit a Mind row. Shown as suggestions on the coping picker (never picked for anyone), and
// used for the fallback way when no trait suggests one. Only rows at 41 or more count.
const MIND_COPES = {
    ocd: 'cleaning routine control', obsessive_personality: 'routine planning work control', autistic: 'routine music reading alone',
    adhd: 'exercise distraction driving reckless', sensory_seeking: 'exercise music driving sex', sensory_avoidant: 'alone reading sleep',
    stimmer: 'hands music', alexithymic: 'exercise work numbing', depressed: 'sleep avoidance comfort_food numbing', dysthymia: 'sleep comfort_food work',
    bipolar: 'spending partying reckless sex', cyclothymic: 'partying spending art', general_anxiety: 'planning cleaning routine smoke',
    panic_attacks: 'avoidance routine meditation', social_anxiety: 'alone drink avoidance', agoraphobic: 'alone reading cooking', insomniac: 'work smoke reading',
    catastrophiser: 'planning control', hypochondriac: 'routine planning', pmdd: 'comfort_food sleep', postpartum_depression: 'sleep crying', picks_and_pulls: 'hands',
    narcissistic: 'appearances flirting cruelty', grandiose_narcissist: 'appearances spending flirting', covert_narcissist: 'appearances deflecting revenge',
    high_functioning_narcissist: 'work appearances control', malignant_narcissism: 'cruelty revenge control', communal_narcissist: 'caring appearances',
    histrionic: 'flirting partying appearances crying', borderline: 'reckless sex lashing bingeing self_harm', paranoid_personality: 'control alone planning',
    schizoid: 'alone reading outdoors', schizotypal: 'alone writing', avoidant_personality: 'alone avoidance reading', dependent_personality: 'caring talk comfort_food',
    self_defeating: 'penance drink self_harm', kleptomania: 'stealing', sex_compulsion: 'sex', limerence: 'writing music', maladaptive_daydreaming: 'writing reading music',
    body_dysmorphia: 'appearances exercise', traumatised: 'avoidance numbing routine drink', ptsd: 'drink numbing avoidance routine', complex_ptsd: 'numbing control alone',
    survivors_guilt: 'penance work', complicated_grief: 'drink crying writing', learned_helplessness: 'sleep avoidance', survival_habits: 'planning stealing',
    hypervigilant: 'control planning', fawns: 'caring', freezes: 'avoidance alone', shell_shocked: 'drink smoke work', battle_fatigue: 'drink smoke work',
    anxious_attachment: 'talk caring flirting', abandonment_dread: 'caring control', fearful_avoidant: 'alone sex', secure_attachment: 'talk exercise',
    projecting: 'lashing', displacement: 'lashing fight', intellectualising: 'reading work planning', compartmentalising: 'work routine',
    sublimation: 'art writing music work', rationalises: 'work', represses: 'work cleaning numbing', jokes_it_away: 'humour deflecting',
    acting_out: 'reckless fight partying', reaction_formation: 'caring', idealise_devalue: 'lashing sex', undoing_fixation: 'cleaning penance',
    god_complexed: 'work control', martyr_complex: 'caring penance', saviour_complex: 'caring', hero_complex: 'caring reckless', florence_nightingale_effect: 'caring',
    superiority_complex: 'appearances', inferiority_complex: 'work exercise fight', napoleon_complex: 'fight work exercise', impostor_feelings: 'work planning',
    don_juan_complex: 'flirting sex', peter_pan_complex: 'partying reckless', icarus_complex: 'reckless driving', adonis_complex: 'exercise appearances',
    diogenes_complex: 'alone', nice_guy_complex: 'caring', victim_complex: 'crying talk', id_driven: 'sex drink bingeing', superego_ridden: 'penance routine faith',
    death_drive: 'reckless drugs self_harm', oral_fixation: 'smoke comfort_food drink', anal_retentive: 'cleaning control', character_armour: 'work exercise',
    counterphobic: 'reckless fight', moves_toward: 'caring', moves_against: 'fight control', moves_away: 'alone',
    psychologically_aware: 'talk writing', self_aware: 'talk writing', emotionally_intelligent: 'talk', healing: 'talk outdoors meditation',
    good_boundaries: 'alone exercise', kind_to_self: 'sleep outdoors meditation', mature_humour: 'humour', grew_from_it: 'talk',
    melancholia: 'sleep drink', neurasthenia: 'sleep outdoors', hysteria: 'crying', nervous_breakdown: 'sleep', monomania: 'work',
    passive_aggressive_old: 'deflecting', explosive_personality: 'lashing fight', delusional: 'alone writing', schizophrenic: 'alone writing',
    hears_voices: 'alone music', grandiose_delusion: 'spending', persecutory_delusion: 'control alone',
};
// cope id -> the Mind rows (ids) that suggest it, strongest first.
export function mindCopes(st) {
    const out = {}, rows = Object.entries(MIND_COPES).map(([id, ways]) => [id, st?.moods?.[id] ?? 0, ways]).filter(([, v]) => v >= 41).sort((a, b) => b[1] - a[1]);
    for (const [id, , ways] of rows) for (const c of ways.split(' ')) if (COPE_BY[c]) (out[c] ??= []).push(id);
    return out;
}
// The ways that count for this person: their picks, else the one their strongest matching trait suggests.
export function copesOf(st) {
    const picked = (Array.isArray(st?.copes) ? st.copes : []).filter(id => COPE_BY[id]).slice(0, COPE_MAX);
    if (picked.length) return { ids: picked, auto: false };
    // 3.6.1: 'none' means every way was tapped off, so the one from their traits stays off too.
    if (Array.isArray(st?.copes) && st.copes.includes('none')) return { ids: [], auto: false };
    let best = null, bestV = 0;
    for (const c of COPES) if (!c.alt) for (const id of c.traits) { const v = st?.moods?.[id] ?? 0; if (v > bestV) { best = c.id; bestV = v; } }
    if (!best) best = Object.keys(mindCopes(st))[0] ?? null;
    return { ids: best ? [best] : [], auto: true };
}
// swap: ways that have slipped into their unhealthy version (2.0.65), picked id -> the version that now shows.
export function copingOf(st, last = '', turn = 0, swap = {}) {
    const { ids } = copesOf(st);
    if (!ids.length) return COPE_DEFAULT;
    const fresh = ids.filter(id => id !== last), at = fresh.length ? turn % fresh.length : 0;
    const order = [...fresh.slice(at), ...fresh.slice(0, at), ...ids.filter(id => id === last)];
    return order.slice(0, COPE_SENT).map(id => COPE_BY[swap[id] ?? id].how).join('; or ');
}
export const copeLabels = st => [...copesOf(st).ids.map(id => COPE_BY[id].label.toLowerCase()), ...(String(st?.hobbies ?? '').trim() ? [String(st.hobbies).trim().toLowerCase().slice(0, 60)] : [])];
// How much coping eases, by kind and how many replies in a row it's the same thing again (2.0.4):
//  - healthier ways ease steadily;
//  - mixed ways ease well when fresh and fade to half if it's the same again, never to nothing. Switching it up
//    makes it fresh: another way, or the same way with something new in it (sex that lights a turn-on or kink
//    not lit in this run counts as fresh, and a little stronger);
//  - unhealthy ways ease a lot every time, with no fading or rebound: being drunk or high is its own cost, on the page.
// 2.0.65: healthier ways fade too when it's the same thing reply after reply (a joke every reply stops doing much),
// gentler than mixed ones, and never to nothing. Unhealthy ones start strong and build tolerance (below).
const COPE_EASE = { h: [5, 4, 3, 3], m: [8, 5, 4, 3], u: [12, 12, 12, 12] }, SPARK_BONUS = 2;
// Slipping (2.0.65, setting copeSlip): a healthy or middling way that has an unhealthy version can turn into it. Not at
// once, like a skill growing: leaning on it too hard (5 of the last 8 replies) adds a little, doing it harmfully (on
// someone without their say, to control them, in anger: "coped photography harmful" on the hidden line) adds a lot.
// About seven harmful uses close together, or long overuse. At 100 it has slipped and shows as its unhealthy version; it eases back by itself and is healthy again under 40.
const SLIP = { harm: 15, over: 6, decay: 1.5, back: 40 };
// Tolerance (2.0.65, setting copeEscalate): each unhealthy use builds it, so it eases less over time (never under half)
// and has to go further; going further or somewhere new ("coped drinking further", or a new turn-on or kink lit)
// resets some of it. It fades slowly (a long while clean). Past 45, it shows as needing more, and going without it for a while is a strain of its own.
// Recovering (2.0.67, setting copeRecover): the way back up. An unhealthy way they don't lean on fills a meter each
// reply (about 40 replies from empty); each use takes some off, a harmful one a lot. Full, it shows as its middling or
// healthy version; leaned on hard again (under 50) it slides back. Only ways that have a healthier version.
const REC = { rest: 2.5, use: 10, harm: 25, back: 50 };
const upFrom = c => c.kind !== 'u' ? null : c.alt ? COPE_BY[c.base] : COPE_BY[`${c.base}:m`] ?? COPE_BY[`${c.base}:h`] ?? null;
const TOL = { use: 12, fresh: 25, decay: 0.4, needs: 45, without: 5 };
// The way named after "coped" on the hidden line, else their first.
export function copeUsed(st, said) {
    const t = String(said ?? '').toLowerCase(), { ids } = copesOf(st), said_ = c => t.includes(c.label.toLowerCase()) || t.includes(c.base.replace('_', ' '));
    // Their own pick first, so the version they chose (healthy or unhealthy) is the one that counts.
    const hit = ids.map(id => COPE_BY[id]).find(c => c && said_(c)) ?? COPES.find(c => !c.alt && said_(c));
    if (hit) return hit;
    // 5.1.35: a way that matches none of theirs (an audit found "coped painting" crashed the note, or was counted as
    // their first pick, drinking). A hobby of theirs counts as a healthy way; anything else as a middling one of its own.
    const hob = hobbyWords(st);
    if (t.trim() === 'a hobby' || hob.some(w => t.includes(w))) return HOBBY_COPE;
    return t.trim() ? { ...OTHER_COPE, label: t.trim().slice(0, 40) } : COPE_BY[ids[0]] ?? null;
}
// 5.1.35: their hobbies as a coping way (healthy), and a fallback for a way the list doesn't have.
export const HOBBY_COPE = { id: 'hobby', base: 'hobby', label: 'a hobby', kind: 'h', alt: false, traits: [] };
const OTHER_COPE = { id: 'other', base: 'other', label: 'their own way', kind: 'm', alt: false, traits: [] };
const hobbyWords = st => String(st?.hobbies ?? '').toLowerCase().split(/[,;\n]|\band\b/).map(x => x.trim()).filter(x => x.length >= 3).flatMap(x => [x, x.split(/\s+/).filter(w => w.length >= 4)[0] ?? x]).slice(0, 12);

// What a break looks like (2.0.65): a list to pick from, two or three per person on the Stress card, one of them at
// random each time. With none picked, the ones their traits fit, weighted by how strong the trait is, so the same
// person doesn't always break the same way. [id, label, traits that fit it, what happens].
export const BREAKS = [
    ['binge', 'Binge', ['alcoholic', 'substance_abuser', 'addictive_personality'], 'goes on a binge: drinks or uses until the edges blur, and does or says something they can\u2019t take back'],
    ['cruel', 'Cold cruelty', ['sadistic_personality', 'psychopathic', 'sociopathic', 'violent'], 'goes cold and does something cruel and deliberate, worse than they\u2019ve shown before'],
    ['rage', 'Rage', ['explosive_rage', 'hot_headed', 'volatile'], 'loses their temper completely: shouting, breaking things, saying the cruelest true thing they know'],
    ['control', 'Seize control', ['controlling', 'perfectionist', 'ocd', 'disciplined'], 'tries to seize control of everything at once: rules, locks, schedules, people, and comes apart when it won\u2019t hold'],
    ['penance', 'Penance', ['devout', 'puritanical', 'fanatic'], 'falls into a frenzy of guilt and penance, confession or self-punishment'],
    ['crack', 'Cracks in public', ['repressed', 'keeps_up_appearances', 'stiff'], 'cracks in public: the mask slips where people can see, and they hate that most of all'],
    ['vanish', 'Vanishes', ['lone_wolf', 'withdrawn', 'introverted'], 'vanishes: leaves without a word, for hours or a night, and won\u2019t say where'],
    ['leave', 'Packs a bag', ['avoidant_attachment'], 'packs a bag or gets in the car meaning to leave for good, and has to be found or turn back on their own'],
    ['cling', 'Clings and accuses', ['borderline', 'anxious_attachment', 'codependent'], 'clings and accuses in turns: begging the other person not to leave, then pushing them away'],
    ['turn_on', 'Turns on the closest', ['possessive', 'jealous'], 'turns on the person closest to them and blames them for everything that\u2019s gone wrong'],
    ['manic', 'Goes manic', ['manic', 'bipolar'], 'goes manic: no sleep, big plans, money spent, risks taken'],
    ['burn', 'Burns a bridge', ['death_wish', 'self_sabotage', 'gambling_compulsion'], 'throws something important away: a fight they can\u2019t win, a risk that costs them, a bridge burned'],
    ['tears', 'Breaks down crying', ['soft_hearted', 'sensitive', 'people_pleaser'], 'breaks down crying where they least want to, and can\u2019t stop'],
    ['collapse', 'Collapses inward', ['melancholic'], 'collapses inward: can\u2019t get up, can\u2019t eat, can\u2019t talk, and lets everything go'],
    ['panic', 'Panics', ['anxious', 'hysteria'], 'panics and runs, or freezes and shuts down until someone gets them out'],
    ['blank', 'Goes blank', ['dissociative', 'stoic'], 'goes blank and far away in the middle of things, answering in single words, not really there'],
    ['quiet', 'Goes very quiet', ['cold_blooded', 'cold_calculator', 'mask_of_sanity'], 'goes very calm and very quiet, and everyone in the room feels the danger in it'],
    ['truth', 'Blurts the truth', ['honest', 'blunt'], 'says the thing they\u2019ve kept back for too long, out loud, to the worst possible person'],
    ['wreck', 'Wrecks their own work', ['artistic', 'creative'], 'destroys something of their own that they made or loved'],
    ['fixate', 'Fixates', ['obsessive_personality', 'paranoid_personality'], 'fixates on one thing or person and can\u2019t let it go: checking, following, going over it again and again'],
    ['frenzy', 'Works through the night', ['workaholic'], 'throws themself into work through the night, sleepless and sharp, and snaps at anyone who interrupts'],
    ['throw_self', 'Throws themself at someone', ['womaniser', 'slutty', 'sim_flirty'], 'throws themself at someone they shouldn\u2019t, to feel anything else'],
    ['laugh', 'Laughs and can\u2019t stop', [], 'starts laughing at the worst moment and can\u2019t stop, until it turns into something else'],
    ['child', 'Comes apart, small and scared', ['traumatised'], 'comes apart small and frightened, pleading, wanting to be held and left alone in turns'],
    ['self', 'Turns it on themself', [], 'turns it on themself in private, and hides what they did after'],
];
const BREAK_BY = Object.fromEntries(BREAKS.map(b => [b[0], b]));
export const BREAK_MAX = 3;
const BREAK_BY_FAMILY = { angry: 'rage', sad: 'collapse', scared: 'panic' };
const roll = seed => { let h = Math.imul(seed + 0x9e37, 2654435761) >>> 0; h ^= h >>> 15; return (Math.imul(h, 2246822519) >>> 0) / 4294967296; };
export const breaksOf = st => (Array.isArray(st?.breaks) ? st.breaks : []).filter(id => BREAK_BY[id]).slice(0, BREAK_MAX);
// seed: the chat position of the break, so the same reply always breaks the same way (swipe it for another reply).
function breakOf(st, families, seed) {
    const picked = breaksOf(st);
    if (picked.length) return BREAK_BY[picked[Math.floor(roll(seed) * picked.length)]][3];
    const fits = BREAKS.map(b => [b, Math.max(0, ...b[2].map(id => st?.moods?.[id] ?? 0))]).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).slice(0, 3);
    if (fits.length) { let r = roll(seed) * fits.reduce((t, [, v]) => t + v, 0); for (const [b, v] of fits) { r -= v; if (r <= 0) return b[3]; } return fits[0][0][3]; }
    const top = ['angry', 'sad', 'scared'].sort((a, b) => (families[b] ?? 0) - (families[a] ?? 0))[0];
    return BREAK_BY[BREAK_BY_FAMILY[top] ?? 'rage'][3];
}

// entries: one per reply, oldest first: { pos, stress (the hidden line's own step, or 0), rose: [feeling ids that
// rose, with their step], needs: { hunger: 10, ... }, release }. from: ignore entries before this chat position
// ("Let it go" on the panel). Returns where stress stands now and whether a break is happening.
// opts: { slip, escalate } (Settings \u203a Feelings). Entries may carry harm and further (from "coped"), crime (strain from
// a crime this reply, crimeStrain above) and heat (the crime heat level then).
// 3.13.9: conditions, after Masks: A New Generation. A hard hit leaves one of five; each stays until the story shows
// the thing that clears it (the hidden line's "cleared angry", or coping one of the matching ways), or you tap it off.
// Each one held keeps some stress from easing, and all five at once is a breaking point.
// [id, label, what clears it, coping ways that clear it].
export const CONDITIONS = [
    ['afraid', 'Afraid', 'gets away from what\u2019s frightening, or somewhere it can\u2019t reach', ['avoidance', 'alone', 'numbing', 'driving', 'reckless']],
    ['angry', 'Angry', 'lets it out somehow: a fight, harsh words, hard physical work or getting even', ['fight', 'lashing', 'cruelty', 'revenge', 'exercise']],
    ['guilty', 'Guilty', 'makes amends, confesses or gives something up for someone', ['penance', 'caring', 'crying', 'talk', 'faith']],
    ['hopeless', 'Hopeless', 'finds some comfort or escape', ['drink', 'drugs', 'smoke', 'comfort_food', 'sleep', 'distraction', 'partying', 'spending', 'bingeing', 'sex']],
    ['insecure', 'Insecure', 'proves something, to themselves or someone else, often recklessly', ['reckless', 'throw_self', 'flirting', 'gambling', 'driving', 'stealing']],
];
export const COND_BY = Object.fromEntries(CONDITIONS.map(c => [c[0], c]));
const COND_OF_FAMILY = { scared: 'afraid', angry: 'angry', sad: 'hopeless' };
const COND_OF_FEEL = { guilty: 'guilty', guilt_sick: 'guilty', ashamed: 'guilty', humiliated_rage: 'insecure', status_panic: 'insecure', wounded_pride: 'insecure', insecure: 'insecure',
    helpless: 'hopeless', despairing: 'hopeless', quietly_breaking: 'hopeless', trapped: 'afraid', cornered: 'afraid', fear_of_being_found_out: 'afraid', overwhelmed: 'afraid', self_directed_rage: 'guilty' };
const COND_OF_PRESS = { 'another man in the picture': 'insecure', 'being told no': 'angry', 'her pulling away': 'hopeless', 'closeness pressed on him': 'afraid',
    'the risk of being seen': 'afraid', 'his pride poked': 'insecure', 'crowds and company': 'afraid', 'seeing her hurting': 'afraid' };
const COND_HOLD = 4, COND_HIT = 5;
// How stress lets go (3.13.9, after Blades in the Dark, where only indulging a vice clears it). self: warm moments and
// time ease it (as before); slow (default): warm moments ease it a little (4.11.1: story time that passes eases it too); cope: only coping,
// release and rest (a minus on the hidden line) bring it down.
export const EASE_MODES = [['self', 'By itself'], ['slow', 'Slowly'], ['cope', 'Only when they cope']];
// Lingering stressors, after The Sims' moodlets: what got to them stays for a few replies and stacks, and easing can't
// take stress under what they still carry. [life in replies] by source.
const LIFE = { moment: 3, press: 4, crime: 8 };
const CRUEL_WAYS = new Set(['cruelty', 'fight', 'lashing', 'revenge', 'stealing', 'reckless']);
export function computeStress(entries = [], st = {}, from = -1, opts = {}) {
    const rate = stressRate(st), families = {}, easy = easyFor(st), slip = opts.slip !== false, escalate = opts.escalate !== false, recover = opts.recover !== false;
    // 3.5.6: the story's dials: How much can go wrong builds it faster, How feelings come out lets it out slower.
    const build = Number(opts.build) || 1, letOut = Number(opts.rest) || 1;
    let v = 0, lastBreak = null, cooldown = 0, streak = 0, lastWay = null, seen = new Set(), lastU = null;
    const tips = []; let edgeNow = false, owed = null, letOut_ = null;
    const ease = EASE_MODES.some(([k]) => k === opts.ease) ? opts.ease : 'slow', lets = [], held = new Map(), cleared = opts.cleared ?? {};
    const trail = [], helped = [], ways = {}, recent = [];
    const way = base => ways[base] ??= { slide: 0, slipped: false, tol: 0, last: -99, rec: 0, up: false };
    const climbs = recover ? copesOf(st).ids.map(id => COPE_BY[id]).filter(c => c && upFrom(c)) : [];
    climbs.forEach(c => way(c.base));
    for (const e of entries) {
        if (e.pos <= from) continue;
        const t = trail.length;
        if (lastBreak && lastBreak.at === t - 1 && !opts.owed) v = Math.min(v, AFTER_BREAK);
        // Moodweaver 5, the player's character: a break is hers to write, so the stress stays until her own message
        // lets it out in one of the ways she picked (how she copes, or how she breaks). Then it drops as for anyone.
        if (opts.owed && owed && (e.coped || e.broke)) { v = Math.min(v, AFTER_BREAK); letOut_ = { at: t, how: owed.how, by: e.broke || e.coped }; owed = null; }
        for (const w of Object.values(ways)) { w.slide = Math.max(0, w.slide - SLIP.decay); w.tol = Math.max(0, w.tol - TOL.decay); if (w.slipped && w.slide < SLIP.back) w.slipped = false; }
        let feel = 0, ease_ = 0;
        for (const [id, step] of e.rose ?? []) {
            const m = BY_ID[id]; if (!m || easy.feelings.has(id)) continue;
            if (STRAIN_HARD.has(id)) feel += 2; else if (STRAIN_FAMILIES.has(m.category) && step >= 5) feel += 1;
            if (RELIEF_HARD.has(id)) ease_ += 2; else if (RELIEF_FAMILIES.has(m.category) && step >= 5) ease_ += 1;
            if (STRAIN_FAMILIES.has(m.category)) families[m.category] = (families[m.category] ?? 0) * 0.8 + step;
        }
        // Exhaustion (after D&D): tired or starving, everything lands harder.
        const worn = ['energy', 'hunger'].some(k => Number.isFinite(e.needs?.[k]) && e.needs[k] <= 30) ? 1.25 : 1;
        const crit = Object.entries(e.needs ?? {}).filter(([k, x]) => ['hunger', 'energy', 'health', 'comfort', 'hygiene'].includes(k) && x <= 10).length;
        const low = Object.entries(e.needs ?? {}).filter(([k, x]) => ['hunger', 'energy', 'health', 'comfort'].includes(k) && x > 10 && x <= 30).length;
        const line = clamp(Number(e.stress) || 0, -20, 20);
        // Coping their own way is never strain, and eases it; restraint they chose for a reason they believe in
        // still costs them, but half as much as strain they can't make sense of (2.0.3).
        const picked = e.coped ? copeUsed(st, e.coped) : null, w = picked ? way(picked.base) : null;
        for (const c of climbs) { const r = way(c.base), usedNow = picked?.base === c.base;
            r.rec = clamp(r.rec + (usedNow ? -(e.harm ? REC.harm : REC.use) : REC.rest), 0, 100); if (r.rec >= 100) r.up = true; else if (r.rec < REC.back) r.up = false; }
        recent.push(picked?.base ?? null); if (recent.length > 8) recent.shift();
        // The version that shows: its unhealthy one once it has slipped.
        const used = picked && slip && w.slipped && picked.kind !== 'u' && COPE_BY[`${picked.base}:u`] ? COPE_BY[`${picked.base}:u`]
            : picked && recover && w.up && upFrom(picked) ? upFrom(picked) : picked;
        const kind = used?.kind ?? 'm', sparks = e.coped ? (e.sparks ?? []) : [];
        const newSpark = sparks.some(k => !seen.has(k)), fresh = e.coped && (used?.id !== lastWay || newSpark);
        if (!e.coped) { streak = 0; lastWay = null; seen = new Set(); }
        else { streak = fresh ? 1 : streak + 1; if (fresh && !newSpark) seen = new Set(); sparks.forEach(k => seen.add(k)); lastWay = used?.id ?? null; }
        if (picked && slip && picked.kind !== 'u' && COPE_BY[`${picked.base}:u`]) {
            w.slide = Math.min(100, w.slide + ((e.harm ? SLIP.harm : 0) + (recent.filter(b => b === picked.base).length >= 5 ? SLIP.over : 0)) * (Number(opts.slipRate) || 1));
            if (w.slide >= 100) w.slipped = true;
        }
        const pushed = e.coped ? 0 : Math.max(0, line);
        let cope = 0;
        if (e.coped && kind === 'u') {
            if (escalate && (newSpark || e.further)) w.tol = Math.max(0, w.tol - TOL.fresh);
            cope = escalate ? Math.max(6, Math.round(COPE_EASE.u[0] * (1 - w.tol / 200))) : COPE_EASE.u[0];
            if (escalate) w.tol = Math.min(100, w.tol + TOL.use);
            w.last = t; lastU = { at: t, label: used.label };
        } else if (e.coped) {
            // How tired this way is: the same way in a row, or often in the last six replies (every other reply counts too).
            const often = newSpark ? 1 : Math.max(streak, recent.slice(-6).filter(b => b === picked?.base).length);
            cope = COPE_EASE[kind][Math.min(often, 4) - 1] + (newSpark && streak === 1 ? SPARK_BONUS : 0);
        }
        // Going without what they've come to need: a small strain each reply, the strongest one only.
        const without = escalate ? Object.values(ways).filter(x => x.tol >= TOL.needs && t - x.last >= TOL.without).length : 0;
        // 4.11.1: guilt and fear kept apart. e.crime is the weight of what they did (already scaled by how they see it);
        // e.exposed is someone finding out (evidence, police, a hold spent), and heat is the law closing in: both are fear,
        // never guilt. e.guilt says whether any of this reply's crimes is one they see as wrong; without it (older
        // callers) a crime counts as guilt as before.
        const exposed = Number(e.exposed) || 0, heatNow = heatStrain(e.heat ?? 0, easy), guiltNow = e.guilt ?? (Number(e.crime) || 0) > 0;
        const crime = e.coped && CRUEL_WAYS.has(used?.base) ? 0 : (Number(e.crime) || 0) + exposed + heatNow;
        const press = Number(e.press?.v) || 0;
        // 5.1.30: standing strain (their work, the dynamic, feelings held) is a weight that holds stress up to about twelve
        // times its size, not one that adds forever: a job alone used to build a quiet scene up to a break.
        const standingNow = Number(e.standing) || 0, standUp = v < standingNow * 12 ? standingNow : 0;
        const up = ((Math.min(6, feel) + 2 * crit + low + pushed) * (e.chose ? 0.5 : 1) + crime + (without ? 2 : 0) + standUp + press) * worn;
        const warm = ease === 'self' ? Math.min(4, ease_) : ease === 'slow' ? Math.min(2, ease_ / 2) : 0;
        // 4.11.1: time passing eases it. Hours of story time this reply covered (a night, a day, a week skipped), on a
        // curve: about 8 for six hours, 19 for a day, 39 for a week. Only coping mode halves it; By itself adds half again.
        const hrs = Math.max(0, Number(e.hours) || 0), timeEase = hrs >= 3 ? 8 * Math.log2(1 + hrs / 6) * (ease === 'cope' ? 0.5 : ease === 'self' ? 1.5 : 1) : 0;
        const quiet = feel <= 0 && !crit && !pushed && !(Number(e.crime) || 0) && !exposed && !heatNow && !press && (Number(e.standing) || 0) <= 1;
        // Moodweaver 5: their coping picks are habits, not only reactions. Over a stretch of story time off the page
        // (six hours or more) they've done what they do: healthier ways make the time ease more, and an unhealthy one
        // counts as used (no going without, and its tolerance climbs) whether or not the story showed it.
        let habitEase = 0;
        if (opts.habits && hrs >= 6) {
            const mine = copesOf(st).ids.map(id => COPE_BY[id]).filter(Boolean);
            habitEase = timeEase * 0.15 * Math.min(3, mine.filter(c => c.kind !== 'u').length);
            for (const c of mine.filter(c => c.kind === 'u')) { const r = way(c.base); r.last = t; if (escalate) r.tol = Math.min(100, r.tol + TOL.use / 2); }
        }
        // 5.1.32: real relief the scene shows (held, a good cry, a night's sleep, a bath, a rub, a game, release), read
        // from the prose: eases it like healthy coping does, up to 8 a reply.
        const relief = Math.min(8, 4 * Math.max(0, Number(e.relief) || 0));
        const down = warm + relief + Math.max(0, -line) * (ease === 'cope' && !e.coped ? 0.5 : 1) + (e.release ? 8 : 0) + cope + (ease === 'self' ? REST : 0) + timeEase + habitEase;
        // What coping did this reply, for Mind's quiet "helping" line (2.0.25).
        if (e.coped && used) helped.push({ id: used.id, label: used.label, kind, eased: Math.round(cope), streak, at: t });
        // Moodlets: this reply's stressors join the ones still running; coping wears them down faster, release halves them.
        // 4.11.1: lingering stressors wear off with story time too, a reply's worth for every four hours skipped.
        for (const l of lets) l.left -= 1 + (cope > 0 ? 1 : 0) + Math.floor(hrs / 4);
        if (e.release) for (const l of lets) l.left = Math.floor(l.left / 2);
        const topFeel = (e.rose ?? []).filter(([id]) => BY_ID[id] && !easy.feelings.has(id) && (STRAIN_HARD.has(id) || STRAIN_FAMILIES.has(BY_ID[id].category))).sort((a, b) => b[1] - a[1])[0]?.[0];
        const moment = (Math.min(6, feel) + pushed) * worn;
        if (moment > 0) lets.push({ label: topFeel ? BY_ID[topFeel].label.split('/')[0].trim().toLowerCase() : 'what just happened', amt: moment, life: LIFE.moment, left: LIFE.moment });
        const why = e.press?.why ?? [];
        for (const w of why) lets.push({ label: w, amt: press * worn / why.length, life: LIFE.press, left: LIFE.press });
        if (crime > 0) { const did = crime - exposed - heatNow;
            if (did > 0) lets.push({ label: 'what they did', amt: did, life: LIFE.crime, left: LIFE.crime });
            if (exposed + heatNow > 0) lets.push({ label: 'the risk of being found out', amt: crime - Math.max(0, did), life: LIFE.crime, left: LIFE.crime }); }
        for (let i = lets.length - 1; i >= 0; i--) if (lets[i].left <= 0) lets.splice(i, 1);
        // Conditions: cleared by the hidden line, by coping one of the matching ways, or by your tap; a hard hit adds one.
        for (const id of [...held.keys()]) if ((e.cleared ?? []).includes(id) || (used && COND_BY[id][3].includes(used.base)) || (cleared[id] ?? -1) >= e.pos) held.delete(id);
        // 5.1.30: a condition with nothing feeding it wears off over about three quiet story days (or 150 quiet replies).
        if (quiet) for (const [id, h] of held) { h.q = (h.q ?? 0) + Math.max(hrs, 0.5); if (h.q >= 72) held.delete(id); }
        if (up * rate * build >= COND_HIT) {
            const cond = COND_OF_PRESS[why[0]] ?? (topFeel && (COND_OF_FEEL[topFeel] ?? COND_OF_FAMILY[BY_ID[topFeel].category])) ?? (crime > 0 ? (guiltNow && crime - exposed - heatNow > 0 ? 'guilty' : exposed + heatNow > 0 ? 'afraid' : null) : null);
            if (cond && held.has(cond)) held.get(cond).q = 0;
            if (cond && !held.has(cond) && (cleared[cond] ?? -1) < e.pos) held.set(cond, { at: e.pos, t });
        }
        const floor = Math.min(85, lets.reduce((a, l) => a + l.amt * rate * build * l.left / l.life, 0) + COND_HOLD * held.size);
        v = clamp(v + up * rate * build - down * letOut, 0, 100);
        if (v < floor) v = Math.max(v, Math.min(floor, v + down * letOut));
        if (held.size >= CONDITIONS.length) v = Math.max(v, 90);
        cooldown = Math.max(0, cooldown - 1);
        const edge = crit >= 2 ? 75 : 90;
        if (opts.tip) {
            // Moodweaver 5: the edge. From TIP_LO up they're at the edge; a reply that pushes them further (anything
            // that added strain) can tip it, on a roll: likelier the higher it is, certain at 100. Nothing tips them
            // on a quiet reply. The roll is kept for the dice log.
            const lo = Math.max(50, Math.min(90, (crit >= 2 ? TIP_LO - 15 : TIP_LO) + (Number(opts.tipShift) || 0))); // 5: the Stress dial moves the edge
            if (v >= lo && up > 0 && !cooldown && !owed) {
                const need = Math.round(Math.min(100, 15 + 85 * (v - lo) / (100 - lo))), roll = Math.floor(opts.tip(e.pos) * 100);
                const tipped = v >= 100 || roll < need;
                tips.push({ pos: e.pos, at: t, roll, need, tipped });
                if (tipped) { lastBreak = { at: t, how: breakOf(st, families, e.pos), pos: e.pos }; cooldown = BREAK_REST; if (opts.owed) owed = lastBreak; if (held.size >= CONDITIONS.length) held.delete(held.keys().next().value); }
            }
            edgeNow = v >= lo;
        } else if (v >= edge && !cooldown) { lastBreak = { at: t, how: breakOf(st, families, e.pos) }; cooldown = BREAK_REST; if (held.size >= CONDITIONS.length) held.delete(held.keys().next().value); }
        trail.push(Math.round(v));
    }
    const end = trail.length - 1, since = lastBreak ? end - lastBreak.at : null, { ids } = copesOf(st), swap = {};
    for (const id of ids) { const c = COPE_BY[id]; if (slip && c.kind !== 'u' && ways[c.base]?.slipped && COPE_BY[`${c.base}:u`]) swap[id] = `${c.base}:u`;
        else if (recover && ways[c.base]?.up && upFrom(c)) swap[id] = upFrom(c).id; }
    const recovering = climbs.map(c => ({ base: c.base, label: c.label, rec: Math.round(ways[c.base].rec), up: ways[c.base].up, to: COPE_KIND[upFrom(c).kind] })).filter(x => x.rec > 0);
    const label = base => (COPE_BY[base]?.label ?? base).toLowerCase();
    const slipping = Object.entries(ways).filter(([, w]) => w.slide > 0 || w.slipped).map(([base, w]) => ({ base, label: COPE_BY[base]?.label ?? base, slide: Math.round(w.slide), slipped: w.slipped }));
    const needs = escalate ? Object.entries(ways).filter(([, w]) => w.tol >= TOL.needs).sort((x, y) => y[1].tol - x[1].tol).map(([base, w]) => ({ base, label: label(base), tol: Math.round(w.tol), without: end - w.last >= TOL.without })) : [];
    return { value: Math.round(v), level: stressLevel(v)[1], word: stressLevel(v)[2], rate, coping: copingOf(st, lastWay ?? '', entries.length, swap), copes: copesOf(st), mindCopes: mindCopes(st), trail: trail.slice(-12),
        conditions: [...held].map(([id, h]) => ({ id, label: COND_BY[id][1], clear: COND_BY[id][2], at: h.at, ago: end - h.t })),
        lingering: lets.slice().sort((a, b) => b.amt * b.left / b.life - a.amt * a.left / a.life).slice(0, 4).map(l => ({ label: l.label, left: l.left })),
        quiet: (() => { let k = 0; for (let i = trail.length - 1; i >= 0 && trail[i] < 15; i--) k++; return k; })(), ease,
        breaking: since === 0 ? lastBreak.how : '', after: opts.owed ? (letOut_ && end - letOut_.at === 0 ? letOut_.how : '') : since === 1 ? lastBreak.how : '', swap,
        owed: owed ? { how: owed.how, pos: owed.pos, ago: end - owed.at } : null, letOut: letOut_ ? { ...letOut_, ago: end - letOut_.at } : null, slipping, needs, recovering, breaks: breaksOf(st),
        costOf: lastU && end - lastU.at <= 1 ? lastU.label.toLowerCase() : '',
        edge: Boolean(opts.tip) && edgeNow && since !== 0, tips: tips.slice(-20),
        helped: helped.filter(h => end - h.at < 8).map(h => ({ ...h, ago: end - h.at })).reverse().slice(0, 4) };
}

// 3.6.0: the lines for the player's character. Nothing below under strain. The others see it and react in their own way;
// what the player's character says and does about it stays the player's.
export function youStressLines(s, u) {
    if (!s || !(s.level >= 1 || s.breaking || s.after)) return [];
    if (s.breaking || s.level >= 3) return [`${pt(u)} is at breaking point, and anyone who knows ${pt(u)} can see it: it shapes how each of them treats ${pt(u)} this reply, in their own way. What ${pt(u)} does with it is the player\u2019s to write.`];
    if (s.after) return [`${pt(u)} is drained and raw after reaching breaking point, and it shows. The player writes how ${pt(u)} carries it.`];
    return [`${pt(u)} is ${s.word}, and it shows on ${pt(u)} enough for the others to notice, each in their own way. The player writes what ${pt(u)} says and does about it.`];
}
// The lines Claude reads: a break this reply, coming down from one, or the stress level and how they cope.
export function stressLines(s, n) {
    if (!s) return [];
    if (s.breaking) return [`Breaking point: ${pt(n)} has been pushed past what ${pt(n)} can hold. This reply ${pt(n)} ${s.breaking}. Write it in ${pt(n)}'s own way. It passes within a reply or two, and what was said or done stays.`];
    if (s.after) return [`After the break: ${pt(n)} is coming down from it, drained, raw and dealing with what was done or said. Let the cost show; don't wave it away.`];
    // One more line at most (2.0.65): going without what they've come to need, else the cost of the last unhealthy
    // coping, else (while stressed) that it takes more now.
    const need = s.needs?.[0], extra = need?.without ? `Going without: it\u2019s been a while since ${pt(n)}\u2019s ${need.label}, and ${pt(n)} feels the lack: restless, short-tempered and thinking about it more than ${pt(n)} would admit.`
        : s.costOf ? `After the ${s.costOf}: the cost shows over the next reply or so, in ${pt(n)}\u2019s body, mood or choices, the way it would for ${pt(n)}.`
        : need && s.level >= 1 ? `The ${need.label} takes more now: when ${pt(n)} reaches for it, it goes a step further than last time, or somewhere new, to feel the same. Not more often, just further.` : '';
    // 3.13.9: conditions held, each with what clears it, so the story can carry them and let one go when it fits.
    const conds = (s.conditions ?? []).length ? `${pt(n)} is carrying ${s.conditions.map(c => `${c.label.toLowerCase()} (until ${pt(n)} ${c.clear})`).join(' and ')}: it shapes what ${pt(n)} does and how ${pt(n)} takes things, without being named.` : '';
    if (s.level < 1) return [conds, extra].filter(Boolean);
    const how = s.level >= 2 ? 'It shows more than they want: in their temper, hands and choices.' : 'It leaks into small things and doesn\u2019t need naming.';
    return [...(conds ? [conds] : []), `Stress: ${pt(n)} is ${s.word}. ${pt(n)} copes the way ${pt(n)} does: ${s.coping}. One of these at a time, not several together. ${how}`, ...(extra ? [extra] : [])];
}

// 2.3.3: standing strain. Each reply also weighs what's true right then, not only what the hidden line moved: bad
// feelings held strongly, needs running low, pressing circumstances (debt, a manhunt, blackmail), their work, the
// dynamic they're in (only for people it would weigh on), and their Mind meeting what the scene throws at them (social
// anxiety among strangers, a narcissist challenged). Worked out once when the reply arrives and kept with it, so it
// doesn't change after the fact; swipes and deletes take it with them. Returns { v, why } with v from 0 to 6.
const HELD_HARD = STRAIN_HARD;
const PRESSING = ['in_debt', 'bankrupt', 'evicted', 'owes_dangerous_people', 'blackmailed', 'wanted', 'on_the_run', 'suspected', 'arrested', 'out_on_bail', 'suspected', 'found_out', 'reputation_at_stake', 'target_on_back', 'borrowed_time', 'terminally_ill', 'chronically_ill', 'disgraced', 'rumours', 'having_an_affair', 'closeted', 'separated_spouse', 'expecting', 'captive', 'unemployed', 'just_fired'];
// Jobs by how much they weigh: [jobs, strain a reply while working, a little less when not at work].
const JOBS = [[['surgeon', 'doctor', 'nurse', 'psychiatric_nurse', 'police_officer', 'government_agent', 'lawyer', 'investment_banker', 'journalist', 'drug_dealer', 'escort', 'stripper', 'informant', 'mob_enforcer', 'paramedic', 'soldier', 'politician', 'private_eye', 'pimp', 'night_shift'], 1.5],
    [['teacher', 'chef', 'boss', 'psychiatrist', 'therapist', 'scientist', 'hacker', 'orderly', 'lab_technician', 'hospitality', 'waitress', 'secretary', 'housewife', 'student', 'club_promoter', 'salesman', 'pharmacist', 'mortician', 'factory_worker', 'professor', 'ad_man', 'bartender', 'bouncer', 'stewardess', 'bookie', 'switchboard_operator', 'gallery_owner'], 1],
    [['photographer', 'artist', 'musician', 'tattoo_artist', 'librarian', 'model', 'mechanic', 'assistant', 'priest', 'hairdresser', 'milkman'], 0.5]];
const OFF_WORK = /\b(holiday|holidays|vacation|day off|days off|weekend|christmas|new year|time off|on leave|honeymoon|retired|sabbatical|night off)\b/i;
// The dynamic's kind, and who it weighs on (anyone not on the easy list for it).
const DYN_WEIGHT = { toxic: [1, ''], captor: [1, 'control'], secret: [0.5, 'secrets'], power: [0.5, 'control'], obsess: [0.5, ''], distance: [0.5, ''], society: [0.5, ''], clinic: [0.5, ''] };
// 5.1.35: Moodweaver 5 has no named dynamic, so who they are to each other (the Bonds roles' groups) stands in for it.
export const heaviestGroup = (groups = []) => groups.filter(g => DYN_WEIGHT[g]).sort((x, y) => DYN_WEIGHT[y][0] - DYN_WEIGHT[x][0])[0] ?? '';
const TOUGH = ['cold_blooded', 'psychopathic', 'sociopathic', 'stoic', 'unflappable', 'emotionless'];
// Mind settings that the scene can press on: [ids that match, what in the scene presses it, how hard].
const MIND_PRESS = [
    [/social_anx|avoidant_personality|agoraphob|selective_mutism|schizoid/, /\b(strangers?|crowd\w*|party|parties|bar|club|everyone|introduc\w*|meet(ing)? (his|her|their|my|your)|guests?|audience|stage|public|packed|busy)\b/i, 2],
    [/narciss|god_complex|superiority|grandiose/, /\b(wrong|critici\w*|laugh\w* at|ignor\w*|challeng\w*|embarrass\w*|humiliat\w*|not good enough|mistake|correct\w*|reject\w*|mock\w*|outshone|better than you)\b/i, 2],
    [/autis|sensory_avoid|stimmer/, /\b(loud|noise|noisy|crowd\w*|bright|flashing|change of plans?|unexpected\w*|packed|music blaring|touch\w*|strangers?)\b/i, 1.5],
    [/ocd|obsessive|anal_ret|hypochond/, /\b(mess\w*|dirty|filth\w*|germs?|contamin\w*|out of place|spill\w*|stain\w*|sick|disease)\b/i, 1.5],
    [/ptsd|shell_shock|battle_fatigue|hypervig|traumatis|complex_ptsd|freezes/, /\b(gunshots?|bang|scream\w*|blood|explosion|sirens?|grabbed|pinned|dark|shout\w*|slam\w*)\b/i, 2],
    [/anxious_attach|abandon|borderline|fearful_avoid|limerence/, /\b(leav(?:e|es|ing) (?:me|him|her|them|you|without)|left (?:me|him|her|them|you|without|alone)|ignor\w*|no answer|didn'?t (reply|call|answer)|(?:is|was|running|so|very) late|someone else|flirt\w*|goodbye|walk(ed|s)? away)\b/i, 2],
    [/paranoi|persecut/, /\b(watch\w*|follow\w*|whisper\w*|star(e|ed|ing)|police|cops?|cameras?|strangers?)\b/i, 1.5],
    [/general_anx|panic_attack|anxiety_neurosis|catastroph|phobic/, /\b(deadlines?|(?:is|was|running|so|very) late|exams?|tests?|money|bills?|(?:the |a |see a |call the )doctor(?:'s)?(?! Easterman)|bad news|phone (call|rang)|a letter)\b/i, 1.5],
    [/claustrophob/, /\b(trapped|locked|small room|cramped|lift|elevator|closet|cupboard|cell|basement)\b/i, 2],
    [/dependent_personality|passive_dependent|fawns/, /\b(alone|decide|on your own|by (him|her|them)self|leav\w*|disappoint\w*)\b/i, 1.5],
    [/histrionic|hysteri/, /\b(ignor\w*|nobody (noticed|looked)|attention|someone else|bored)\b/i, 1.5],
    [/impostor|inferiority|napoleon/, /\b(prais\w*|expert|prove|compar\w*|promot\w*|judg\w*|taller|bigger|richer)\b/i, 1],
    [/depress|melanch|dysthym|complicated_grief|survivors_guilt/, /\b(christmas|holiday|family|anniversary|alone|funeral|grave|birthday)\b/i, 1],
    [/demand_avoid/, /\b(must|have to|has to|told (him|her|them) to|ordered|demand\w*|now\b|right now|should)\b/i, 1.5],
    [/adhd|minimal_brain/, /\b(wait\w*|queue|boring|paperwork|sit still|lecture|forms?)\b/i, 1],
];
// 2.5.4: physical pain wears on them every reply it lasts, more the worse it is: a sore back a little, a migraine or a
// broken bone more, a wound most. The worst one counts in full and the others add a little. Painkillers halve it, and so
// does liking pain. The story's words for it ("agony", "barely bearable") make it count more; "dull" or "mild" less.
// Tough people still feel it, at half, though nothing else weighs on them.
const PAIN = { gunshot_wound: 2, stab_wound: 2, broken_bone: 1.5, migraine: 1.5, injured: 1.3, burned: 1.2, concussed: 1, cramps: 1, aching: 1, chronic_pain: 1,
    withdrawal: 1, headache: 0.7, rope_burns: 0.6, sunburned: 0.4, limping: 0.5, sore: 0.5, bruised: 0.3, hungover: 0.5 };
const PAIN_BAD = /\b(agony|agonis\w*|agoniz\w*|excruciating|unbearable|barely bear\w*|searing|screaming pain|throbb\w*|killing (him|her|them|me)|can'?t stand the pain|white-hot|stabbing pain|wincing|winces?|grimac\w*)\b/i;
const PAIN_MILD = /\b(dull ache|mild\w*|a twinge|twinges?|nagging|bearable|barely notice\w*)\b/i;
export function painStrain(st, text = '') {
    const m = st?.moods ?? {}, hurts = Object.entries(PAIN).filter(([id]) => (m[id] ?? 0) > 0).map(([, w]) => w).sort((a, b) => b - a);
    if (!hurts.length) return 0;
    let v = hurts[0] + hurts.slice(1).reduce((n, w) => n + w * 0.3, 0);
    if (PAIN_BAD.test(text)) v *= 1.5; else if (PAIN_MILD.test(text)) v *= 0.6;
    if ((m.on_painkillers ?? 0) > 0) v /= 2;
    if ((m.craving_pain ?? 0) >= 41) v /= 2;
    if (TOUGH.some(id => (m[id] ?? 0) >= 61)) v /= 2;
    return Math.min(2.5, Math.round(v * 10) / 10);
}
// secrets (5.1.36): [{ state }] the person keeps that this reply's text touches. Hidden ones weigh a little, suspected
// ones more; a secretive person or a good liar barely feels it.
export function standingStrain(st, { text = '', group = '', needs = [], easy = easyFor(st), secrets = [] } = {}) {
    const m = st?.moods ?? {}, why = [];
    const pain = st ? painStrain(st, text) : 0;
    if (!st || TOUGH.some(id => (m[id] ?? 0) >= 61)) { if (pain) why.push('pain'); return { v: pain, why }; }
    if (pain) why.push('pain');
    let held = 0;
    for (const [id, v] of Object.entries(m)) {
        const x = BY_ID[id]; if (!x || x.kind !== 'mood' || easy.feelings.has(id) || st.about?.[id]) continue;
        if (HELD_HARD.has(id) && v >= 41) held += v >= 61 ? 1.5 : 1; else if (STRAIN_FAMILIES.has(x.category) && v >= 41) held += v >= 61 ? 1 : 0.5;
    }
    if (held) why.push('bad feelings held');
    const lowNeeds = Math.min(1, (needs ?? []).filter(n => n.value <= 30).length * 0.5); if (lowNeeds) why.push('needs running low');
    const pressing = Math.min(1.5, PRESSING.filter(id => (m[id] ?? 0) > 0).length * 0.5); if (pressing) why.push('pressing circumstances');
    let work = 0;
    const job = JOBS.find(([ids]) => ids.some(id => (m[id] ?? 0) > 0));
    if (job && !OFF_WORK.test(text)) { work = (m.at_work ?? 0) > 0 || /\b(work|shift|office|clinic|ward|class|patients?|clients?|deadline|boss)\b/i.test(text) ? job[1] : job[1] / 3; why.push('work'); }
    const dw = DYN_WEIGHT[group], dyn = dw && !(dw[1] && easy.keys.has(dw[1])) ? dw[0] : 0; if (dyn) why.push('the dynamic');
    let mind = 0;
    // 5: the keys strong enough to count, found once (a long chat folds this for every reply; same result as before).
    const strong = Object.keys(m).filter(k => (m[k] ?? 0) >= 21 && BY_ID[k]);
    for (const [re, press, amt] of MIND_PRESS) {
        const id = strong.find(k => re.test(k)); if (!id || !press.test(text)) continue;
        mind += amt * Math.min(1, m[id] / 70); why.push(BY_ID[id].label.split('/')[0].trim().toLowerCase());
    }
    let kept = Math.min(1.5, (secrets ?? []).reduce((t, x) => t + (x?.state === 'suspected' ? 1 : x?.state === 'hidden' ? 0.5 : 0), 0)) * (easy.secrets ? 0.3 : 1);
    kept = Math.round(kept * 10) / 10; if (kept) why.push('keeping a secret');
    const v = Math.min(6, Math.min(3, held) + lowNeeds + pressing + work + dyn + Math.min(3, mind) + pain + kept);
    return { v: Math.round(v * 10) / 10, why };
}
