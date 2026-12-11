// 2.3.0: skills that meet the other person. A skill the scene calls on is weighed against what the other person
// brings: their own skills (a liar against a good reader of people, a fighter against a fighter), their traits (a
// manipulator against someone gullible or suspicious), their Mind (a manipulator who knows where it hurts), their
// strength and temper. Every skill takes part one of three ways: a contest (the adversarial ones), a fit (bed and
// care skills that answer each other), or common ground and the gap between them (everything else: both good at it,
// or one good and the other hopeless). One line a person a reply at most, named on both sides so whose is whose is
// never in doubt, and only for a skill the scene already calls on. pt: plain text helper from the prompt.
import { SKILL_GROUPS } from '../data/catalogue/skills.js';
import { skillWord } from './skills.js';

const GROUP = Object.fromEntries(SKILL_GROUPS.flatMap(g => g.rows.map(r => [r.id, g.name])));
const LABEL = Object.fromEntries(SKILL_GROUPS.flatMap(g => g.rows.map(r => [r.id, String(r.prompt ?? r.label).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())])));

// Seeing through someone: what defends against charm, lies and games.
const SEE = ['reading_people', 'intuition', 'psychology', 'psychiatry', 'interrogation', 'counselling'];
const FIGHT = ['violence', 'self_defence', 'boxing', 'martial_arts', 'knife_fighting', 'swordsmanship', 'soldiering', 'blunt_weapons', 'strangling', 'restraining', 'marksmanship', 'archery', 'ambush', 'murder'];
const EASY = ['gullible', 'trusting_nature', 'sheltered', 'innocent', 'ditsy', 'oblivious', 'people_pleaser', 'dependent', 'self_doubting', 'sim_easily_impressed', 'hopeless_romantic', 'romanticising', 'earnest', 'ingenue', 'good_girl', 'slow'];
const HARD = ['suspicious_nature', 'skeptical', 'cynical', 'jaded', 'cold_reader', 'manipulator', 'cunning', 'stubborn', 'thick_skinned', 'aloof', 'contrarian', 'paranoid'];
const FRAGILE = ['sensitive', 'worrier', 'self_conscious', 'self_doubting', 'cowardly', 'moody', 'worrier', 'dependent', 'people_pleaser'];
const STURDY = ['resilient', 'thick_skinned', 'even_tempered', 'composed', 'stubborn', 'sim_brave', 'hot_headed', 'mature'];
const CHARM = ['charisma', 'charm', 'seduction', 'courtship', 'wit', 'small_talk', 'showmanship', 'love_bombing', 'begging', 'texting', 'online_dating'];
const CON = ['lying', 'manipulation', 'gaslighting', 'con_artistry', 'salesmanship', 'playing_victim', 'guilt_tripping', 'hot_and_cold', 'jealousy_games', 'forgery', 'disguise', 'faking_it', 'acting', 'hypnosis', 'conditioning', 'brainwashing', 'isolating'];
const SCARE = ['intimidation', 'terrorising', 'mental_torture', 'interrogation', 'torture', 'silent_treatment', 'blackmail'];
const SNEAK = ['stealth', 'hiding', 'stalking', 'surveillance', 'pickpocketing', 'sleight_of_hand', 'burglary', 'body_disposal', 'drugging', 'poisoning', 'wiretapping', 'online_sleuthing'];
const HOLD = ['captivity', 'restraining', 'kidnapping', 'rope_work'];
const ARGUE = ['negotiation', 'debate', 'law', 'bribery', 'gambling', 'card_games'];
const BODY = ['strength', 'endurance', 'fitness', 'pain_tolerance', 'climbing', 'parkour', 'swimming', 'holding_liquor'];
const MINDS = ['manipulation', 'gaslighting', 'conditioning', 'brainwashing', 'hypnosis', 'love_bombing', 'guilt_tripping', 'isolating', 'mental_torture', 'hot_and_cold', 'jealousy_games', 'playing_victim', 'psychology', 'psychiatry', 'counselling', 'reading_people'];
// Skills that answer each other rather than fight: [a's skill, b's skill, what meets]. 5.1.44: said as what meets
// and what's charged in it, never how it goes; the care rows with no other half (medicine, cooking...) are cut, since
// the skill line already says he's good at it and nothing of hers met it.
const FITS = [
    ['domination', 'submission', '{a} knows how to lead and {b} knows how to follow'],
    ['topping', 'bottoming', '{a} knows how to top and {b} knows how to take it'],
    ['brat_taming', 'bratting', '{b} knows how to push and {a} knows how to answer it'],
    ['disciplining', 'submission', '{a} sets rules and {b} is good at keeping them'],
    ['praising', 'submission', '{a} knows how to give praise and {b} knows how to earn it'],
    ['aftercare', 'submission', '{a} knows how to bring {b} back down after'],
    ['reading_limits', 'bratting', '{a} can tell {b}\u2019s real limit from the play-fighting'],
];
const FIT_THEME = { domination: ['control', 'desire'], topping: ['desire'], brat_taming: ['play', 'control'], disciplining: ['control'], praising: ['pride'], aftercare: ['care'], reading_limits: ['play'] };
const best = (all, ids) => all.filter(x => ids.includes(x.id)).sort((x, y) => y.level - x.level)[0] ?? null;
const levelOf = (all, ids) => best(all, ids)?.level ?? 0;
const has = (moods, ids, at = 41) => ids.filter(id => (moods?.[id] ?? 0) >= at);
const label = (m) => String(m).replace(/_/g, ' ').replace(/^sim /, '');
// How a contest comes out, from the gap between attacker and defender.
const odds = (atk, def) => { const d = atk - def; return d >= 5 ? 'easily' : d >= 2 ? 'most of the time' : d >= -1 ? 'evenly matched, so it could go either way' : d >= -4 ? 'with difficulty' : 'hardly at all'; };

