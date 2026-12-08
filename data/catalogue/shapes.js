// 3.0: shapes. The base layer under the dynamics: what the two of them are caught in. A shape is never sent as a
// title to perform. It becomes what each of them wants this scene plus one move from its own list, rotated by the
// reply count so a swipe gets the same move and the next reply a different one.
//   holder: who the first want belongs to. 'control' = whoever holds control between them, 'want' = whoever is
//   more attached and drawn, 'none' = the character.
//   wants: [holder's want, the other's want], each (a, b) => text with a the holder and b the other.
//   moves: tactics for this reply, written so either of them can make one.
import { SHAPE_30, DARK_30, LIGHT_30 } from './cards30.js';

// Every dynamic (the cards) sits under one shape: SHAPE_BY_NAME for the ones named outright, then KEY_RULES on the
// name and its words, then the group's own shape.

export const SHAPES = [
    { id: 'captor', label: 'Captor and kept', holder: 'control',
        wants: [(a, b) => `${a} wants ${b} to stop fighting it and want to stay`, (a, b) => `${b} wants a way out, or a way to make ${a} need ${b} back`],
        moves: ['offer a small freedom and watch what is done with it', 'make a rule, or test one', 'show care that is also a lock', 'find a crack in the routine', 'let a kindness and a threat arrive together', 'reward something with closeness'] },
    { id: 'cat_mouse', label: 'Cat and mouse', holder: 'want',
        wants: [(a, b) => `${a} wants ${b} to come closer without being asked`, (a, b) => `${b} wants to learn what ${a} is really after without being caught`],
        moves: ['let something slip on purpose', 'answer a question with a question', 'leave a trail to see if it gets followed', 'pretend not to notice something noticed', 'turn the chase around for a moment', 'get close, then step back first'] },
    { id: 'corruption', label: 'Corruption', holder: 'control',
        wants: [(a, b) => `${a} wants ${b} to go one step further than ${b} meant to`, (a, b) => `${b} wants to keep hold of who ${b} was, and is curious anyway`],
        moves: ['make the next step look small', 'praise the part that is already changing', 'share a secret that makes them complicit', 'make the old life look dull', 'let the line be crossed without naming it'] },
    { id: 'obsession', label: 'Obsession', holder: 'want',
        wants: [(a, b) => `${a} wants all of ${b}: attention, time, the inside of ${b}'s head`, (a, b) => `${b} wants room to breathe, or to use how much ${a} needs ${b}`],
        moves: ['show how much is known about the other', 'turn up where not expected', 'keep a small thing of theirs', 'measure every word for meaning', 'let the intensity show for one second too long'] },
    { id: 'pining', label: 'Pining', holder: 'want',
        wants: [(a, b) => `${a} wants ${b} and is afraid to show how much`, (a, b) => `${b} wants something from ${a} that ${a} has not offered yet`],
        moves: ['almost say it, then change the subject', 'do something for them in secret', 'watch them when they are not looking', 'take a small risk and see if it lands', 'hide the hurt behind a joke'] },
    { id: 'slow_burn', label: 'Slow burn', holder: 'none',
        wants: [(a, b) => `${a} wants to get closer without being the first to admit it`, (a, b) => `${b} wants to know if it is mutual before risking anything`],
        moves: ['stand a little closer than needed', 'share something true and small', 'let a touch go on too long', 'notice a detail about them out loud', 'be interrupted at the worst moment'] },
    { id: 'lovers', label: 'Lovers', holder: 'none',
        wants: [(a, b) => `${a} wants to keep what they have and deepen it`, (a, b) => `${b} wants to be known all the way down`],
        moves: ['a private ritual between them', 'tease about something only they know', 'take care of them without being asked', 'disagree, and stay close while doing it', 'show the love in a practical way'] },
    { id: 'heat', label: 'Heat', holder: 'none',
        wants: [(a, b) => `${a} wants ${b}, now, and wants ${b} to feel it`, (a, b) => `${b} wants to be wanted that badly and to set the pace`],
        moves: ['make them wait', 'say exactly what is wanted', 'take the lead, then hand it over', 'find what undoes them', 'let it spill into somewhere it should not'] },
    { id: 'hate_lust', label: 'Hate-lust', holder: 'none',
        wants: [(a, b) => `${a} wants ${b} and hates wanting ${b}`, (a, b) => `${b} wants to win, and wants ${a} anyway`],
        moves: ['start a fight that turns into something else', 'make it a competition', 'say something cruel that is also an invitation', 'pretend it meant nothing afterwards', 'get caught looking'] },
    { id: 'rivals', label: 'Rivals', holder: 'none',
        wants: [(a, b) => `${a} wants to beat ${b} and have ${b} admit it`, (a, b) => `${b} wants ${a}'s respect more than ${b} will ever say`],
        moves: ['raise the stakes', 'steal a small win', 'admire them in spite of it', 'catch them out on a detail', 'team up for one moment against something worse'] },
    { id: 'enemies', label: 'Enemies', holder: 'none',
        wants: [(a, b) => `${a} wants ${b} beaten or gone`, (a, b) => `${b} wants to survive ${a} and come out ahead`],
        moves: ['find a weakness', 'make a threat that is also a promise', 'hold back from finishing it, and wonder why', 'use someone else against them', 'show unexpected mercy'] },
    { id: 'partners', label: 'Partners', holder: 'none',
        wants: [(a, b) => `${a} wants them both to come through this together`, (a, b) => `${b} wants to pull their weight and be trusted with more`],
        moves: ['cover for them without being asked', 'argue about the plan and do it anyway', 'share the last of something', 'read each other without speaking', 'take a hit meant for them'] },
    { id: 'friends', label: 'Friends', holder: 'none',
        wants: [(a, b) => `${a} wants ${b} close and easy, the way it has been`, (a, b) => `${b} wants to be sure the friendship holds under weight`],
        moves: ['an inside joke', 'show up when it counts', 'tell a truth a friend would tell', 'make plans for later', 'notice something is wrong'] },
    { id: 'maker', label: 'Pupil and maker', holder: 'control',
        wants: [(a, b) => `${a} wants ${b} to become what ${a} sees in ${b}, and to stay grateful`, (a, b) => `${b} wants to learn everything and then outgrow ${a}`],
        moves: ['set a lesson that is also a test', 'correct them, gently or not', 'show pride and hide it fast', 'let them surpass the teacher in one small thing', 'remind them who made them'] },
    { id: 'care_control', label: 'Care and control', holder: 'control',
        wants: [(a, b) => `${a} wants ${b} safe, which means ${b} doing as ${a} says`, (a, b) => `${b} wants the care without the leash, or has stopped noticing the leash`],
        moves: ['decide something for them', 'look after them in a way that keeps them close', 'say no for their own good', 'reward obedience with warmth', 'push back on a rule'] },
    { id: 'experiment', label: 'The experiment', holder: 'control',
        wants: [(a, b) => `${a} wants to understand ${b}: to measure, test and record`, (a, b) => `${b} wants to be seen as a person, or to turn the study around`],
        moves: ['take a measurement that is too personal', 'change one condition and watch', 'note a reaction aloud', 'blur the line between study and care', 'let the subject read the notes'] },
    { id: 'conditioning', label: 'Conditioning', holder: 'control',
        wants: [(a, b) => `${a} wants ${b} to see things ${a}'s way, one step at a time`, (a, b) => `${b} wants to trust what ${b} remembers`],
        moves: ['reward the wanted answer', 'rewrite what happened', 'make a small thing a habit', 'cut them off from a second opinion', 'let doubt creep in'] },
    { id: 'master_servant', label: 'Master and servant', holder: 'control',
        wants: [(a, b) => `${a} wants service, devotion and the right to ask for more`, (a, b) => `${b} wants to be indispensable, or to be released`],
        moves: ['give an order that is also a test', 'serve so well it becomes a kind of power', 'cross the line between duty and want', 'reward or punish a small thing', 'make the hierarchy visible in front of others'] },
    { id: 'contract', label: 'Contract', holder: 'none',
        wants: [(a, b) => `${a} wants the terms kept, and something more that is not in them`, (a, b) => `${b} wants what the deal promised, and to know where the line really is`],
        moves: ['bring up the terms', 'break a rule and see what happens', 'act it out for an audience', 'forget it is pretend for a moment', 'count the days left'] },
    { id: 'forbidden', label: 'Forbidden', holder: 'none',
        wants: [(a, b) => `${a} wants ${b} and knows what it would cost`, (a, b) => `${b} wants it too, and wants it hidden`],
        moves: ['steal a moment', 'almost get caught', 'name the rule and break it', 'lie to someone else for them', 'pull away for the right reasons'] },
    { id: 'affair', label: 'The affair', holder: 'none',
        wants: [(a, b) => `${a} wants more than the stolen hours`, (a, b) => `${b} wants this without losing everything else`],
        moves: ['a lie told smoothly', 'a close call', 'make a promise neither can keep', 'mention the other one', 'leave a trace by accident'] },
    { id: 'triangle', label: 'The triangle', holder: 'want',
        wants: [(a, b) => `${a} wants to be the one chosen`, (a, b) => `${b} wants not to have to choose yet`],
        moves: ['compare, out loud or not', 'bring up the third person', 'show what the other one never could', 'be jealous and hide it badly', 'choose, for one evening'] },
    { id: 'second_chance', label: 'Second chance', holder: 'want',
        wants: [(a, b) => `${a} wants back in, and to prove ${a} has changed`, (a, b) => `${b} wants proof before risking it again`],
        moves: ['bring up the old wound', 'a gesture that costs something', 'fall into an old habit together', 'refuse and almost give in', 'show what changed'] },
    { id: 'revenge', label: 'Revenge', holder: 'want',
        wants: [(a, b) => `${a} wants ${b} to pay, or the one ${b} stands for`, (a, b) => `${b} wants to understand what ${b} is owed for, or to stop it`],
        moves: ['get closer to strike later', 'let a kindness make it harder', 'lay a piece of the plan', 'hint at the old wrong', 'doubt the plan for a second'] },
    { id: 'protector', label: 'Protector', holder: 'control',
        wants: [(a, b) => `${a} wants ${b} safe, whatever it costs ${a}`, (a, b) => `${b} wants to be treated as able, and to look after ${a} back`],
        moves: ['step between them and the danger', 'make a rule out of fear', 'patch them up', 'be the soft spot they do not show anyone', 'push back on being protected'] },
    { id: 'family', label: 'Family', holder: 'none',
        wants: [(a, b) => `${a} wants to keep the family whole and ${a}'s place in it`, (a, b) => `${b} wants to be seen as more than ${b}'s role`],
        moves: ['bring up an old family story', 'fall into childhood roles', 'take a side', 'do a duty with feeling behind it', 'say what the family never says'] },
    { id: 'strangers', label: 'Strangers', holder: 'none',
        wants: [(a, b) => `${a} wants to work out who ${b} is`, (a, b) => `${b} wants to give away less than ${b} learns`],
        moves: ['read something from a detail', 'test them with a small ask', 'show a little more than meant', 'guess wrong about them', 'find one thing in common'] },
    { id: 'drifting', label: 'Drifting apart', holder: 'none',
        wants: [(a, b) => `${a} wants to know if there is anything left`, (a, b) => `${b} wants the ease they used to have`],
        moves: ['a silence that used to be comfortable', 'mention how it used to be', 'try, and miss', 'find some of the old spark', 'leave early'] },
    { id: 'on_off', label: 'On and off', holder: 'none',
        wants: [(a, b) => `${a} wants ${b} back, or wants to be done for good`, (a, b) => `${b} wants the good part without the cycle`],
        moves: ['fall into it again', 'pick the old fight', 'swear this time is different', 'pull away first', 'make up too fast'] },
    { id: 'toxic', label: 'Bad for each other', holder: 'none',
        wants: [(a, b) => `${a} wants ${b} on ${a}'s terms`, (a, b) => `${b} wants ${a} to need ${b} as much`],
        moves: ['hurt them where it counts', 'make up with heat', 'keep score', 'need them out loud and hate it', 'cut a small piece of their world away'] },
    { id: 'worship', label: 'Worship', holder: 'want',
        wants: [(a, b) => `${a} wants to serve, adore and be allowed near ${b}`, (a, b) => `${b} wants to be adored, or to be seen as human`],
        moves: ['an offering', 'treat a small thing they did as holy', 'kneel, in words or in body', 'be crushed by a little disappointment', 'show them the pedestal is uncomfortable'] },
    { id: 'predator', label: 'Predator and prey', holder: 'control',
        wants: [(a, b) => `${a} wants ${b} cornered, and enjoys the hunt`, (a, b) => `${b} wants to stay a step ahead, or to turn and bite`],
        moves: ['close the distance slowly', 'let them think they got away', 'show teeth through charm', 'take the exit away', 'prey turns and stares back'] },
    { id: 'secrets', label: 'Secrets', holder: 'none',
        wants: [(a, b) => `${a} wants the secret kept, and to know what ${b} knows`, (a, b) => `${b} wants the truth, or to use it`],
        moves: ['a story that does not quite match', 'nearly tell', 'protect the lie with charm', 'find a clue', 'let them think the secret is safe'] },
    { id: 'society', label: 'Society', holder: 'none',
        wants: [(a, b) => `${a} wants to keep up appearances and still have ${b}`, (a, b) => `${b} wants to be acknowledged in the open`],
        moves: ['act proper in front of people', 'a public slight, privately repaired', 'risk a rumour', 'use manners as a weapon', 'drop the mask for one moment'] },
    { id: 'comfort', label: 'Hurt and comfort', holder: 'want',
        wants: [(a, b) => `${a} wants to take ${b}'s pain away`, (a, b) => `${b} wants to let someone in and is afraid to`],
        moves: ['look after their body', 'stay with them in silence', 'say the thing that unlocks it', 'be pushed away and stay anyway', 'let them see your own wound'] },
    { id: 'grief', label: 'Grief', holder: 'none',
        wants: [(a, b) => `${a} wants the one who is gone, and finds ${b} instead`, (a, b) => `${b} wants to reach ${a} through it`],
        moves: ['say the dead one\u2019s name', 'a reminder in an ordinary object', 'anger at the wrong person', 'laugh at a memory', 'lean on them without asking'] },
    { id: 'satire', label: 'Gaze satire', holder: 'none',
        wants: [(a, b) => `${a} wants to be seen the way ${a} imagines being seen`, (a, b) => `${b} wants to look, judge and enjoy it`],
        moves: ['look at them the way they look at others', 'take their vanity seriously, deadpan', 'grade a performance', 'let the absurdity sit without comment', 'use their self-image against them'] },
    { id: 'comedy', label: 'Dark comedy', holder: 'none',
        wants: [(a, b) => `${a} wants the plan to work`, (a, b) => `${b} wants to come through it with dignity, which is unlikely`],
        moves: ['something goes wrong in a small, terrible way', 'say the horrible thing calmly', 'get misunderstood at the worst moment', 'stick with the plan past reason', 'play the horror straight'] },
    { id: 'melodrama', label: 'Melodrama', holder: 'none',
        wants: [(a, b) => `${a} wants the truth to stay buried`, (a, b) => `${b} wants to know what everyone else seems to know`],
        moves: ['a revelation at the worst moment', 'a dramatic exit', 'a slap, or a held hand', 'the family steps in', 'a coincidence played completely straight'] },
];
export const SHAPE_BY_ID = Object.fromEntries(SHAPES.map(s => [s.id, s]));

