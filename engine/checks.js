// Dice checks, a little like D&D: before each reply Moodweaver rolls a d20 for the skills the scene is calling
// on and adds the skill's level (\u221210 to +10) as the modifier. Claude is told the outcome in advance ("if she lies
// this reply, it fails: he sees through it"), so success and failure come from the dice and the levels, not
// from what the story would like. Contests pit one person's skill against the other's (a lie against reading
// people, sneaking against watching, a hold against slipping free); everything else is a plain check against 12.
// The seed is new for every reply, swipe and regenerate (a random salt from main.js, 1.96.3), so a re-roll really
// rolls again; it holds while one reply is written and through a continue. When the player's character loses a reading check, the narration has to hide the truth
// from the player too. Pure functions.
export const d20 = (seed, key) => {
    let h = 2166136261 ^ seed;
    for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return (Math.abs(h) % 20) + 1;
};
// Skill steadies the dice (1.96.3): from level 4 a person rolls twice and keeps the better, from 8 three times; from
// -4 they keep the worse of two, from -8 the worst of three. So the better someone is, the more often they succeed
// and the less luck matters (a natural 1 almost never comes up for an expert); the worse, the more it goes wrong.
import { COERCIVE } from './skills.js';
const DICE = level => level >= 8 ? 3 : level >= 4 ? 2 : level <= -8 ? -3 : level <= -4 ? -2 : 1;
const roll = (seed, key, level) => {
    const n = DICE(level), all = Array.from({ length: Math.abs(n) }, (_, i) => d20(seed, i ? `${key}#${i}` : key));
    return n < 0 ? Math.min(...all) : Math.max(...all);
};
// attacker skills \u2192 the skills that resist them, and how each outcome reads. {a} attacker, {d} defender.
const CONTESTS = [
    { att: ['lying', 'con_artistry', 'masking_emotions', 'manipulation', 'gaslighting', 'disguise', 'forgery', 'faking_it', 'playing_victim', 'love_bombing', 'appearances'], def: ['reading_people', 'psychology', 'psychiatry', 'intuition', 'interrogation'],
        moods: ['lying', 'compulsive_liar', 'two_faced', 'manipulative', 'manipulator', 'secretive', 'scheming', 'gaslighting', 'poker_face', 'masking_amusement', 'masking_warmth', 'masking_coldness', 'masking_emotive', 'masking_less_emotive', 'hiding_arousal', 'hiding_fear', 'hidden_heart', 'guarded'],
        verb: 'deceives', win: '{d} believes it', lose: '{d} sees through it, or senses something is off', what: 'deceiving',
        her: ['{a} lies well: nothing in face or voice gives it away', '{a} gives something away that {d} could catch'] },
    { att: ['stealth', 'hiding', 'stalking', 'pickpocketing', 'sleight_of_hand', 'drugging'], def: ['surveillance', 'intuition', 'reading_people'],
        verb: 'sneaks or palms something', win: '{d} doesn\u2019t notice', lose: '{d} notices', what: 'sneaking past',
        her: ['{a} leaves nothing for {d} to notice', '{a} leaves something {d} could notice'] },
    { att: ['seduction', 'charm', 'charisma', 'negotiation', 'salesmanship', 'begging', 'courtship', 'guilt_tripping', 'jealousy_games', 'debate'], def: ['reading_people', 'psychology', 'intuition'],
        verb: 'tries to win over or persuade', win: 'it works on {d}', lose: '{d} isn\u2019t moved, and may see the effort', what: 'persuading',
        her: ['{a} is at their most persuasive', 'the effort shows, and it comes out a little forced'] },
    { att: ['intimidation', 'interrogation', 'mental_torture', 'terrorising', 'disciplining'], def: ['masking_emotions', 'lying', 'emotional_maturity'],
        verb: 'tries to break or frighten', win: '{d} cracks or gives something away', lose: '{d} holds firm', what: 'pressuring',
        her: ['the pressure {a} puts on is real and frightening', 'the pressure comes out weaker than {a} meant'] },
    { att: ['restraining', 'rope_work', 'captivity'], def: ['escape_artistry', 'strength', 'self_defence'],
        verb: 'tries to hold or tie', win: '{d} can\u2019t get free', lose: '{d} slips loose', what: 'holding', oa: '{a} tries to hold or tie', od: '{a} is held by, and tries to get free of,' },
    { att: ['violence', 'knife_fighting', 'swordsmanship', 'ambush', 'strangling', 'blunt_weapons', 'boxing', 'martial_arts'], def: ['self_defence', 'violence', 'fitness', 'boxing', 'martial_arts'],
        verb: 'attacks', win: 'it lands on {d}', lose: '{d} gets clear or turns it', what: 'attacking', oa: '{a} fights', od: '{a} is attacked by' },
    { att: ['bratting'], def: ['brat_taming', 'domination', 'emotional_maturity'],
        verb: 'pushes the buttons of', win: '{d} rises to it, and the provocation gets the reaction it wanted', lose: '{d} stays amused and in control', what: 'provoking',
        her: ['{a}\u2019s provocation is sharp and well aimed', 'the provocation is clumsy'] },
];
// Who is doing what (1.96.4). The scene's words call a skill for everyone who has it, so when one person is masking,
// "reading people" lit up for them too. In a contest, the one doing it is the one in a matching mood (masking,
// lying, poker-faced), or else the only one whose attacking skill the scene calls while the other's defending
// skill is called. The doer's defending skills for that contest and the other person's attacking skills come off
// their lit lists, unless both are doing it. Changes the lit lists in place. people: [{ lit, moods }].
export function sideLit(people = []) {
    const [p, q] = people; if (!p || !q) return people;
    for (const c of CONTESTS) {
        const has = (x, ids) => (x.lit ?? []).some(s => ids.includes(s.id)), moody = x => Boolean(c.moods?.some(id => (x.moods?.[id] ?? 0) >= 41));
        let doers = [p, q].filter(moody);
        if (!doers.length) doers = [p, q].filter(x => has(x, c.att) && !has(x === p ? q : p, c.att) && has(x === p ? q : p, c.def));
        if (doers.length !== 1) continue;
        const [doer] = doers, other = doer === p ? q : p;
        doer.lit = (doer.lit ?? []).filter(s => !c.def.includes(s.id) || c.att.includes(s.id));
        other.lit = (other.lit ?? []).filter(s => !c.att.includes(s.id) || c.def.includes(s.id));
    }
    return people;
}
const DC = 12;
// The bar a plain check has to beat (12) moves with the story's dials (3.5.5, engine/dials.js dialEffects), and a
// Volatile or Chaos story swings wider: a 1 or 2 goes badly wrong and a 19 or 20 goes brilliantly.
// 5: worse (the danger dial's top steps) makes a miss land a shade harder: at 1 a near miss goes clearly wrong, at 2
// every miss does. cost (Bittersweet and darker endings): a plain pass comes at a price.
// 5.1.26 (her rule): a plus skill leans good. Someone with a skill above 0 can still slip, but never into disaster:
// their worst roll (a 1) goes clearly wrong, and any other miss only comes out a little wrong, whatever the dials say.
// Untrained (0) and minus skills keep the full range.
const tier = (roll, total, dc, swing = 0, worse = 0, cost = false, sheet = null) => {
    // sheet: the level on the skill sheet; feelings and state can push the level a check rolls with below it, but a plus
    // skill on the sheet keeps its floor (a tipsy good dancer still only slips).
    const level = sheet ?? total - roll;
    if (level > 0 && total < dc && roll < 20 - swing) return roll <= 1 ? 'bad' : 'fail';
    return roll <= 1 + swing && level <= 0 ? 'botch' : roll >= 20 - swing ? 'crit' : total >= dc + 8 ? 'great' : total >= dc ? (cost ? 'paid' : 'pass') : total <= dc - 8 + 4 * worse ? 'bad' : 'fail';
};
// Each tier has a few ways to say it, picked by the roll, so the same outcome isn't worded the same way every reply.
// They say how well it goes, never exactly how: that is left to the writing.
const PLAIN = {
    botch: ['goes as badly wrong as something this size can', 'backfires on them, as far as something this size can', 'goes wrong and costs them something in proportion to it'],
    bad: ['goes clearly wrong, in a way that fits what they were doing', 'misfires, and it shows', 'goes wrong in a way the other person notices'],
    fail: ['falls short or comes out a little wrong', 'half works, with a catch', 'doesn\u2019t quite land'],
    pass: ['works', 'works, more or less as meant', 'gets there'],
    paid: ['works, but it costs something', 'gets there, at a price', 'works, and something is lost on the way'],
    great: ['works well, better than expected', 'goes smoothly', 'goes better than hoped'],
    crit: ['works brilliantly', 'goes perfectly, with something extra', 'could hardly have gone better'],
};
// Against anyone else (2.0.5). Side characters have no skill lists, and a contest with them used to fall to the plain
// check against 12, so a skilled fighter won every fight and broke every hold. Now it's a contest with an unnamed
// other side: they roll too, with a hidden level that the story's "How much can go wrong" dial raises (edge 0 to 4),
// and the result only says who gets the better of it and how cleanly. Only for the physical contests (holds and
// fights); reading, lying and persuading someone else stay plain checks. Who that other person plainly is (size,
// strength, age, training, experience) is left to Claude to weigh on top. Skill helps less here than in a contest
// with the player's character: at most two dice, so a master still loses now and then.
const OTHER = [[-2, 4], [0, 5], [1, 6], [2, 7], [3, 8]];
const OPEN = {
    crit: ['{a} gets the better of it almost at once'],
    clear: ['{a} clearly has the upper hand, though it still takes effort and they fight it', '{a} comes out well ahead, not untouched'],
    edge: ['{a} gets the better of it, but not cleanly: they resist, counter or cost {a} something', '{a} edges it after a real struggle, and it costs something'],
    close: ['they get the better of it this time, and {a} pays for it', 'it goes their way, and {a} has to give ground'],
    lose: ['it goes badly against {a}', '{a} is clearly outmatched this time'],
};
const openContest = (seed, name, sk, c, side, edge = 1) => {
    const [lo, hi] = OTHER[Math.max(0, Math.min(4, edge))] ?? OTHER[1];
    const lv = lo + (d20(seed, `${name}:${sk.id}:other`) % (hi - lo + 1));
    const ra = roll(seed, `${name}:${sk.id}:open`, Math.max(-7, Math.min(7, sk.level))), rd = roll(seed, `${name}:${sk.id}:them`, lv);
    const m = (ra + sk.level) - (rd + lv);
    const t = ra === 20 && m >= 5 ? 'crit' : ra === 1 ? (m > 0 ? 'close' : 'lose') : m >= 10 ? 'clear' : m > 0 ? 'edge' : m > -7 ? 'close' : 'lose';
    return { win: m > 0, roll: ra, total: ra + sk.level, olevel: lv, oroll: rd,
        text: `If ${(side === 'a' ? c.oa : c.od).replaceAll('{a}', name)} anyone else, ${OPEN[t][ra % OPEN[t].length].replaceAll('{a}', name)}.` };
};
const contestOf = id => CONTESTS.find(c => c.oa && c.att.includes(id)) ?? CONTESTS.find(c => c.oa && c.def.includes(id));
const best = (all, ids) => all.filter(x => ids.includes(x.id)).sort((a, b) => b.level - a.level)[0];
// people: [{ name, all: skillsOf(), lit: litSkills(), moods }]; two people at most are compared (the first two).
// Returns { by, rolls }: sentences for each doer's paragraph, rolls for the panel.
// 3.5.6: odds (engine/dials.js dialEffects): tilt is the character's edge over the player's in a contest between the two
// of them, tiltDc moves each one's own bar (easier for the character, harder for the player); sharp makes lies, sneaking
// and persuading harder to pull off on anyone.
const SHARP_WHAT = new Set(['deceiving', 'sneaking past', 'persuading']);
export const dcFor = (name, { dc = DC, tiltDc = 0, player = '', char = '' } = {}) => dc + (name && name === player ? tiltDc : name && name === char ? -tiltDc : 0);
// 5: v5 (her rule): when the player's character is on the receiving end of a social contest, the roll says how well the
// attempt goes (c.her), never what she believes, feels or does. noDo: a name whose own attempts aren't rolled (her
// "Roll for your character" switch off); she can still be on the receiving end.
// Skills in play this reply: on 5 not the ones only to hand (5.1.57).
const inPlay = (lit, v5) => (lit ?? []).filter(x => !v5 || x.why !== 'context');
export function checkLines(people = [], seed = 0, { max = 3, player = '', char = '', edge = 1, dc = DC, swing = 0, tilt = 0, tiltDc = 0, sharp = 0, worse = 0, cost = false, v5 = false, noDo = '', moodWake = true, persuadeWake = true } = {}) {
    const rolls = [], used = new Set(), bar = name => dcFor(name, { dc, tiltDc, player, char });
    const lean = (a, d) => (a === char && d === player ? tilt : a === player && d === char ? -tilt : 0);
    const [p, q] = people;
    const pairs = q ? [[p, q], [q, p]] : [];
    for (const c of CONTESTS) for (const [a, d] of pairs) {
        if (noDo && a.name === noDo) continue;
        // 5.1.57: on 5 a skill only to hand (lit by the place or the dynamic, not by the moment) never rolls: charm was to
        // hand in every tender scene, so "If he tries to win over or persuade Lamb... at his most persuasive" went out
        // in a quiet bedtime moment and Claude's thinking planned "calculated warmth to make her give more".
        const litA = best(inPlay(a.lit, v5), c.att), hasA = best(a.all ?? [], c.att);
        // Persuading her rolls on 5 only when the moment is about getting her to agree to something (persuadeWake), or
        // he used it last reply.
        if (v5 && c.what === 'persuading' && d.name === player && !persuadeWake && litA?.why !== 'used') continue;
        // 5.1.55: a standing mood (secretive, guarded, a mask) alone rolled "If he deceives her (manipulation...)" every
        // reply on 5. Now on 5 it only rolls when the moment touches lying or hiding (moodWake), and the fallback skill
        // is a plain one, never a skill for working on someone (those need the moment to call them).
        const moody = moodWake && c.moods && c.moods.some(id => (a.moods?.[id] ?? 0) >= 41);
        const hasPlain = v5 ? best((a.all ?? []).filter(x => !COERCIVE.has(x.id)), c.att) : hasA;
        const sk = litA ?? (moody ? hasPlain ?? { id: c.att[0], prompt: c.att[0].replace(/_/g, ' '), level: 0 } : null);
        if (!sk) continue;
        const dk = best(d.all ?? [], c.def) ?? { id: c.def[0], prompt: c.def[0].replace(/_/g, ' '), level: 0 };
        if (!(sk.level || dk.level)) continue;
        const ra = roll(seed, `${a.name}:${sk.id}`, sk.level), rd = roll(seed, `${d.name}:${dk.id}`, dk.level);
        const ta = ra + sk.level + lean(a.name, d.name), td = rd + dk.level + (SHARP_WHAT.has(c.what) ? sharp : 0), win = ra === 20 || (ra !== 1 && ta > td);
        used.add(`${a.name}:${sk.id}`);
        rolls.push({ kind: 'contest', a: a.name, d: d.name, skill: sk.prompt ?? sk.id, level: sk.level, roll: ra, total: ta, dskill: dk.prompt ?? dk.id, dlevel: dk.level, droll: rd, dtotal: td, win, what: c.what,
            hide: win && d.name === player && c.what === 'deceiving',
            text: `If ${a.name} ${c.verb} ${d.name} (${sk.prompt ?? sk.id} against ${dk.prompt ?? dk.id}), ${(v5 && c.her && d.name === player ? `${c.her[win ? 0 : 1]}. What {d} makes of it is the player\u2019s to write` : win ? c.win : c.lose).replaceAll('{d}', d.name).replaceAll('{a}', a.name)}.${c.oa && litA ? ` ${openContest(seed, a.name, sk, c, 'a', edge).text}` : ''}` });
    }
    for (const person of people.slice(0, 2)) for (const sk of noDo && person.name === noDo ? [] : inPlay(person.lit, v5)) {
        if (used.has(`${person.name}:${sk.id}`) || rolls.some(r => r.a === person.name && r.skill === sk.prompt)) continue;
        const c = contestOf(sk.id);
        if (c) {
            const o = openContest(seed, person.name, sk, c, c.att.includes(sk.id) ? 'a' : 'd', edge);
            rolls.push({ kind: 'open', a: person.name, skill: sk.prompt, level: sk.level, roll: o.roll, total: o.total, olevel: o.olevel, oroll: o.oroll, win: o.win, text: o.text });
            continue;
        }
        const r = roll(seed, `${person.name}:${sk.id}`, sk.level), total = r + sk.level, t = tier(r, total, bar(person.name), swing, worse, cost, sk.base ?? sk.level);
        rolls.push({ kind: 'check', a: person.name, skill: sk.prompt, level: sk.level, roll: r, total, tier: t,
            text: `If ${person.name} tries ${String(sk.prompt).replace(/\s*\([^)]*\)\s*$/, '')}, it ${PLAIN[t][r % PLAIN[t].length]}.` });
    }
    // Contests first (they're the ones between the two of you), then the plain checks, worst and best rolls first.
    const order = rolls.sort((x, y) => (x.kind === 'contest' ? 0 : 1) - (y.kind === 'contest' ? 0 : 1) || Math.abs(y.total - bar(y.a)) - Math.abs(x.total - bar(x.a))).slice(0, max);
    if (!order.length) return { by: {}, rolls: [] };
    // 2.0 brief: no numbers in the note (they stay on the panel), each result in the doer's own paragraph.
    const by = {};
    for (const r of order) (by[r.a] ??= []).push(r.text);
    const fooled = order.find(r => r.hide);
    if (fooled) by[fooled.a].push(v5 ? `If that lie happens, the narration doesn\u2019t point out tells or say it\u2019s a lie; it comes out later, if at all, through what happens.` : `If that deception happens, the reader is fooled along with ${player}: it reads as true on the page, with no knowing narration or tells pointed out, and surfaces later only through what happens.`);
    return { by, rolls: order };
}