function contest(a, b, x, opts = {}) {
    const id = x.id, g = GROUP[id] ?? '', bm = b.moods ?? {}, A = a.name, B = b.name;
    // 5.1.26: on 5, whether charm, a lie, an argument or a threat works on the player's character is hers to write (the
    // dice contests say only how well it's done), so no standing odds line decides it.
    if (opts.v5 && opts.player && B === opts.player && (CHARM.includes(id) || CON.includes(id) || ARGUE.includes(id) || SCARE.includes(id))) return '';
    const easy = has(bm, EASY), hard = has(bm, HARD);
    const traitNote = easy.length ? `, and ${B} is ${label(easy[0])}` : hard.length ? `, but ${B} is ${label(hard[0])}` : '';
    const traitShift = easy.length ? 2 : hard.length ? -2 : 0;
    if (CHARM.includes(id) || CON.includes(id) || ARGUE.includes(id)) {
        const def = best(b.all, ARGUE.includes(id) ? [...ARGUE, ...SEE] : SEE), dl = def?.level ?? 0;
        const how = odds(x.level + traitShift, dl);
        return `${A}'s ${LABEL[id]} (${skillWord(x.level)}) against ${B}${def ? `'s ${LABEL[def.id]} (${skillWord(dl)})` : `, who has no knack for seeing through people`}${traitNote}: it works on ${B} ${how}`;
    }
    if (SCARE.includes(id)) {
        const nerve = has(bm, FRAGILE).length ? 2 : has(bm, STURDY).length ? -2 : 0, back = levelOf(b.all, FIGHT);
        return `${A}'s ${LABEL[id]} (${skillWord(x.level)}) against ${B}${back > 0 ? `, who can fight back (${skillWord(back)})` : ''}${nerve > 0 ? ` and rattles easily` : nerve < 0 ? ` and doesn't scare easily` : ''}: it gets to ${B} ${odds(x.level + nerve, back / 2)}`;
    }
    if (FIGHT.includes(id) || id === 'strength' || id === 'protecting') {
        const mine = Math.max(x.level, levelOf(a.all, ['strength']) - 2), theirs = Math.max(levelOf(b.all, FIGHT), levelOf(b.all, ['strength']) - 2);
        const hot = has(a.moods, ['angry', 'seething', 'explosive_rage', 'humiliated_rage', 'protective_rage', 'seeing_red'], 61).length;
        const gap = mine - theirs, who = gap >= 3 ? `${A} is far the stronger and could overpower ${B}` : gap >= 1 ? `${A} has the edge on ${B}` : gap > -1 ? `they're evenly matched` : gap > -3 ? `${B} has the edge on ${A}` : `${B} is far the stronger`;
        return `${A}'s ${LABEL[id]} (${skillWord(x.level)}) against ${B}'s ${theirs > 0 ? skillWord(theirs) : 'lack of'} fighting: ${who}${hot ? `, and ${A} is angry, so holding back takes real effort` : ''}`;
    }
    if (SNEAK.includes(id)) {
        const eye = best(b.all, ['surveillance', 'reading_people', 'intuition', 'stalking']), el = eye?.level ?? 0;
        return `${A}'s ${LABEL[id]} (${skillWord(x.level)}) against ${B}${eye ? `'s ${LABEL[eye.id]} (${skillWord(el)})` : `, who isn't watchful`}: it goes unnoticed by ${B} ${odds(x.level, el)}`;
    }
    if (HOLD.includes(id)) {
        const out = best(b.all, ['escape_artistry', 'lockpicking', 'strength', 'martial_arts']), ol = out?.level ?? 0;
        return `${A}'s ${LABEL[id]} (${skillWord(x.level)}) against ${B}${out ? `'s ${LABEL[out.id]} (${skillWord(ol)})` : ', who has no way out of it'}: it holds ${B} ${odds(x.level, ol)}`;
    }
    if (['reading_people', 'intuition'].includes(id)) {
        const mask = best(b.all, ['masking_emotions', 'lying', 'acting']), ml = mask?.level ?? 0;
        return `${A}'s ${LABEL[id]} (${skillWord(x.level)}) against ${B}${mask ? `'s ${LABEL[mask.id]} (${skillWord(ml)})` : ', who hides nothing well'}: ${A} reads ${B} ${odds(x.level, ml)}${b.masked ? `, through ${B}'s act` : ''}`;
    }
    if (id === 'masking_emotions') {
        const eye = best(b.all, SEE), el = eye?.level ?? 0;
        return `${A}'s ${LABEL[id]} (${skillWord(x.level)}) against ${B}${eye ? `'s ${LABEL[eye.id]} (${skillWord(el)})` : ', who takes faces at face value'}: ${A}'s real feelings stay hidden from ${B} ${odds(x.level, el)}`;
    }
    if (g && BODY.includes(id)) {
        const theirs = levelOf(b.all, [id]);
        return theirs ? `${A}'s ${LABEL[id]} (${skillWord(x.level)}) against ${B}'s (${skillWord(theirs)}): ${x.level > theirs ? `${A} outlasts ${B}` : x.level < theirs ? `${B} outlasts ${A}` : 'neither gives out first'}` : '';
    }
    return '';
}
function fit(a, b, x) {
    for (const [mine, theirs, text] of FITS) {
        if (x.id !== mine) continue;
        if (theirs && levelOf(b.all, [theirs]) < 3) continue;
        return text.replace(/\{a\}/g, a.name).replace(/\{b\}/g, b.name);
    }
    return '';
}
// Common ground and the gap: both good at the same thing, or one good and the other hopeless.
function shared(a, b, x) {
    const theirs = b.all.find(y => y.id === x.id);
    if (!theirs) return '';
    const comp = has(a.moods, ['competitive', 'sore_loser', 'proxy_competitor']).length || has(b.moods, ['competitive', 'sore_loser']).length;
    if (x.level >= 5 && theirs.level >= 5) return `${a.name} and ${b.name} are both good at ${LABEL[x.id]} (${skillWord(x.level)} and ${skillWord(theirs.level)}): ${comp ? 'and one of them hates to lose' : 'common ground, and each can measure the other by it'}`;
    if (x.level >= 5 && theirs.level < 0) return `${a.name} is good at ${LABEL[x.id]} (${skillWord(x.level)}) and ${b.name} is hopeless at it (${skillWord(theirs.level)}): the gap between them shows here`;
    return '';
}
// A manipulator or reader who also knows the other's Mind can press on it (or soothe it, by nature).
// 2.3.1: which part of their Mind gets noticed: weighted, not always the sorest. Stronger settings come up more, and
// anything that touches what the reader is into (their turn-ons, their traits) much more, so a man who loves an oral
// fixation spots one at once. The reply number decides, so a swipe gets the same one.
const tokens = s => new Set(String(s ?? '').toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3));
export function weightedMind(mind = [], reader = {}, seed = 0) {
    if (!mind.length) return null;
    const taste = tokens([...Object.keys(reader.prefs ?? {}).filter(k => reader.prefs[k]), ...Object.keys(reader.moods ?? {}).filter(k => reader.moods[k] >= 41)].join(' '));
    const w = mind.map(m => { const t = tokens(`${m.label} ${m.words ?? ''} ${m.id ?? ''}`), hit = [...t].some(x => taste.has(x));
        return Math.max(5, m.v) * (hit ? 4 : 1); });
    let r = (Math.imul(seed + 13, 0x9E3779B9) >>> 0) % w.reduce((t, x) => t + x, 0);
    for (let i = 0; i < mind.length; i++) { r -= w[i]; if (r < 0) return mind[i]; }
    return mind[0];
}
function mindLink(a, b, x, seed = 0) {
    if (!MINDS.includes(x.id) || x.level < 5 || !b.mind?.length) return '';
    const sore = weightedMind(b.mind, a, seed);
    return `${a.name}'s ${LABEL[x.id]} (${skillWord(x.level)}) and ${b.name}'s ${String(sore.label).toLowerCase()}: ${a.name} knows how that works in a person`;
}

// people: [{ name, all, lit, moods, mind, masked }]. Returns { name: [line] }, one line per person at most.
// 4.3.7 (audit): the dice (engine/checks.js) already settle this reply's contests. A standing odds line for the same
// two people and the same kind of contest said something different ("could go either way" next to "Lamb believes
// it"), so a contest line is left out where a roll between those two covers the same kind of thing.
const FAMILY = id => [...(CON.includes(id) ? ['deceiving', 'persuading'] : []), ...(CHARM.includes(id) || ARGUE.includes(id) ? ['persuading'] : []),
    ...(SCARE.includes(id) ? ['pressuring'] : []), ...(HOLD.includes(id) ? ['holding'] : []), ...(FIGHT.includes(id) ? ['attacking'] : []),
    ...(SNEAK.includes(id) ? ['sneaking past'] : []), ...(['reading_people', 'intuition'].includes(id) ? ['deceiving', 'sneaking past', 'persuading'] : [])];
const rolledOver = (rolled, a, b, id) => rolled.some(r => r?.kind === 'contest' && ((r.a === a && r.d === b) || (r.a === b && r.d === a)) && FAMILY(id).includes(r.what));
export function skillLinkLines(people = [], seed = 0, cap = 1, rolled = [], opts = {}) {
    const by = {};
    people.forEach((a, i) => {
        const lines = [];
        for (const b of people) {
            if (b === a) continue;
            for (const x of (a.lit ?? []).filter(k => k.level > 0)) {
                lines.push(...(opts.contestsOnly ? [rolledOver(rolled, a.name, b.name, x.id) ? '' : contest(a, b, x, opts)] : [mindLink(a, b, x, seed + i), rolledOver(rolled, a.name, b.name, x.id) ? '' : contest(a, b, x, opts), fit(a, b, x), shared(a, b, x)]).filter(Boolean));
            }
        }
        // 2.3.1: up to cap different lines (Settings \u203a Combos), taking turns from reply to reply.
        const pick = [...new Set(lines)];
        if (pick.length) by[a.name] = Array.from({ length: Math.min(cap, pick.length) }, (_, j) => `${pick[(seed + i + j) % pick.length]}.`);
    });
    return by;
}

// 5.1.44: the skill meetings for the rebuilt combos (engine/v5/meet.js). Only a skill this reply or her message calls
// on (why 'scene' or 'used'), and for a Mind it knows only when that part of her Mind shows in the scene. Contests stay
// in the skill paragraph (they're odds, not a meeting). Returns candidates: { key, kind, text, themes, halves, why }.
const THEME_OF = id => FIT_THEME[id] ?? (MINDS.includes(id) || SEE.includes(id) ? ['mind'] : CHARM.includes(id) ? ['play'] : CON.includes(id) ? ['secrecy'] : SCARE.includes(id) || HOLD.includes(id) ? ['control'] : FIGHT.includes(id) ? ['anger'] : ['pride']);
export function skillMeetings(people = [], { seed = 0, touched = () => false } = {}) {
    const out = [];
    people.forEach((a, i) => {
        for (const b of people) {
            if (b === a) continue;
            for (const x of (a.lit ?? []).filter(k => k.level > 0 && (k.why === 'scene' || k.why === 'used'))) {
                const mine = { id: `skill:${a.name}:${x.id}`, label: LABEL[x.id] }, why = `${a.name}'s ${LABEL[x.id]} called on`;
                const shown = (b.mind ?? []).filter(m => touched(m));
                if (MINDS.includes(x.id) && x.level >= 5 && shown.length) {
                    const text = mindLink(a, { ...b, mind: shown }, x, seed + i), sore = weightedMind(shown, a, seed + i);
                    if (text) out.push({ key: `mind|${a.name}|${x.id}|${b.name}|${sore.id ?? sore.label}`, kind: 'skill', text, themes: ['mind'], halves: [mine, { id: `mind:${b.name}:${sore.id ?? sore.label}`, label: String(sore.label) }], why: `${why}, and ${b.name}'s ${String(sore.label).toLowerCase()} shows` });
                }
                const f = fit(a, b, x);
                if (f) { const row = FITS.find(r => r[0] === x.id); out.push({ key: `fit|${a.name}|${x.id}|${b.name}`, kind: 'skill', text: f, themes: THEME_OF(x.id), halves: [mine, { id: `skill:${b.name}:${row[1]}`, label: LABEL[row[1]] }], why }); }
                const sh = shared(a, b, x);
                if (sh) out.push({ key: `shared|${[a.name, b.name].sort().join('|')}|${x.id}`, kind: 'skill', text: sh, themes: ['pride'], halves: [mine, { id: `skill:${b.name}:${x.id}`, label: LABEL[x.id] }], why });
            }
        }
    });
    return out;
}
