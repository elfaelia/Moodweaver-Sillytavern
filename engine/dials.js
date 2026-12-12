// The story's dials (2.0): one tap each for how wild the story runs, how much can go wrong, who drives it and how
// it ends up. They replace the Story rows that were really one ladder (Wildcards, Real stakes, No one is safe, The
// world leads, Bad ending and so on), so those rows are gone. Every step but the middle one adds one plain sentence
// to a single "How this story runs" paragraph; the middle step sends nothing.
// A step: [icon, label, what it does (panel), sentence for the note (n = the character, u = the player's)].
const TURNS = { key: 'turns', title: 'Twists', steps: [
    ['\u263e', 'Calm', 'No sudden twists; things grow slowly out of what is there.', () => 'It grows slowly out of what\u2019s already there, with no outside shocks or sudden turns.'],
    ['\u25d0', 'Steady', 'Nothing added.'],
    ['\u2726', 'Restless', 'Now and then something unexpected.', () => 'When something unplanned happens, it grows out of what\u2019s already in the scene.'],
    ['\u26a1\ufe0e', 'Volatile', 'Turns often: reversals, interruptions, impulses.', () => 'Plans can fail, people act on impulse, and things get interrupted or reversed.'],
    ['\u2604\ufe0e', 'Chaos', 'Shocks and reversals, often and hard.', () => 'Nothing is safely settled. Reversals and shocks hit hard, and each one grows out of who these people are and what has already happened.'],
] };
// The player-writes clause is left out when the drive dial already says it. Harm follows from the cause, never from
// Claude's discretion: handed a choice, Claude picks the kindest outcome.
// 2.0.16: it's about what happens, not how people treat her. Read literally, "wear her down... not mercy" made the
// people who love her the ones doing the wearing down.
const hurt = (u, led) => `Anyone can be badly hurt, ${u} included. When something that happens would injure, sicken or exhaust ${u}, it does, as hard as it really would: what was done and where they are decide the damage, not mercy, luck or a softer outcome${led ? '' : `. The player still writes ${u}\u2019s words, choices and feelings`}. Being central to the story protects no one. This is about what happens, not how people treat ${u}: each person still treats ${u} the way their nature and their feelings for ${u} decide.`;
const lead = (n, u) => `${n}, the others and the world make the big moves, and the player only writes ${u}\u2019s words and choices. When something big is coming, nobody stalls it; stop only where the next beat has to be ${u}\u2019s, never on a threshold or a question to ${u}. The reply ends on the last thing someone does or says, mid-moment, so nobody spends its final lines waiting, watching or listening for ${u}\u2019s answer.`;
const ANGST = 'For the people Claude writes: angst here is about what stays unsaid. Feelings, motives and secrets stay mostly unsaid. They show in what someone does, avoids or lets slip, never in a speech that explains them, and hinting that there\u2019s something they\u2019ll never tell gives it away just the same. Arguments tend to end unfinished, and nobody turns a fight into a confession. It isn\u2019t a fight every reply: quiet, ordinary moments and care that slips out come between the flare-ups, any distance someone keeps changes with the moment instead of repeating one move, and someone who cares shows it through what they do even while they won\u2019t say it. Angst doesn\u2019t make anyone crueler or kinder than they are.';
export const DIALS = [TURNS,
    { key: 'danger', title: 'Danger', steps: [
        ['\u2661', 'Safe', 'Fear and setbacks, but nothing lasting or deadly.', () => 'Nobody comes to lasting or deadly harm. Fear, pain and setbacks are fine, and people recover.'],
        ['\u25d0', 'Normal', 'Nothing added.'],
        ['\u2736', 'Real stakes', 'Anyone can be hurt, lose or fail.', () => 'Harm, loss and failure are real, and nobody\u2019s protected just because they matter to the story.'],
        ['\u2620\ufe0e', 'No one is safe', 'Anyone can be badly hurt, your character too.', (n, u, led) => hurt(u, led)],
        ['\u2604\ufe0e', 'Anything goes', 'Death and permanent loss are real outcomes.', (n, u, led) => `${hurt(u, led)} Death and permanent loss are real outcomes for anyone, main characters too; when a death fits, it\u2019s written, not dodged.`],
    ] },
    { key: 'drive', title: 'Who leads', steps: [
        ['\u270e', 'You lead', 'The story follows where your moves lean.', (n, u) => `Follow the player's lead: when ${u}'s moves lean the story a certain way, let it go that way rather than pulling it elsewhere. Everyone else still acts on their own wants, in character.`],
        ['\u25d0', 'Shared', 'Nothing added.'],
        ['\u2609', 'Others lead', 'Others and events make the big moves.', lead],
        ['\u27a4', 'Others push', 'The story pushes on every reply, and they go further unasked.', (n, u) => `${lead(n, u)} Keep the story moving, and when someone would go further, they do it instead of waiting for ${u} to raise it.`],
    ] },
    // 2.0.8: how much is said out loud, and how fast hurt and fights settle (her Kenny story kept confessing and
    // making up mid-argument). The angst steps also stop a character announcing that they have something to hide.
    { key: 'heart', title: 'Angst', steps: [
        ['\u2600\ufe0e', 'Said plainly', 'People say what they feel and settle things.', () => 'People mostly say what they feel, and arguments get talked through and settled when the scene allows.'],
        ['\u25d0', 'Normal', 'Nothing added.'],
        ['\u2767', 'Slow to settle', 'Hurt and fights don\u2019t settle in one scene.', () => 'Hurt and fights don\u2019t settle in one scene: people deflect, sulk, say the wrong thing or walk off, and making up comes later, once it\u2019s earned.'],
        ['\u2602\ufe0e', 'Unsaid', 'Feelings and secrets stay mostly unsaid; fights end unfinished.', () => ANGST],
        ['\u2620\ufe0e', 'Never said', 'The heart of it is never said; any confession comes out wrong or is taken back.', () => `${ANGST} What matters most stays unsaid; if one of the people Claude writes starts a confession, it comes out partial or wrong, or is taken back, and the hurt stays.`],
    ] },
    { key: 'ending', title: 'Ending', steps: [
        ['\u2600\ufe0e', 'Hopeful', 'Good endings are possible once earned.', () => 'Good endings, repair and hope stay open once the story has earned them.'],
        ['\u25d0', 'Normal', 'Nothing added.'],
        ['\u2672\ufe0e', 'Bittersweet', 'Every win costs something that matters.', () => 'Wins cost something that matters.'],
        ['\u263e', 'Grim', 'Wins cost, and no hope the story hasn\u2019t earned.', () => 'Wins cost something, and nobody gets comfort or hope the scene hasn\u2019t earned.'],
        ['\u2620\ufe0e', 'Ruin', 'It heads for defeat or ruin, with no last-minute rescue.', () => 'It\u2019s heading for defeat, corruption or ruin, and nothing rescues it at the last moment. No comfort the scene hasn\u2019t earned.'],
    ] },
    // 3.5.6: whose side the odds are on when the two of them are set against each other (she plays against villains).
    { key: 'odds', title: 'Odds', steps: [
        ['\u2661', 'Yours', 'When you two are set against each other, the odds lean your way.', (n, u) => `When ${n} and ${u} are set against each other, the odds lean ${u}\u2019s way: ${n} tends to misjudge or underestimate ${u}, and ${n}\u2019s wins against ${u} cost ${n} something.`],
        ['\u25d0', 'Even', 'Skill and the dice decide, nothing added.'],
        ['\u265b\ufe0e', 'Theirs', 'The odds lean their way against you.', (n, u) => `When ${n} and ${u} are set against each other, the odds lean ${n}\u2019s way: ${n} is usually a step ahead, and ${u}\u2019s wins against ${n} are hard-won. ${n} keeps ${n}\u2019s plans private and acts on them rather than explaining them, so the threat shows in what ${n} has already done and arranged.`],
        ['\u2620\ufe0e', 'Stacked', 'They nearly always have the upper hand against you.', (n, u) => `When ${n} and ${u} are set against each other, ${n} nearly always has the upper hand: ${n} plans ahead, reads ${u}\u2019s moves and covers ${n}\u2019s own tracks, and ${u} gets the better of ${n} only through a real mistake of ${n}\u2019s or a clever, costly move of ${u}\u2019s own. ${n} keeps ${n}\u2019s plans private and acts on them rather than explaining them, so the threat shows in what ${n} has already done and arranged.`],
    ] },
    // 3.5.6: how much people notice: lies, masks, secrets, crimes and anything out of place.
    { key: 'notice', title: 'Suspicion', steps: [
        ['\u263e', 'Easy to fool', 'Lies, masks and secrets mostly hold.', () => 'People are easy to fool: lies, masks and hidden things mostly hold unless someone slips badly.'],
        ['\u25d0', 'Normal', 'Nothing added.'],
        ['\u25c9', 'Sharp', 'People notice what doesn\u2019t add up.', () => 'People are sharp: they notice what doesn\u2019t add up, such as a story that changed, a mood that doesn\u2019t fit or something out of place, and they remember it.'],
        ['\u2609', 'Nothing gets past', 'Small slips get noticed, remembered and compared.', () => 'Little gets past anyone for long: small slips get noticed and remembered, people compare what they\u2019ve seen, and a lie or a mask has to be very good to hold.'],
    ] },
    // 3.13.5 (her ask): how much the character talks. Not in the "How this story runs" paragraph: it goes near the end,
    // after the authors, and outranks their dialogue amounts and the sample lines' length (engine/prompt.js talkLine).
    { key: 'talk', title: 'Talk', mid: 2, steps: [
        ['\u25e6', 'Few words', 'A word, a look or a nod does it.', (n) => `${n} says almost nothing: a word or a few, a look, a nod, and lets what ${n} does answer for ${n}.`],
        ['\u2026', 'Quiet', 'A sentence or two at a time, then the other person talks.', (n) => `${n} says a sentence or two at a time, then lets the other person talk, and says more only when something really matters.`],
        ['\u25d0', 'Normal', 'As much as fits the moment and their voice.'],
        ['\u275d', 'Chatty', 'Talks freely: several sentences, tangents, thinking out loud.', (n) => `${n} talks freely, several sentences at a time, with tangents, asides and thinking out loud.`],
        ['\u2756', 'Holds forth', 'Lessons, stories and speeches in full when the moment calls.', (n) => `${n} holds forth happily: when teaching, explaining, telling a story or making a point, the speech runs in full, paragraphs of it, broken up by what ${n} does.`],
    ] },
];
// 5 (her asks, Dec 7): new dials and the Difficulty preset. These are used for Moodweaver 5 characters only; classic
// keeps DIALS as it was. Names are short and plain (her rule: no "How X does Y" titles).
// Dice: the bar every roll has to beat, and how badly a miss goes. Code only, no note sentence.
const ROLLS = { key: 'rolls', title: 'Dice', steps: [
    ['\u2661', 'Easy', 'Rolls are easier.'],
    ['\u25d0', 'Normal', 'Normal rolls.'],
    ['\u2736', 'Hard', 'Rolls are harder, and near misses go clearly wrong (a plus skill still only slips).'],
    ['\u2620\ufe0e', 'Brutal', 'Rolls are much harder, and every miss goes clearly wrong (a plus skill still only slips).'],
] };
// Stress: how fast it builds, how close breaking points sit, how easily coping slips, how fast cravings build.
const STRAIN = { key: 'strain', title: 'Stress', steps: [
    ['\u2661', 'Light', 'Stress builds slowly and breaking points are far off.'],
    ['\u25d0', 'Normal', 'Normal stress.'],
    ['\u2736', 'Heavy', 'Stress builds faster and breaking points come sooner.'],
    ['\u2620\ufe0e', 'Crushing', 'Stress piles up fast, breaking points come early, coping slips more.'],
] };
const BODY = { key: 'body', title: 'Body', steps: [
    ['\u2661', 'Light', 'Needs build slowly, small hurts pass quickly.', () => 'Tiredness, hunger and small hurts pass quickly and rarely get in the way.'],
    ['\u25d0', 'Normal', 'Needs and injuries as normal.'],
    ['\u2736', 'Real', 'Needs build faster, hurts take their real time.', () => 'Tiredness, hunger, pain and need show, and now and then get in the way. Hurts take their real time to heal.'],
    ['\u2620\ufe0e', 'Gruelling', 'Needs hit hard; injuries last and get in the way.', () => 'Exhaustion, hunger, pain and injury wear people down and get in the way of what they try. Nothing heals by the next scene.'],
] };
const WORLD = { key: 'world', title: 'World', steps: [
    ['\u263e', 'Looks away', 'Neighbours, police and gossip rarely notice.', () => 'Outside the scene, people look away: neighbours, gossip, police and institutions rarely notice or act.'],
    ['\u25d0', 'Normal', 'Neighbours, police and gossip as normal.'],
    ['\u25c9', 'Watchful', 'People talk, reputations move, police notice.', () => 'Outside the scene, people watch: neighbours talk, reputations rise and fall with what people do in public, and police and institutions notice what\u2019s out of place.'],
    ['\u2609', 'Unforgiving', 'Gossip spreads, reputations break, police act.', () => 'Outside the scene, people watch and don\u2019t forgive: gossip spreads, reputations break fast and stay broken, and police and institutions act on what they learn.'],
] };
// Time replaces the Scene pace switch. Its sentence goes where the scene-pace line went (engine/prompt.js).
export const TIME = { key: 'time', title: 'Time', steps: [
    ['\u263e', 'Slow', 'Moment by moment, nothing skipped.'],
    ['\u25d0', 'Normal', 'Quiet scenes can stay quiet; stuck ones move on.'],
    ['\u27a4', 'Fast', 'Dull stretches are skipped in a line.'],
    ['\u2604\ufe0e', 'Skips ahead', 'Hours or days can pass between scenes.'],
] };
// Bond speed is the character's Pace (bond.pace), shown here; its own step is not stored in the dials.
export const BOND_SPEED = { key: 'pace', title: 'Bond speed', steps: [
    ['\u263e', 'Slow burn', 'Feelings and bonds move slowly and fade slowly.'],
    ['\u25d0', 'Steady', 'The default.'],
    ['\u2726', 'Quick', 'Feelings and bonds move quickly and fade quickly.'],
    ['\u26a1\ufe0e', 'Volatile', 'Big swings every reply.'],
] };
export const PACE_KEYS = ['slow', 'steady', 'quick', 'volatile'];
const FADE = { key: 'fade', title: 'Mood fade', steps: [
    ['\u2026', 'Fast', 'Passing moods fade faster than bond speed says.'],
    ['\u25d0', 'Normal', 'Follows bond speed.'],
    ['\u2767', 'Slow', 'Hurt and anger last longer.'],
] };
// 5: how much of what someone feels underneath goes in the note, and how close to the surface it's put (per character).
// It never changes what is true, only how much is said.
export const VIVID = { key: 'vivid', title: 'Feelings', steps: [
    ['\u263e', 'Subtle', 'Fewer feelings sent, put as quiet.'],
    ['\u25d0', 'Normal', 'Nothing added.'],
    ['\u2600\ufe0e', 'Vivid', 'More feelings sent, put as close to the surface.'],
] };
export const VIVID_KEYS = ['subtle', 'measured', 'vivid'];
// Difficulty: one tap sets every dial under it (her ask: like a game's difficulty, with fine-tuning underneath).
// Each preset is the step for [rolls, danger, odds, notice, body, world, strain].
export const DIFF_KEYS = ['rolls', 'danger', 'odds', 'notice', 'body', 'world', 'strain'];
export const DIFF_PRESETS = [
    [0, 0, 0, 0, 0, 0, 0],
    [1, 1, 1, 1, 1, 1, 1],
    [2, 2, 2, 2, 2, 2, 2],
    [2, 3, 2, 2, 3, 3, 2],
    [3, 4, 3, 3, 3, 3, 3],
];
export const DIFFICULTY = { key: 'difficulty', title: 'Difficulty', steps: [
    ['\u2661', 'Easy', 'Things tend to go your way.'],
    ['\u25d0', 'Normal', 'Every dial in the middle.'],
    ['\u2736', 'Hard', 'Harder rolls, real harm, sharper people, more stress.'],
    ['\u2620\ufe0e', 'Brutal', 'Anyone can be badly hurt; the body and the world are harsh.'],
    ['\u2604\ufe0e', 'Merciless', 'Death is on the table and everything is stacked against you.'],
] };
// Which preset matches the dials now, or -1 (Custom).
export function diffNow(story) { return DIFF_PRESETS.findIndex(p => p.every((v, i) => stepOf(story, DIFF_KEYS[i]) === v)); }
const MIDDLE = 1;
// 5.1.32 (her ask, Dec 11): replies kept opening with two paragraphs before anyone spoke. Where the character's first
// spoken line comes, under Talk; Varies picks one each reply (the opening line, the first paragraph or the second), so it
// isn't always the same. Sent in the fresh part of the note, only when it's off Normal, and never makes anyone speak.
export const SPEECH = { key: 'speech', title: 'Where talk starts', mid: 2, def: 3, steps: [
    ['\u275d', 'Opens', 'When they speak, the reply opens with their words.'],
    ['\u00b6', 'First paragraph', 'When they speak, their first words come in the opening paragraph.'],
    ['\u25d0', 'Normal', 'Nothing added.'],
    ['\u2248', 'Varies', 'A different place each reply: the opening line, the first paragraph or the second.'],
] };
export function speechStartLine(story, n, seed = 0) {
    if (!story?.enabled) return '';
    let at = stepOf(story, 'speech'); if (at === 2) return '';
    if (at === 3) { const r = Math.abs(Math.trunc(seed)) % 100; at = r < 25 ? 0 : r < 65 ? 1 : 4; }
    return at === 0 ? `If ${n} speaks this reply, the reply opens with ${n}'s words, with no lead-in.`
        : at === 1 ? `If ${n} speaks this reply, ${n}'s first words come in the opening paragraph.`
        : `If ${n} speaks this reply, one short paragraph of action or setting comes first and ${n}'s first words come in the second paragraph.`;
}
export const DIALS5 = [ROLLS, STRAIN, BODY, WORLD, TIME, FADE, VIVID, DIFFICULTY, SPEECH];
const ALL_EXTRA = () => DIALS5;
const midOf = key => [...DIALS, ...ALL_EXTRA()].find(d => d.key === key)?.mid ?? MIDDLE;
// How often a wildcard (picked by Moodweaver, so it's truly random) lands at each step of the first dial, out of 100.
export const DIAL_WILD = [0, 0, 15, 30, 50]; // 5: the wording no longer adds its own surprises, so the code's chance carries a little more
// The first dial lives in state.dial (it came first); the others in state.dials.
// 5.1.35: a dial can start somewhere other than its middle (def). Where talk starts starts on Varies: on Normal it sent
// nothing, so her "two paragraphs before anyone speaks" never changed unless she found the dial.
const defOf = key => [...DIALS, ...ALL_EXTRA()].find(d => d.key === key)?.def;
export const stepOf = (story, key) => { const v = key === 'turns' ? story?.dial : story?.dials?.[key]; return Number.isInteger(v) ? v : defOf(key) ?? midOf(key); };