// Groups whose cards are dark. Any card can be named dark or light outright below.
export const DARK_GROUPS = new Set(['captor', 'obsess', 'toxic', 'mind', 'clinic', 'secret']);
const GROUP_SHAPE = { captor: 'captor', obsess: 'obsession', power: 'care_control', romance: 'lovers', heat: 'heat', toxic: 'toxic', allies: 'friends',
    roles: 'family', distance: 'strangers', clinic: 'experiment', mind: 'conditioning', secret: 'secrets', society: 'society', own: 'lovers' };
// Read on a card's name and words, first match wins.
const KEY_RULES = [
    ['cat_mouse', /cat and mouse|hunt|chase|prey|stalk|final girl|dinner date|narrat/],
    ['hate_lust', /hate[- ]?(lust|sex|fuck)|enemies to lovers|angry sex|hate sex|can't stop hating|rivals in bed/],
    ['second_chance', /second chance|back after|old flame|\bexes\b|\bex\b|grovel|crematorium|hoover|win (them|her|him) back|apology tour|reunion|\bmend/],
    ['protector', /protect|bodyguard|guard|shield|grumpy guards|sunshine|touch them and die|killing for/],
    ['revenge', /revenge|vengeance|settl\w* scores|payback|avenge/],
    ['triangle', /triangle|torn between|second lead|rebound|stand-in|moonlight|jealous ex|other woman|other man/],
    ['affair', /affair|cheat|unfaithful|stolen moments|mistress|adulter|leaving them for/],
    ['contract', /contract|fake (dating|relationship)|convenience|arranged|deal\b|bargain|terms|good wife/],
    ['forbidden', /forbidden|taboo|not allowed|wrong side|off limits|noona|one perfect moment|friends who sleep/],
    ['corruption', /corrupt|ruin|\bstain|\btempt|fall from|dark(en)?ing|love[- ]?bomb|folie|consumed|power as the drug|nobody exists/],
    ['maker', /\bteach|lesson|mentor|\btutor|pupil|prot\u00e9g\u00e9|apprentice|maker|made them\b|grooming|disciple|smartest/],
    ['experiment', /experiment|specimen|subject|clinical|study|test subject|lab\b/],
    ['conditioning', /\bcondition|gaslit|gaslight|brainwash|train(ed|ing) them|rewrite|programm/],
    ['master_servant', /master|servant|\bserve\b|butler|maid|kneel|retainer|right hand/],
    ['worship', /worship|pedestal|idol|saint|holy|devot|altar|adore/],
    ['predator', /predator|leer|danger as foreplay|knife|corner/],
    ['captor', /captor|captive|kept|cage|glass box|caged|locked|prisoner|kidnap|defanged|poisoned to keep/],
    ['pining', /pin(e|ing)|unrequited|crush|longing|yearn|breadcrumb|situationship|love's fool|menhera|yandere|nice guy/],
    ['slow_burn', /slow burn|will they|almost|not yet|tension\b/],
    ['on_off', /on[- ]and[- ]off|on-off|hot and cold|again and again|break up|cycle/],
    ['rivals', /rival|compet|business cards|bicker|battle of wits|one-?up|saint and sinner/],
    ['enemies', /enem|nemesis|hostile|\bwar\b|feud|bad blood/],
    ['partners', /partner|ride or die|on the run|accomplice|\bcrimes?\b|killer couple|\bteam\b/],
    ['comfort', /comfort|hurt\/|\bnurs|\bheal|look after|caretak|\bpatch/],
    ['grief', /\bgrie|mourn|widow|\bloss\b|dead (wife|husband|lover)/],
    ['drifting', /drift|fading|gone stale|apart|distance grows/],
    ['satire', /gaze|babygirl|wet cat|himbo|manic pixie|satir/],
    ['comedy', /comedy|confessions nobody|mistaken for/],
    ['melodrama', /makjang|melodrama|birth secret|amnesia/],
    ['secrets', /secret|double life|hidden|\blies?\b|\bliar/],
];
// The new cards (and any whose words mislead the rules) name their shape outright.
export const SHAPE_BY_NAME = { ...SHAPE_30, 'On again, off again': 'on_off', 'Hate-love': 'hate_lust', 'Bully romance': 'hate_lust', 'Hatred settled': 'enemies',
    'Ruined the friendship': 'drifting', 'Contempt': 'enemies', 'Easy together': 'friends', 'Who hurt you': 'protector', 'Reaching for each other in grief': 'grief',
    "Jealous of their past": 'triangle', "Someone else's": 'triangle', 'Promised to someone else': 'forbidden', 'Old married couple': 'lovers', 'Unworthy': 'pining',
    'Waiting to be chosen': 'pining', 'Smitten': 'pining', 'Love kept to themselves': 'pining', 'Fixation': 'obsession', 'Hostage on the run': 'captor',
    'Grieving them': 'grief', 'Love like the end of the world': 'forbidden', 'Afraid and unable to leave': 'captor', 'Trauma bond': 'on_off',
    'Undressed by a look': 'satire', 'Ugly jealousy': 'triangle', 'Back to the marriage': 'affair', 'Out of wedlock': 'affair', 'The hidden one': 'affair' };
const cache = new Map();
// The shape a card sits under: [name, test, text, group, words] from the dynamics list.
export function shapeOfRow(row) {
    const key = row?.[0] ?? '';
    if (cache.has(key)) return cache.get(key);
    let id = SHAPE_BY_NAME[key];
    if (!id) {
        const hay = `${key} ${row?.[4] ?? ''}`.toLowerCase();
        id = KEY_RULES.find(([, re]) => re.test(hay))?.[0] ?? GROUP_SHAPE[row?.[3]] ?? 'strangers';
        // The rules read words: the group still wins when the rule's shape belongs to a softer world (a tender
        // romance card that mentions "locked" stays with the lovers).
        if (['romance', 'allies', 'roles'].includes(row?.[3]) && ['captor', 'predator', 'conditioning', 'experiment'].includes(id)) id = GROUP_SHAPE[row[3]];
    }
    cache.set(key, id);
    return id;
}
// Light or dark: named outright, else by group.
export const DARK_NAMES = new Set(DARK_30);
export const LIGHT_NAMES = new Set(LIGHT_30);
export const isDark = row => DARK_NAMES.has(row?.[0]) || (!LIGHT_NAMES.has(row?.[0]) && DARK_GROUPS.has(row?.[3]));

// Generic names that take their vampire wording back when a character's Facts say vampire.
export const VAMPIRE_NAMES = { 'Defanged': 'Chipped', 'Maker and made': 'Sire and childe' };

// "What they're caught in, cat and mouse: Damien wants ...; Ellie wants ...."
// who: 'n' or 'u', the holder. 4.0.7: the moves are no longer sent at all. Even offered as optional (4.0.5), a listed
// tactic reads to Opus as an instruction, and the scene ends up bent around it. Each side's want is the whole line;
// the moves stay in the data for the panel to show.
// 4.4.0: label: false sends only what each of them wants, without naming the shape.
// 4.10.2: named: [holder's wants, other's wants] as written on the Wants tab. A shape's want is generic ("wants her to
// stop fighting it and want to stay") and read to Claude as what that person is after, every reply, whatever the scene.
// With named given, a side's shape want goes only when one of that person's own wants says the same thing; neither
// side named, no line. Without named (the panel, older callers) both go as before.
const SHAPE_SKIP = new Set(['wants', 'want', 'that', 'this', 'with', 'from', 'them', 'their', 'they', 'have', 'into', 'about', 'what', 'will', 'would', 'make', 'back', 'some', 'more', 'just', 'other', 'each', 'there', 'than', 'then', 'even', 'only', 'still']);
const stem = w => w.length > 5 ? w.replace(/(?:ing|ed|es|s)$/, '') : w;
const wantWords = (t, skip) => new Set((String(t ?? '').toLowerCase().match(/[a-z']{4,}/g) ?? []).filter(w => !SHAPE_SKIP.has(w) && !skip.has(w)).map(stem));
export function namedWant(text, named = [], names = []) {
    const skip = new Set(names.flatMap(x => String(x ?? '').toLowerCase().split(/\s+/))), a = wantWords(text, skip);
    return a.size > 0 && named.some(t => { const b = wantWords(t, skip); let hit = 0; for (const w of b) if (a.has(w)) hit++; return b.size > 0 && hit >= 1 && hit / b.size >= 0.5; });
}
export function shapeLine(id, n, u, who = 'n', { label = true, named = null } = {}) {
    const s = SHAPE_BY_ID[id]; if (!s) return '';
    const [a, b] = who === 'u' ? [u, n] : [n, u];
    const parts = [s.wants[0](a, b), s.wants[1](a, b)].filter((w, i) => !named || namedWant(w, named[i] ?? [], [n, u]));
    if (!parts.length) return '';
    return label ? `what they're caught in, ${s.label.toLowerCase()}: ${parts.join('; ')}.` : named ? `${parts.join('; ')}.` : `what each wants from the other: ${parts.join('; ')}.`;
}