// 3.5.2: ability checks, for what nobody has a skill for. When what's on screen calls on something physical (dancing,
// balance, catching, climbing), something that takes a clear head (remembering, counting, working something out) or
// keeping your cool with people (a toast, a compliment, a straight face), and the person has no skill lit for it,
// they roll a plain d20 with a modifier from their traits, feelings and state: clumsy, drunk, tired or hurt pull it
// down; athletic, focused, composed or a genius push it up, and a hobby or interest that matches helps. Rolled only
// when something changes the odds, so it costs nothing in an ordinary scene. Like skill checks, it says how well it
// goes, never how. What counts as on screen: the player's own newest message for the player's character, the newest
// reply for everyone else.
const ABILITY = {
    physical: { label: 'tries anything physical',
        covered: ['dexterity', 'sleight_of_hand', 'strength', 'endurance', 'fitness', 'parkour', 'swimming', 'skateboarding', 'climbing', 'yoga', 'dancing', 'boxing', 'martial_arts', 'self_defence', 'bowling', 'golf', 'horse_riding', 'striptease', 'riding'],
        words: /\b(danc\w*|waltz\w*|tango|foxtrot|twirl\w*|spins?|spun|dips? (?:her|him|me)|dipped|climb\w*|balanc\w*|catch\w*|caught|throws?|threw|jump\w*|leap\w*|sprint\w*|trips? (?:over|on)|tripped|tripping|stumbl\w*|lift\w*|swim\w*|skat\w*|kick\w*|ladder|dodg\w*|steps? on|stepped on|pours?|poured|juggl\w*|tightrope|ledge|fumbl\w*|drops?|dropped)\b/i,
        mods: { clumsy: -5, ditsy: -2, careless: -1, reckless: -1, sim_couch_potato: -2, sim_unlucky: -1, sim_active: 2, sim_lucky: 1, athletic: 3, elegant: 2, composed: 1, disciplined: 1,
            adrenaline_high: 2, focused: 1, distracted: -2, tipsy: -2, drunk: -4, hazy_drunk: -3, blackout_drunk: -7, weepy_drunk: -3, punch_drunk: -2, high: -2, stoned: -2, tweaking: -1, hungover: -2,
            sleepy: -1, tired: -2, exhausted_to_the_bone: -4, grief_tired: -2, sickly: -2, sick: -2, feverish: -3, weak: -3, injured: -3, bruised: -1, sprained_ankle: -4, limping: -4, broken_bone: -5, concussed: -4, morning_sickness: -1 },
        // Traits that only count for one kind of thing.
        only: [[/danc|waltz|tango|foxtrot|twirl|spin|spun|dip/i, { sim_dance_machine: 4 }], [/swim/i, { sim_loves_swim: 3, sim_hydrophobic: -4 }], [/pour/i, { sim_natural_cook: 2 }]] },
    mental: { label: 'has to think clearly',
        covered: ['intelligence', 'mathematics', 'research', 'card_games', 'gambling', 'reading_people', 'intuition', 'surveillance', 'bookkeeping', 'record_keeping', 'history', 'literacy'],
        words: /\b(tr(?:y|ies|ying) to (?:remember|recall|work out|figure out)|can(?:'|\u2019)?t (?:remember|recall)|cannot (?:remember|recall)|memori[sz]\w*|count(?:s|ed|ing)?|calculat\w*|figur\w* (?:it )?out|work\w* (?:it )?out|puzzles?|jigsaw|riddle\w*|quiz\w*|exam|chess|concentrat\w*|maths?|sums?|directions|keeps? track|lost track|crossword|trivia)\b/i,
        mods: { genius: 5, logical: 3, bookish: 2, methodical: 2, intuitive: 1, street_smart: 2, observant: 3, focused: 3, sim_bookworm: 2, ditsy: -3, slow: -4, oblivious: -4, sim_absent_minded: -4, careless: -2, distracted: -3,
            tipsy: -1, drunk: -3, hazy_drunk: -3, blackout_drunk: -7, weepy_drunk: -2, high: -3, stoned: -3, euphoric_high: -2, tweaking: -2, hungover: -2, sleepy: -2, tired: -2, exhausted_to_the_bone: -3, feverish: -3, concussed: -5, broken_mind: -4, drinking_to_forget: -2 },
        only: [[/computer|code|phone|laptop/i, { sim_computer_whiz: 3, sim_technophobe: -4 }]] },
    social: { label: 'has to stay smooth with people',
        covered: ['charisma', 'charm', 'seduction', 'small_talk', 'wit', 'comedy', 'showmanship', 'public_speaking', 'etiquette', 'deportment', 'masking_emotions', 'courtship', 'lady_manners', 'gentleman_manners', 'acting'],
        words: /\b(toast|speech|introduc\w*|meet the|small talk|compliment\w*|straight face|keeps? (?:a |her |his |their )?(?:cool|composure)|make conversation|smooth it over)\b/i,
        mods: { charismatic: 3, suave: 3, eloquent: 2, composed: 3, even_tempered: 1, extroverted: 2, life_of_party: 2, sim_schmoozer: 3, sim_star_quality: 2, sim_irresistible: 2, social_chameleon: 2, classy: 1,
            introverted: -1, self_conscious: -3, self_doubting: -2, worrier: -2, cant_say_it: -2, dorky: -2, nerdy: -1, wallflower: -2, overexplainer: -1, sim_neurotic: -2,
            embarrassed: -2, anxious: -2, shy: -2, flustered: -2, tipsy: 1, drunk: -2, blackout_drunk: -5, high: -1 },
        only: [] },
};
// 5.1.26: phrases that use an ability word without anyone trying anything, taken out before the words are matched.
const IDIOMS = /\b(?:(?:catch\w*|caught) sight of|(?:got|get|gets|getting) caught in (?:the )?(?:rain|storm|traffic|crowd)|drops? (?:by|in|round|into (?:a |an |the |his |her |my )?(?:chair|armchair|seat|sofa|couch|bed))|kick\w* off (?:her|his|my|their) (?:shoes|heels|boots)|(?:a|offers? (?:her|him|me|them) a) lift\b|balance of power|sums? (?:it )?up|draw\w* blood|check\w* (?:her|his|my|their) (?:pulse|temperature|chart|eyes|pupils|watch|reflection|notes)|finish\w* (?:the|his|her) (?:exam|examination)|(?:catch\w*|caught) (?:her|his|my|their|its|your) (?:breath|eye|eyes|gaze|glance|reflection|attention)|breath (?:catch\w*|caught)|(?:drop\w*|lift\w*|rais\w*|throw\w*|threw|toss\w*) (?:her|his|my|their|your) (?:gaze|eyes|voice|head|chin|brow|eyebrows?)|lift\w* an eyebrow|(?:throw\w*|threw) (?:her|him|them|me|you) a (?:look|glance|smile|wink)|(?:head|room|world) (?:spin\w*|spun)|(?:catch\w*|caught) (?:up|on)|drops? (?:the subject|it)|dropped (?:the subject|it)|count\w* on|jumps? to conclusions)\b/gi;
// A feeling or trait counts more the stronger it is; a body fact (on or off) counts in full.
const weightOf = v => v >= 81 ? 1.25 : v >= 61 ? 1 : v >= 41 ? 0.75 : v > 0 ? 0.5 : 0;
const ABILITY_WORDS = {
    botch: ['goes as badly wrong as something this size can, in a way that fits who they are', 'goes wrong at the worst moment, in proportion to what they were doing'],
    bad: ['goes clearly wrong', 'goes wrong, and it shows'],
    fail: ['comes out a little wrong', 'half works, with a fumble or a slip'],
    pass: ['goes fine', 'gets there'],
    paid: ['gets there, at a price', 'works, but it costs something'],
    great: ['goes well and looks easy', 'goes smoothly'],
    crit: ['goes beautifully', 'could hardly have gone better'],
};
const stems = text => String(text ?? '').toLowerCase().split(/[^a-z]+/).filter(w => w.length >= 4).map(w => w.slice(0, 5));
// people: [{ name, moods, lit, scene, likes }]: scene is what's on screen for that person, likes their hobbies and
// interests. Returns { by, rolls }.
export function abilityLines(people = [], seed = 0, { dc = DC, swing = 0, tiltDc = 0, player = '', char = '', worse = 0, cost = false } = {}) {
    const by = {}, rolls = [];
    for (const person of people.slice(0, 3)) for (const [kind, a] of Object.entries(ABILITY)) {
        // 5.1.26: figures of speech and feelings aren't attempts (her breath catches, he drops his gaze, a country).
        const text = String(person.scene ?? '').replace(IDIOMS, ' '), hit = text.match(a.words); if (!hit) continue;
        // A skill already rolling for this person covers it (Dancing for a dance, Fitness for a climb).
        // 3.5.4: a lit skill that covers it rolls instead (its check now carries the same traits), so no second roll.
        if ((person.lit ?? []).some(sk => a.covered.includes(sk.id))) continue;
        const sentence = text.split(/(?<=[.!?\n])\s+/).find(x => a.words.test(x)) ?? '';
        const mods = { ...a.mods, ...Object.assign({}, ...a.only.filter(([rx]) => rx.test(sentence)).map(([, m]) => m)) };
        const parts = Object.entries(mods).map(([id, m]) => [id.replace(/^sim_/, '').replace(/_/g, ' '), m * weightOf(person.moods?.[id] ?? 0)]).filter(([, m]) => m);
        const lendIds = { physical: { dexterity: 0.5, fitness: 0.3, strength: 0.2, yoga: 0.3, martial_arts: 0.2 }, mental: { intelligence: 0.5, mathematics: 0.3, research: 0.2 }, social: { charm: 0.4, charisma: 0.4, wit: 0.2, etiquette: 0.2 } }[kind];
        for (const [id, w] of Object.entries(lendIds)) { const lv = (person.all ?? []).find(x => x.id === id)?.level ?? 0; if (lv) parts.push([`${id.replace(/_/g, ' ')} ${lv > 0 ? '+' : ''}${lv}`, w * lv]); }
        // A musician keeps time in a dance even with no dance skill.
        if (kind === 'physical' && /danc|waltz|tango|foxtrot/i.test(sentence) && /\b(drum\w*|piano|guitar|bass|band|music\w*|dj\w*|violin|sing\w*)\b/i.test(person.likes ?? '')) parts.push(['a musician\u2019s sense of rhythm', 1]);
        const near = new Set(stems(sentence)), like = stems(person.likes).find(w => near.has(w));
        if (like) parts.push(['their hobbies and interests', 2]);
        const mod = Math.max(-8, Math.min(8, Math.round(parts.reduce((t, [, m]) => t + m, 0))));
        if (!mod) continue;
        const r = roll(seed, `${person.name}:ability:${kind}`, mod), total = r + mod, t = tier(r, total, dcFor(person.name, { dc, tiltDc, player, char }), swing, worse, cost);
        const why = parts.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 3).map(([w]) => w).join(', ');
        const line = `If ${person.name} ${a.label} this reply (${hit[0].toLowerCase()}, say), with no skill for it and ${why} in play, it ${ABILITY_WORDS[t][r % 2]}.`;
        rolls.push({ kind: 'ability', a: person.name, skill: `${kind} (${why})`, level: mod, roll: r, total, tier: t, text: line });
        (by[person.name] ??= []).push(line);
    }
    return { by, rolls };
}

// 3.5.4: a skill check counts more than the one skill. Related skills lend a part of their level (Dexterity and Fitness
// to a dance, Drums to keeping time in one), and the same traits, feelings and body state as the ability checks pull
// it up or down (clumsy and tipsy make even a good dancer less sure). The level a check rolls with changes; the skill
// on the sheet doesn't. people: [{ lit, all, moods }] \u2192 a copy with each lit skill's check level adjusted.
const RELATED = {
    dancing: { dexterity: 0.4, fitness: 0.3, yoga: 0.3, striptease: 0.3, drums: 0.3, piano: 0.15, guitar: 0.15, bass: 0.15, music_knowledge: 0.2, djing: 0.15 },
    climbing: { strength: 0.4, fitness: 0.4, parkour: 0.4, endurance: 0.2 }, parkour: { fitness: 0.4, climbing: 0.3, dexterity: 0.3 },
    swimming: { fitness: 0.4, endurance: 0.3 }, fitness: { endurance: 0.3, strength: 0.2 }, strength: { fitness: 0.3 },
    sleight_of_hand: { dexterity: 0.5, magic_tricks: 0.4 }, pickpocketing: { dexterity: 0.4, sleight_of_hand: 0.4, stealth: 0.2 }, lockpicking: { dexterity: 0.4, mechanics: 0.2 },
    boxing: { fitness: 0.3, strength: 0.3, martial_arts: 0.3 }, martial_arts: { fitness: 0.3, dexterity: 0.2, boxing: 0.3 }, self_defence: { martial_arts: 0.4, boxing: 0.4, fitness: 0.2 },
    knife_fighting: { dexterity: 0.3, violence: 0.3 }, marksmanship: { dexterity: 0.2, gunsmithing: 0.3 }, cooking: { baking: 0.3 }, baking: { cooking: 0.3 },
    bartending: { dexterity: 0.2, charm: 0.2 }, striptease: { dancing: 0.4, seduction: 0.3 }, seduction: { charm: 0.3, charisma: 0.3, dancing: 0.1 },
    charm: { charisma: 0.3, wit: 0.2 }, small_talk: { charm: 0.3, wit: 0.2 }, public_speaking: { charisma: 0.4, showmanship: 0.3 },
    mathematics: { intelligence: 0.4, bookkeeping: 0.3 }, research: { intelligence: 0.3, literacy: 0.3 }, card_games: { mathematics: 0.3, gambling: 0.3, reading_people: 0.2 },
    drums: { dexterity: 0.2 }, piano: { dexterity: 0.3, music_knowledge: 0.2 }, guitar: { dexterity: 0.3, music_knowledge: 0.2 },
};
const kindOfSkill = id => Object.entries(ABILITY).find(([, a]) => a.covered.includes(id))?.[0] ?? '';
export function checkLevels(people = []) {
    return people.map(p => ({ ...p, lit: (p.lit ?? []).map(sk => {
        const rel = RELATED[sk.id] ?? {}, kind = kindOfSkill(sk.id);
        const lend = Object.entries(rel).reduce((t, [id, w]) => t + w * ((p.all ?? []).find(x => x.id === id)?.level ?? 0), 0);
        const mods = kind ? Object.entries(ABILITY[kind].mods).reduce((t, [id, m]) => t + m * weightOf(p.moods?.[id] ?? 0), 0) : 0;
        const level = Math.max(-10, Math.min(10, Math.round(sk.level + Math.max(-4, Math.min(4, lend)) + Math.max(-5, Math.min(5, mods * 0.6)))));
        return level === sk.level ? sk : { ...sk, level, base: sk.level };
    }) }));
}