// The rows the dials replaced, and the step each one moves its dial to when an old chat (or a starter blend) had it on.
const OLD_ROWS = {
    turns: { wildcards: 2 },
    danger: { real_stakes: 2, player_not_safe: 3, no_one_safe: 3, death_on_the_table: 4 },
    drive: { world_leads: 2, escalates_alone: 3 },
    ending: { costly_wins: 2, no_unearned_hope: 3, bad_ending: 4 },
};
export const DIAL_ROWS = new Set(Object.values(OLD_ROWS).flatMap(Object.keys));
export function dialsFromMoods(moods = {}) {
    const out = {};
    for (const [key, rows] of Object.entries(OLD_ROWS)) {
        let at = MIDDLE;
        for (const [id, step] of Object.entries(rows)) if ((moods[id] ?? 0) > 0) at = Math.max(at, step);
        // Strong or higher meant more: the world pushing every reply, and wildcards landing often.
        if (key === 'drive' && (moods.world_leads ?? 0) >= 61) at = 3;
        if (key === 'turns' && moods.wildcards > 0) at = moods.wildcards >= 50 ? 4 : moods.wildcards >= 25 ? 3 : 2;
        out[key] = at;
    }
    return out;
}
export function cleanDials(dials, moods) {
    const from = dials && typeof dials === 'object' ? null : dialsFromMoods(moods);
    return Object.fromEntries([...DIALS.filter(d => d !== TURNS), ...ALL_EXTRA()].map(d => { const v = from ? from[d.key] : dials[d.key];
        return [d.key, Number.isInteger(v) && v >= 0 && v < d.steps.length ? v : d.mid ?? MIDDLE]; }));
}
export const cleanTurns = (dial, moods) => [0, 1, 2, 3, 4].includes(dial) ? dial : dialsFromMoods(moods).turns;
// The note's paragraph: one sentence per dial that's off the middle, or ''.
export const talkLine = (story, n) => { const s = DIALS.find(d => d.key === 'talk').steps[stepOf(story, 'talk')]?.[3]?.(n);
    return s ? `How much ${n} talks, set by the player: ${s} This sets how much ${n} says, over any author's dialogue style, the length of ${n}'s sample lines or earlier replies; the words stay in ${n}'s own register whatever the amount.` : ''; };
export function dialParagraph(story, n, u, opts = {}) {
    // 5: Body and World add their sentences; Time goes where the scene-pace line goes (timeLine).
    const list = [...DIALS.filter(d => d.key !== 'talk'), ...(opts.v5 ? [BODY, WORLD] : [])];
    // 5.1.57: on 5 the Odds sentence goes only while the two are set against each other (opts.atOdds); every reply it
    // framed him as a schemer working against her ("the threat shows in what he has already arranged") in tender scenes.
    const led = stepOf(story, 'drive') >= 2, lines = list.filter(d => !(opts.v5 && d.key === 'odds' && opts.atOdds === false)).map(d => d.steps[stepOf(story, d.key)]?.[3]?.(n, u, led)).filter(Boolean);
    // 2.0.10: the dials set the weather, and each person meets it as who they are (her protective Kenny had turned
    // Angst into insults every reply). 5.1.57 (her words: hard dials "shouldn't mean actually ruining my relationship for
    // literally no reason, or being an asshole for no reason"): they set what happens and how hard things are, never how
    // these people feel about each other.
    return lines.length ? `Story dials: ${lines.join(' ')} These set what happens and how hard things are, not how anyone feels about anyone: each person meets it in their own way, through who they are and what is between them, and nobody turns cold, cruel or against someone they care about without a cause in the story itself.` : '';
}

// 3.5.6: what the dials do beyond the note's paragraph, in numbers. Checks: the bar a plain check has to beat (danger,
// ending), wider swings (turns), the odds between the two of them (odds) and how hard lies and sneaking are to pull off
// (notice). Stress: how fast it builds (danger) and how fast it lets out (how feelings come out). Crime heat: how fast it
// builds on the character (odds, notice).
const at = (list, i) => list[i] ?? list[MIDDLE];
// The 5 additions apply to Moodweaver 5 characters only (opts.v5), so a character on classic plays as in 4.11.
export function dialEffects(story, opts = {}) {
    const V = opts.v5 === true, on = Boolean(story?.enabled), s = key => on ? stepOf(story, key) : midOf(key);
    const danger = s('danger'), ending = s('ending'), turns = on ? stepOf(story, 'turns') : MIDDLE, odds = s('odds'), notice = s('notice'), heart = s('heart'), drive = s('drive');
    const rolls = s('rolls'), strain = s('strain'), body = s('body'), world = s('world'), time = s('time'), fade = s('fade');
    return {
        // 5: the dice bar comes from the Dice dial alone (danger and ending no longer move it quietly).
        dc: V ? 12 + at([-2, 0, 2, 4], rolls) : 12 + at([-2, 0, 1, 2, 3], danger) + at([-1, 0, 0, 1, 1], ending),
        swing: turns >= 4 && V ? 2 : turns >= 3 ? 1 : 0, edge: danger,
        tilt: at([-3, 0, 3, 6], odds), tiltDc: at([-1, 0, 1, 2], odds), sharp: at([-2, 0, 2, 4], notice),
        pressure: V ? at(['never', 'fit', 'more', 'more'], world) : at(['red', 'fit', 'more', 'more'], notice),
        clocks: at([0.85, 1, 1.15, 1.3, 1.5], turns) * (V ? at([1, 1, 1.15, 1.3], drive) : 1),
        // Offstage lives and time between scenes: who leads and the Time dial.
        drift: V ? at([1, 1, 1.15, 1.3], drive) * at([0.8, 1, 1.2, 1.5], time) : 1,
        heal: V ? at([1.3, 1, 0.8, 0.6, 0.4], danger) * at([1.3, 1, 0.85, 0.7], body) : at([1.3, 1, 0.8, 0.65, 0.5], danger),
        stressBuild: V ? at([0.8, 1, 1.15, 1.3], strain) : at([0.8, 1, 1.1, 1.2, 1.3], danger), stressRest: at([1.3, 1, 0.75, 0.6, 0.5], heart),
        heat: at([1.3, 1, 0.75, 0.5], odds) * (V ? at([0.7, 1, 1.25, 1.5], world) : at([0.7, 1, 1.25, 1.5], notice)),
        // 3.13.9: stress reads heat without the odds, so tilting the odds never calms them down.
        heatStress: V ? at([0.7, 1, 1.25, 1.5], world) : at([0.7, 1, 1.25, 1.5], notice),
        // worse: a miss lands a shade harder (Dice). cost: from Bittersweet up, a plain success comes at a price.
        // comboRest: replies a combo or clash rests (Twists). spot: mask slips and secrets get noticed (Suspicion).
        // 5: story hours between small body moments (a need coming up briefly), from the Body dial.
        bodyEvery: at([10, 6, 4, 3], body),
        worse: V ? at([0, 0, 1, 2], rolls) : 0, cost: V && ending >= 2, comboRest: at([8, 5, 4, 3, 2], turns), spot: at([0.6, 1, 1.4, 1.8], notice),
        // Stress dial: how close breaking points sit (added to the tipping line), how fast coping slips, cravings build.
        tipShift: V ? at([10, 0, -5, -10], strain) : 0, slipRate: V ? at([0.7, 1, 1.3, 1.6], strain) : 1, crave: V ? at([0.8, 1, 1.2, 1.4], strain) : 1,
        // Body dial: how fast needs drain. Passing moods: how long they last next to bond speed.
        needs: V ? at(['gentle', 'normal', 'harsh', 'harsh'], body) : null, fade: V ? at([0.6, 1, 1.8], fade) : 1,
        time,
    };
}
// 5: what a step does underneath, for the panel (so the dials read like game settings). '' at the middle step.
const times = (x, what) => x === 1 ? '' : x < 1 ? `${what} ${(1 / x).toFixed(1).replace(/\.0$/, '')}\u00d7 slower` : `${what} ${x.toFixed(2).replace(/0$/, '').replace(/\.0$/, '')}\u00d7 faster`;
const signed = v => v > 0 ? `+${v}` : `${v}`;
export function dialEffectText(key, step) {
    const story = k => ({ enabled: true, dial: k === 'turns' ? step : MIDDLE, dials: { [k]: step } });
    const o = { v5: true }, fx = dialEffects(story(key), o), base = dialEffects({ enabled: true }, o);
    const out = [];
    if (fx.dc !== base.dc) out.push(`dice bar ${signed(fx.dc - base.dc)}`);
    if (key === 'rolls' && fx.worse) out.push(fx.worse > 1 ? 'every miss without a plus skill goes clearly wrong' : 'near misses without a plus skill go clearly wrong');
    if (key === 'turns') { if (fx.swing) out.push(fx.swing > 1 ? 'dice swing very wide' : 'dice swing wider'); if (fx.comboRest !== base.comboRest) out.push(`combos every ${fx.comboRest} replies at most`); const w = DIAL_WILD[step]; if (w) out.push(`wildcard ${w}% of replies`); if (fx.clocks !== 1) out.push(times(fx.clocks, 'clocks')); }
    if (key === 'danger') { if (fx.heal !== 1) out.push(fx.heal > 1 ? 'injuries heal faster' : times(fx.heal, 'injuries heal')); if (fx.edge !== base.edge) out.push(fx.edge > base.edge ? 'opponents with no skills set fight harder' : 'opponents with no skills set are weaker'); }
    if (key === 'strain') { if (fx.stressBuild !== 1) out.push(times(fx.stressBuild, 'stress builds')); if (fx.tipShift) out.push(fx.tipShift < 0 ? 'breaking points come sooner' : 'breaking points come later'); if (fx.slipRate !== 1) out.push(times(fx.slipRate, 'coping slips')); if (fx.crave !== 1) out.push(times(fx.crave, 'cravings build')); }
    if (key === 'body') { if (fx.needs !== 'normal') out.push(`needs drain ${fx.needs === 'gentle' ? 'slower' : 'faster'}`); if (fx.heal !== 1) out.push(fx.heal > 1 ? 'hurts heal faster' : times(fx.heal, 'hurts heal')); }
    if (key === 'world') { if (fx.pressure !== 'fit') out.push(fx.pressure === 'never' ? 'no pressure from outside over crimes' : 'more pressure from outside over crimes'); if (fx.heat !== 1) out.push(times(fx.heat, 'crime heat builds')); }
    if (key === 'time' && fx.drift !== 1) out.push(times(fx.drift, 'offscreen lives'));
    if (key === 'fade' && fx.fade !== 1) out.push(times(1 / fx.fade, 'passing moods fade'));
    if (key === 'drive' && fx.drift !== 1) out.push(times(fx.clocks, 'clocks and offscreen lives'));
    if (key === 'heart' && fx.stressRest !== 1) out.push(fx.stressRest > 1 ? 'stress lets out faster' : times(fx.stressRest, 'stress lets out'));
    if (key === 'ending' && fx.cost) out.push('a plain success comes at a price');
    if (key === 'odds' && fx.tilt) out.push(`the character's edge in contests ${signed(fx.tilt)}`, `your dice bar ${signed(fx.tiltDc)}, theirs ${signed(-fx.tiltDc)}`, times(fx.heat, 'their crime heat builds'));
    if (key === 'notice' && fx.sharp) out.push(`lies and sneaking ${Math.abs(fx.sharp)} ${fx.sharp > 0 ? 'harder' : 'easier'} to pull off`, fx.spot > 1 ? 'slips and secrets spotted sooner' : 'slips and secrets go unseen longer');
    return out.filter(Boolean).join(' \u00b7 ');
}

// 5: the Time dial's line, in place of the scene-pace line. p: engine/pacing.js pacing() (asked, stuck, why).
const OPEN_END = 'it ends when something in the story ends it.';
export function timeLine(p = {}, step = MIDDLE) {
    if (p.asked) return ` The player has asked to move on: take the scene where they asked, out of what is already here; ${OPEN_END}`;
    if (p.stuck && step >= 1) return ` The scene has circled for a while (${p.why}): it can move on now, out of what is already here, and ${OPEN_END}`;
    if (step === 0) return ` The scene takes its time: moment by moment, nothing skipped, and a quiet scene can stay quiet as long as it lasts; the people in it still want things and act on them, and ${OPEN_END}`;
    if (step === 2) return ` The scene keeps moving: dull stretches pass in a line, and once a beat has played out the story goes to the next thing that matters; ${OPEN_END}`;
    if (step >= 3) return ` The scene keeps moving: dull stretches pass in a line, and between scenes time can jump, with hours or days passing when nothing in between needs showing; ${OPEN_END}`;
    return ` The scene goes at its own pace and stays open: a quiet scene can stay quiet, the people in it still want things and act on them, and ${OPEN_END}`;
}
// Whether a scene counts as stuck at this Time step: Slow only when the player asks; Fast and Skips ahead when the
// replies repeat or the scene's make-up stays flat (either one); Normal needs both, as before.
export const stuckAt = (p, step = MIDDLE) => Boolean(p?.asked || (step === 0 ? false : step >= 2 ? (p?.repeat || p?.same) : (p?.repeat && p?.same)));
