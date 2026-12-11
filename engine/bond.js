// Sims-style bond meters between a character and the player's character (1.33.0; 1.34.0 adds Trust,
// Power, a named dynamic and sparked turn-ons). The numbers arrive on the reply's hidden weave line
// (weave.js). 1.36.0: the steps are read straight from the chat every time, one per reply that still
// exists, so swipes, edits and deletions can't leave anything behind. No extra request is ever made.
import { blend as liftBlend, blendDir as liftDir } from './v5/meters5.js';
import { clamp, pt } from './util.js';
import { stripWeave, traitKey } from './weave.js';
import { TURN_BY_ID } from './turns.js';
import { RELATIONSHIP_BY_ID } from './relationships.js';
import { cleanMore, computeMore, moreLines, MORE_METERS } from './meters.js';
import { pronounize } from './pronouns.js';
import { cleanSides, computeSides, sideWords, undertows, pullOf } from './sides.js';
import { AFTER_AFTER, AFTER_FREE, AFTER_OF, DYNAMICS, DYNAMIC_GROUPS, NEEDS_SEX, NEEDS_THREAT, THREAT_WORDS, DYN_MERGED, ROLE_FROM, SLOW_ONLY } from '../data/catalogue/dynamics.js';
import { ROLE_BY_ID } from '../data/catalogue/roles.js';
import { NATURE_ROWS } from './nature.js';
import { layerCombos } from './combos.js';
import { matchDynamic, fill } from './dynamics.js';
import { MOODS } from '../data/catalogue.js';
import { shapeOfRow, isDark } from '../data/catalogue/shapes.js';
import { stringKey } from './strings.js';
import { cleanClocks } from './clocks.js';
const MOOD_CATEGORY = new Map(MOODS.map(m => [m.id, m.category]));
export const stripBond = stripWeave;
// f friendship, r romance, t trust, p control (who really holds it; + is the character), l pull (who is
// hooked on whom; + means the player is hooked on the character). Control was "power" in 1.34.
export const METERS = ['f', 'r', 't', 'p', 'l'];

// 1.91.6: one word per star (four each side of the middle), so no two stars read the same.
const FRIEND_LEVELS = [[85, 'Best friends'], [60, 'Close friends'], [35, 'Good friends'], [1, 'Friendly'], [0, 'Acquaintances'], [-34, 'Cool toward them'], [-59, 'Disliked'], [-84, 'Hostile'], [-100, 'Enemies']];
const ROMANCE_LEVELS = [[85, 'Soulmates'], [60, 'In love'], [35, 'Sweethearts'], [1, 'A spark'], [0, 'No spark'], [-34, 'Not interested'], [-59, 'Put off'], [-84, 'Turned off'], [-100, 'Repulsed']];
const TRUST_LEVELS = [[85, 'Complete'], [60, 'Trusting'], [35, 'Mostly trusts'], [1, 'Cautious'], [0, 'Unsure'], [-34, 'Doubtful'], [-59, 'Wary'], [-84, 'Suspicious'], [-100, 'None']];
const levelOf = (levels, v) => levels.find(([min]) => v >= min)?.[1] ?? levels.at(-1)[1];
// Control and pull are balances, so their words name who has them.
const controlWord = (v, n, u) => { const a = Math.abs(v), who = v > 0 ? n : u; return a < 10 ? 'Even' : a >= 85 ? `${who} holds all of it` : a >= 60 ? `${who} holds it` : a >= 35 ? `${who} has the upper hand` : `${who} has the edge`; };
const pullWord = (v, n, u) => { const a = Math.abs(v), [x, y] = v > 0 ? [u, n] : [n, u]; return a < 10 ? 'Even' : a >= 85 ? `${x} can\u2019t do without ${y}` : a >= 60 ? `${x} is hooked on ${y}` : a >= 35 ? `${x} needs ${y} more` : `${x} leans toward ${y}`; };

// Your relationship sliders count as well as the meters, so "intense: obsessed" and a low
// romance meter can't send Claude two different stories. Same four axes, -100..100.
const ROMANCE_OFF = new Set(['not_attracted', 'finds_plain', 'finds_ugly', 'turned_off_by', 'finds_creepy', 'grossed_out']);
const FRIEND_SHARED = ['friends', 'best_friends', 'childhood_friends', 'platonic_soulmates', 'chosen_family', 'ride_or_die'];
const OWN_AXIS = new Set(['trusts', 'distrusts', 'suspicious_of', 'fears']);
const ROMANCE_SHARED = ['dating', 'engaged', 'married', 'soulmates', 'lovers', 'mutual_pining', 'slow_burn'];
// Theirs is the player's own side toward the character (Lamb \u2192 Easterman), so a player who has
// the character on a string counts toward Pull, and one who holds the keys counts toward Control.
const CONTROL = [['controls'], ['dominates'], ['captor_of'], ['keeps_them'], ['guardian_of', 0.6], ['doctor_of', 0.5], ['employs_in_house', 0.6], ['lets_them_win', 0.5], ['snaps_back', 0.6], ['deals_to', 0.4]];
const UNDER = [['submits_to'], ['captive_of'], ['in_service_to', 0.6], ['ward_of', 0.6], ['patient_of', 0.5], ['fears', 0.5], ['buys_from', 0.4]];
// Holding someone emotionally, and being held.
const HOLDS = [['on_a_string'], ['upper_hand'], ['rations_affection', 0.8], ['sweet_talks', 0.6], ['plays_helpless', 0.6], ['talks_down', 0.5], ['gets_soft_side', 0.5]];
const HELD = [['idolises'], ['at_their_mercy'], ['indulges', 0.8], ['walks_on_eggshells', 0.8], ['above_spouse', 0.7], ['lets_them_win', 0.5], ['undone_by_tears', 0.8], ['comes_running', 0.8], ['cant_stay_angry', 0.6]];
export function sliderAxes(moods = {}, shared = {}, theirs = {}) {
    const peak = test => Math.max(0, ...Object.entries(moods).filter(([id, v]) => v > 0 && test(RELATIONSHIP_BY_ID[id], id)).map(([, v]) => v));
    const ids = (list, from = moods) => Math.max(0, ...list.map(([id, w = 1]) => Math.round((from?.[id] ?? 0) * w)));
    const both = list => Math.max(0, ...list.map(id => shared[id] ?? 0));
    return {
        // Trust and fear have their own axes, so they don't count as liking or disliking too.
        f: Math.max(peak((t, id) => t?.category === 'Friendship & trust' && id !== 'trusts'), both(FRIEND_SHARED)) - peak((t, id) => t?.category === 'Dislike & hostility' && !OWN_AXIS.has(id)),
        // In dark romance obsession and possession are the romance, so they count toward it.
        r: Math.max(peak((t, id) => t?.category === 'Attraction & romance' && !ROMANCE_OFF.has(id)), both(ROMANCE_SHARED), ids([['obsessed', 0.85], ['possessive', 0.85], ['devoted', 0.85], ['above_spouse', 0.8]])) - peak((t, id) => ROMANCE_OFF.has(id)),
        t: ids([['trusts']]) - ids([['distrusts'], ['suspicious_of']]),
        // Real control: who holds the keys, the money, the freedom. Either side can say so.
        p: Math.max(ids(CONTROL), ids(UNDER, theirs)) - Math.max(ids(UNDER), ids(CONTROL, theirs)),
        // Pull: who is hooked on whom. + means the player is hooked on the character.
        l: Math.max(ids(HOLDS), ids(HELD, theirs)) - Math.max(ids(HELD), ids(HOLDS, theirs)),
    };
}
// Where a slider says more than the meter, it pulls the dynamic toward it.
// A pinned meter is the player's word, so it always wins.
// Unless the last few replies have been pushing that meter the other way: then the story wins over
// a slider set long ago (Easterman bathing Lamb and making the demands can't stay "worship" forever).
// How much the sliders weigh is set per chat (TIES): light lets the story lead, strong holds to what you set.
export const TIES = {
    light: { label: 'Light', weight: 0.4, against: 3, hint: 'the story leads; your sliders are a starting point' },
    balanced: { label: 'Balanced', weight: 0.6, against: 5, hint: 'the default' },
    strong: { label: 'Strong', weight: 0.85, against: 9, hint: 'what you set holds unless the story keeps pushing' },
};
const blend = (v, axes, pins = {}, trend = {}, ties = TIES.balanced) => !axes ? v : Object.fromEntries(METERS.map(k => {
    const against = Math.sign(trend[k] ?? 0) !== 0 && Math.sign(trend[k]) !== Math.sign(axes[k] ?? 0) && Math.abs(trend[k]) >= ties.against;
    return [k, pins[k] === null && !against && Math.abs(axes[k] ?? 0) > Math.abs(v[k]) ? Math.round(v[k] * (1 - ties.weight) + axes[k] * ties.weight) : v[k]];
}));
// How fast things move in this chat. cap: the biggest step one reply can make. window and lean: how
// many recent replies the named dynamic leans on, and how hard, so a turn in the scene shows up quickly
// without the meters themselves jumping.
export const PACE = {
    slow: { label: 'Slow burn', cap: 5, window: 10, lean: 0.5, hint: 'for scenes that run fifty replies or more' },
    steady: { label: 'Steady', cap: 10, window: 6, lean: 1, hint: 'the default' },
    quick: { label: 'Quick scenes', cap: 20, window: 4, lean: 1.5, hint: 'for scenes of around ten replies' },
    volatile: { label: 'Volatile', cap: 25, window: 3, lean: 2, hint: 'big swings every reply' },
};
// How far the last few replies can pull the main dynamic, and how many replies the one underneath looks back over.
// 2.3.0: the pick rotates among close fits this often (replies); sexual dynamics stay with the scene, never underneath.
const ROTATE_EVERY = { slow: 8, steady: 5, quick: 3, volatile: 2 }, UNDER_SKIP = new Set(['heat']);
const SCENE_PULL = 60, SCENE_GAIN = 3, UNDER_WINDOW = { slow: 16, steady: 12, quick: 8, volatile: 6 }, STORY_HOLD = { slow: 12, steady: 6, quick: 4, volatile: 3 };
export const paceOf = bond => PACE[bond?.pace] ?? PACE.steady;
export { DYNAMIC_GROUPS };
// Every dynamic: [name, test, cue, group, keys, covers].
export const dynamicRows = () => DYNAMICS;
// Dynamics renamed so they fit any story (1.84.2: "Reagent" is one game's word). Saved picks follow the new name.
const DYN_RENAMED = { 'Reagent and keeper': 'Subject and keeper', ...DYN_MERGED };
export { SLOW_ONLY };
const groupTone = Object.fromEntries(DYNAMIC_GROUPS.map(([id, , , tone]) => [id, tone]));
const asDynamic = (row, n, u) => ({ name: fill(row[0], n, u), key: row[0], cue: pronounize(row[2](n, u), n, u), group: row[3] ?? 'own', tone: groupTone[row[3]] ?? 'rose', covers: row[5] ?? [], shape: shapeOfRow(row), dark: isDark(row) });
// A name the story or the reader wrote that isn't in the catalogue still works, in its own words.
const freeDynamic = (text, n, u) => {
    const t = String(text).replace(/\s+/g, ' ').trim().slice(0, 40), name = t.charAt(0).toUpperCase() + t.slice(1);
    return { name, key: name, cue: `${n} and ${u}: ${t.toLowerCase()}. It decides how they act together: who gives way, what gets said and how close they stand`, group: 'own', tone: 'rose', covers: [], shape: shapeOfRow([name, null, null, 'own', t]), dark: false };
};
// What's on the cards right now that suits some kinds of dynamic more than others: { groups: { group: 0..1 },
// ties: Set of tie ids }. Built in replies.js (bondAxes) from both people's moods, their ties and a mood clash.
// A mood family leans toward these kinds of dynamic.
const FAMILY_LEAN = {
    desire: ['heat'], closeness: ['romance'], love: ['romance'], attachment: ['obsess'], cold: ['distance', 'secret'], cruel: ['toxic', 'captor', 'mind'],
    angry: ['toxic', 'allies'], scared: ['captor', 'mind'], bold: ['power', 'allies'], happy: ['romance', 'allies'], masks: ['secret', 'society'], sad: ['distance', 'toxic'],
    headspace: ['mind'], bed_roles: ['power', 'heat'], psychosexual: ['heat', 'toxic'],
    // Mind tab groups, at clear or above.
    psy_complexes: ['obsess', 'power'], psy_personality: ['toxic', 'mind', 'power'], psy_attachment: ['obsess', 'toxic'], psy_trauma: ['captor', 'mind'],
    psy_psychosis: ['obsess', 'mind'], psy_anxiety: ['distance'], psy_defences: ['secret'], psy_schools: ['mind'], psy_old: ['clinic', 'society'], psy_strengths: ['romance', 'allies'],
    // 2.0.19: the families that leaned nowhere. Calm and energy are mostly someone's own state, so only the single
    // feelings below point anywhere; how someone wants and what draws them lean toward heat.
    sexual_nature: ['heat'], attraction: ['heat'], psy_impulse: ['toxic'], psy_thinking: ['mind'],
};
// Single feelings that point somewhere their family doesn't.
const MOOD_LEAN = {
    clinic: ['hysteria', 'neurasthenia', 'frigidity', 'nymphomania', 'sexual_psychopath', 'nervous_breakdown', 'florence_nightingale_effect', 'clinical', 'taking_notes', 'clinical_cruelty', 'curious', 'morbid_curiosity', 'bedside_manner', 'experimenter_role', 'experimenter_role', 'medicated', 'sedated', 'hospital_ward', 'playing_god'],
    mind: ['observant', 'detective_mind', 'observant', 'gaslighting', 'manipulative', 'hypnotised', 'brainwashed', 'conditioned', 'conditioning', 'dissociating', 'in_denial', 'mindfuck', 'confused', 'disoriented', 'performing_obedience'],
    secret: ['false_self', 'divided_self', 'compartmentalising', 'lying', 'hiding_evidence', 'false_persona', 'fear_of_being_found_out', 'covering_for_them', 'hiding_it_from_family', 'secretive', 'plausible_deniability', 'blackmailing'],
    obsess: ['erotomania', 'romantic_delusion', 'borderline', 'anxious_attachment', 'lima_syndrome', 'florence_nightingale_effect', 'mirror_hunger', 'monomania'],
    // 2.0.19: calm, energy and attraction feelings that point at a kind of dynamic.
    power: ['deliberate', 'planning', 'expectant', 'clearheaded', 'god_complexed', 'saviour_complex', 'napoleon_complex', 'father_complex', 'electra_complex', 'moves_against', 'predatory_patience', 'one_step_ahead', 'in_control', 'stern', 'businesslike', 'measured_patience', 'obedience_arousal'],
    captor: ['eerily_calm', 'calm_after_violence', 'stockholm_syndrome', 'lima_syndrome', 'identifies_with_aggressor', 'fawns', 'predatory_patience', 'fear_arousal', 'one_step_behind'],
    romance: ['calm', 'content', 'at_ease_with_them', 'sleepy_contentment', 'relieved', 'care_as_foreplay', 'bond_fuelled_attraction', 'reciprocal_desire', 'peaceful'],
    roles: ['teaching', 'patient'],
    distance: ['stoic', 'cautious', 'bored', 'apathetic', 'bored', 'socially_drained', 'distance_fuelled_desire', 'unflappable'],
    allies: ['vigilant', 'second_wind', 'competitive_attraction', 'banter_fuelled_attraction', 'running_on_spite', 'feral_energy'],
    toxic: ['pent_up', 'running_hot', 'frantic', 'explosive_rage', 'attraction_to_contrast', 'post_violence_lust'],
    heat: ['sated', 'languid', 'pent_up', 'don_juan_complex', 'losing_control_arousal', 'novelty_led_desire', 'sex_compulsion'],
    society: ['keeps_up_appearances', 'keeps_up_appearances', 'polite_smile', 'gritted_politeness', 'stiff_upper_lip', 'gossipy', 'traditional', 'status_panic', 'married_status', 'engaged_status', 'persona_bound', 'madonna_whore_complex'],
};
const MOOD_LEAN_BY_ID = new Map();
for (const [g, ids] of Object.entries(MOOD_LEAN)) for (const id of ids) MOOD_LEAN_BY_ID.set(id, [...(MOOD_LEAN_BY_ID.get(id) ?? []), g]);
// Ties (either side, or both ways) that lean toward a kind of dynamic.
const TIE_LEAN = {
    captor: ['captor_of', 'captive_of', 'keeps_them', 'captor_captive', 'gilded_cage', 'spoiled_captive', 'held_by_threat', 'stockholm'],
    power: ['has_power_over', 'under_power', 'boss_of', 'works_for', 'dominates', 'submits_to', 'controls', 'power_imbalance', 'employs_in_house', 'in_service_to'],
    obsess: ['obsessed', 'theyre_mine', 'cant_let_go', 'idolises', 'stalks', 'wants_to_capture', 'obsessive_love', 'mutually_possessive', 'worship_and_ruin', 'folie_a_deux'],
    romance: ['in_love', 'loves', 'smitten', 'crush', 'courting', 'dating', 'engaged', 'married', 'lovers', 'slow_burn', 'mutual_pining', 'soulmates'],
    heat: ['lusts_after', 'finds_hot', 'turned_on_by', 'friends_with_benefits', 'fast_chemistry_slow_trust', 'casual', 'addicted_to_each_other'],
    toxic: ['toxic', 'on_off', 'love_hate', 'trauma_bond', 'hate_need', 'push_and_pull', 'love_bomb_cycle', 'bad_blood', 'codependent_pair', 'resents', 'hurt_by'],
    allies: ['rival', 'rivals', 'enemies', 'frenemies', 'partners_in_crime', 'ride_or_die', 'comrades', 'teammates', 'reluctant_allies', 'bonnie_and_clyde'],
    roles: ['parent_of', 'child_of', 'guardian_of', 'ward_of', 'siblings', 'family', 'mentor', 'student_of', 'teacher_of', 'in_laws', 'co_parents'],
    distance: ['strangers', 'acquaintances', 'avoids', 'cold_shoulder', 'estranged_family', 'exes', 'growing_apart', 'long_distance'],
    clinic: ['doctor_of', 'patient_of', 'scientist_and_subject', 'studies', 'creator_of', 'creation_of', 'nurses', 'nurse_and_wreck'],
    mind: ['manipulates', 'wants_to_mould', 'wants_to_break', 'wants_to_corrupt', 'made_to_need', 'brings_out_worst'],
    secret: ['affair', 'secret_relationship', 'hides_life_from', 'never_told', 'mutual_blackmail', 'shared_alibi', 'pretend_strangers', 'covers_for', 'killer_couple', 'knows_what_they_are'],
    society: ['arranged_marriage', 'marriage_of_convenience', 'class_divide', 'neighbours', 'office_romance', 'fake_dating', 'forbidden_love', 'courting_pair'],
};
// moods: [his, yours]; ties: { id: value } from every side; clash: a group the current mood clash leans to;
// text: the latest replies, whose words lift dynamics with matching keywords.
export function dynamicLean(moods = [], ties = {}, clash = '', text = '') {
    const score = {}, add = (g, w) => { score[g] = (score[g] ?? 0) + w; };
    for (const st of moods) for (const [id, v] of Object.entries(st ?? {})) {
        if (v < 41) continue;
        const w = v >= 61 ? 1 : 0.6;
        for (const g of FAMILY_LEAN[MOOD_CATEGORY.get(id)] ?? []) add(g, w);
        for (const g of MOOD_LEAN_BY_ID.get(id) ?? []) add(g, w * 1.5);
    }
    const tieSet = new Set(Object.entries(ties).filter(([, v]) => v >= 41).map(([id]) => id));
    for (const [g, ids] of Object.entries(TIE_LEAN)) for (const id of ids) if (tieSet.has(id)) add(g, 2);
    if (clash) add(clash, 2);
    // Spread out to 0..1 against the strongest, so one busy card can't swamp the meters.
    const top = Math.max(1, ...Object.values(score));
    const words = new Set(String(text).toLowerCase().replace(/<[^>]*>/g, ' ').split(/[^a-z']+/).filter(w => w.length > 3).map(keyStem));
    return { groups: Object.fromEntries(Object.entries(score).map(([g, v]) => [g, v / top])), ties: tieSet, words };
}
const keyStem = w => w.replace(/(ing|ed|es|s)$/, '');
// 2.5.0: a threat dynamic with no threat in the latest replies (words read: only when there are replies to read).
const THREAT_STEMS = new Set(THREAT_WORDS.map(keyStem));
const noThreat = (name, words) => NEEDS_THREAT.has(name) && Boolean(words?.size) && ![...words].some(w => THREAT_STEMS.has(w));
// Each row's keywords, stemmed, read once.
const ROW_WORDS = new Map();
const rowWords = row => { let w = ROW_WORDS.get(row); if (!w) ROW_WORDS.set(row, w = new Set(String(row[4] ?? '').toLowerCase().split(/[^a-z']+/).filter(x => x.length > 3).map(keyStem))); return w; };
// How far context can lift a row: a fully favoured kind can beat rows up to this share of the list ahead of it,
// at Steady pace. Quicker paces let the moods of the moment steer more, slower ones less (lean.weight).
import { sigScore, signatureNeeds, SIG_WEIGHT } from './signatures.js';
const EARLY_LEAN = 0.8, EARLY_PENALTY = 0.6;
const LEAN_WEIGHT = 0.55, TIE_WEIGHT = 0.3, PICK_WEIGHT = 2, WORD_WEIGHT = 0.1, ORDER_WEIGHT = 0.7, ROTATE_MARGIN = 0.3;
// fixed: a dynamic the player chose; it replaces the automatic reading. pool: names the player picked for
// this pair; those come first. lean: dynamicLean(). skip: a group to leave out (the secondary dynamic).
// Every row whose test passes is scored: earlier (more specific) rows score higher, and lean lifts the kinds
// that fit what's on the cards. "Strangers" always passes, so there's always an answer.
// ban: names that can't come up (the ones you switched off, and for the scene's dynamic the long-history ones).
// Every row that fits, best first: [{ row, score }]. Used for the pick and for the "fits now" shortlist.
export function rankDynamics(d, pool = [], lean = null, skip = '', ban = null) {
    const rows = dynamicRows(), picked = new Set(pool), len = rows.length, out = [];
    rows.forEach((row, i) => {
        const [name, test, , group, , covers] = row;
        if (!test || (ban?.has(name) && name !== 'Strangers') || (skip && group === skip && name !== 'Strangers') || (lean?.noGroups?.has(group) && name !== 'Strangers') || (NEEDS_SEX.has(name) && !d.sx) || noThreat(name, lean?.words)) return;
        const meterOk = test(d);
        // Only rows whose description rests on two things or more can gather two signs, so the rest stop here.
        if (!meterOk && (!lean?.sig || name === 'Strangers' || Object.keys(signatureNeeds(row)).length + (group === 'toxic' ? 1 : 0) < 2)) return;
        // Strangers is the fallback when nothing else fits: the scene never lifts it over a row that does.
        const ctx = name === 'Strangers' ? null : lean;
        // 4.9.0: the dynamic's signature against what is known about the pair. Ruled out only when what it rests on
        // is known to be absent (and never when you picked it yourself); otherwise it leans the score.
        const sg = name === 'Strangers' ? null : sigScore(row, lean?.sig, d);
        if (sg && !sg.ok && !picked.has(name)) return;
        // 4.10.0: the story can be ahead of the numbers. A row the meters don't reach yet still comes in when what
        // is known fits it strongly (two signs or more, a strong lean), at a cost, so it wins only where nothing the
        // meters reach fits the scene better. Marked early.
        if (!meterOk && !(sg && sg.lean >= EARLY_LEAN && sg.signs.length >= 2)) return;
        // 2.3.0: list order counts for less (ORDER_WEIGHT) and the scene's own words for more, so the scene steers.
        const score = (picked.has(name) ? PICK_WEIGHT : 0) + (1 - i / len) * ORDER_WEIGHT + (ctx?.groups?.[group] ?? 0) * LEAN_WEIGHT * (ctx?.weight ?? 1)
            + ((covers ?? []).some(id => ctx?.ties?.has(id)) ? TIE_WEIGHT : 0)
            + (ctx?.words?.size ? Math.min(4, [...rowWords(row)].filter(w => ctx.words.has(w)).length) * WORD_WEIGHT : 0)
            + (sg ? sg.lean * SIG_WEIGHT : 0) - (meterOk ? 0 : EARLY_PENALTY);
        out.push({ row, score: name === 'Strangers' ? -1 : score, ...(meterOk ? {} : { early: true }) });
    });
    return out.sort((a, b) => b.score - a.score);
}
function dynamicOf(d, n = 'one', u = 'the other', fixed = '', pool = [], lean = null, skip = '', ban = null) {
    if (fixed) { const row = dynamicRows().find(([dn]) => dn === fixed); return row ? asDynamic(row, n, u) : freeDynamic(fixed, n, u); }
    const ranked = rankDynamics(d, pool, lean, skip, ban);
    // 2.3.0: no looping. Every few replies (lean.turn) the pick moves to another dynamic that fits almost as well
    // (within ROTATE_MARGIN of the best), so a long scene shows more than one side of them and a scene type that
    // comes back doesn't bring back the same dynamic. The reply count decides, so a swipe gets the same one.
    let best = ranked[0];
    if (lean?.turn !== undefined && ranked.length > 1) {
        const close = ranked.filter(x => x.score >= ranked[0].score - ROTATE_MARGIN && x.score > 0).slice(0, 4);
        if (close.length > 1) best = close[(Math.imul(lean.turn + 7, 0x9E3779B9) >>> 0) % close.length];
    }
    return best.early ? { ...asDynamic(best.row, n, u), early: true } : asDynamic(best.row, n, u);
}
// The best-fitting dynamics right now, for the one-tap shortlist and the story's choices.
export function dynamicShortlist(d, n, u, pool = [], lean = null, ban = null, k = 6, skip = '') {
    return rankDynamics(d, pool, lean, skip, ban).filter(x => x.row[0] !== 'Strangers').slice(0, k).map(x => x.early ? { ...asDynamic(x.row, n, u), early: true } : asDynamic(x.row, n, u));
}
// The story's newest call on the dynamic (a hidden line's "dynamic:"), or the scene reader's if that's newer.
// Read from the replies still in the chat, so a swipe takes its call with it.
function storyCall(bond, all = []) {
    let at = -1, text = '';
    for (let i = all.length - 1; i >= 0; i--) if (all[i].s?.dy) { at = i; text = all[i].s.dy; break; }
    const r = bond?.read;
    if (r?.name) {
        let ri = r.key ? all.findIndex(x => x.key === r.key) : -1;
        if (ri < 0 && r.key) for (let i = all.length - 1; i >= 0; i--) if (all[i].pos <= r.pos) { ri = i; break; }
        if (ri >= at) return { text: r.name, at: ri, by: 'reader', ago: Math.max(0, all.length - 1 - ri) };
    }
    return text ? { text, at, by: 'story', ago: all.length - 1 - at } : null;
}
// What the story said, as a catalogue dynamic. With picks, only those count.
// 2.0.69: hard no's that hold even when the story names the dynamic: it can't call someone obsessed or possessive
// "secure in them".
const VETO = { 'Secure in them': d => d.ob >= 40 || d.po >= 40 || d.dp >= 40 };
function resolveCall(text, n, u, pool = [], slept = true, ban = null, d = null, words = null, sig = null) {
    // 4.9.0: the story can't call it a captivity dynamic once the story itself has said nobody is held (signatures).
    const gated = name => { const r = dynamicRows().find(x => x[0] === name); return Boolean(sig && r && !pool.includes(name) && !sigScore(r, sig, d ?? {}).ok); };
    const hit = d ? matchDynamic(text, dynamicRows(), n, u) : null; if (hit && (VETO[hit[0]]?.(d) || noThreat(hit[0], words) || gated(hit[0]))) return null;
    const rows = dynamicRows().filter(r => (slept || !NEEDS_SEX.has(r[0])) && !ban?.has(r[0]) && !(d && VETO[r[0]]?.(d))), picked = pool.length ? rows.filter(r => pool.includes(r[0])) : rows;
    const row = matchDynamic(text, picked, n, u);
    if (row) return asDynamic(row, n, u);
    return pool.length ? null : freeDynamic(text, n, u);
}

// Who they are: [{ id, dir }] from data/catalogue/roles.js; dir says who is {a} ('n' the character, 'u' you). Up to three.
export function cleanRoles(list = []) {
    const seen = new Set();
    return list.filter(x => x && ROLE_BY_ID[x.id]).map(x => ({ id: x.id, dir: ROLE_BY_ID[x.id][3] || x.dir !== 'u' ? 'n' : 'u' }))
        .filter(x => !seen.has(x.id + x.dir) && seen.add(x.id + x.dir)).slice(0, 3);
}
// 2.5.1: how many replies each dynamic has been live (now or underneath), and at which reply it last was:
// { name: [count, lastReply] }. Later chapters (AFTERMATH) open once their parent has run AFTER_AFTER replies.
const cleanBeen = v => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, x]) => DYNAMICS.some(r => r[0] === k) && Array.isArray(x)).slice(-80)
    .map(([k, [c, at]]) => [k, [Math.max(0, Math.round(Number(c) || 0)), Math.round(Number(at) || 0)]]));
export function noteBeen(bond, names, at) {
    bond.been ??= {};
    for (const name of new Set(names.filter(Boolean))) { const [c, last] = bond.been[name] ?? [0, -1]; if (last !== at) bond.been[name] = [c + 1, at]; }
}
export const chapterOpen = (bond, name) => !AFTER_OF[name] || AFTER_FREE.has(name) || (bond?.been?.[AFTER_OF[name]]?.[0] ?? 0) >= AFTER_AFTER;
export function cleanBond(raw = {}, on = true) {
    const b = raw && typeof raw === 'object' ? raw : {};
    const n = v => clamp(Math.round(Number(v) || 0), -100, 100);
    const pin = v => v === null || v === undefined || v === '' ? null : n(v);
    const text = (v, max = 40) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
    const step = v => clamp(Math.round(Number(v) || 0), -10, 10);
    const steps = {};
    for (const [i, s] of Object.entries(b.steps ?? {})) if (/^\d+$/.test(i) && s && typeof s === 'object')
        steps[i] = { f: step(s.f), r: step(s.r), t: step(s.t), p: step(s.p), l: step(s.l), thinks: (Array.isArray(s.thinks) ? s.thinks : []).map(t => text(t)).filter(Boolean).slice(0, 3),
            sparks: (Array.isArray(s.sparks) ? s.sparks : []).map(x => ({ text: text(x?.text, 60), off: x?.off === true, id: TURN_BY_ID[x?.id] ? x.id : '', trait: text(x?.trait, 60) })).filter(x => x.text).slice(0, 3) };
    const keep = Object.keys(steps).map(Number).sort((a, c) => c - a).slice(0, 120);
    // A dragged meter is an anchor: "it stood at v just after this reply".
    const anchors = {};
    for (const k of METERS) {
        const a = b.anchors?.[k];
        if (a && typeof a === 'object' && Number.isFinite(Number(a.v))) anchors[k] = { v: n(a.v), key: text(a.key, 120), pos: Math.max(-1, Math.round(Number(a.pos) || 0)) };
    }
    const pool0 = [...new Set((Array.isArray(b.pool) ? b.pool : []).map(x => text(x, 60)).map(x => DYN_RENAMED[x] ?? x).filter(x => x && !ROLE_FROM[x]))].slice(0, 240);
    const converted = !Array.isArray(b.blocked) && pool0.length > 0;
    return {
        on: typeof b.on === 'boolean' ? b.on : on, extra: b.extra !== false, fixed: DYN_RENAMED[text(b.fixed, 60)] ?? text(b.fixed, 60),
        // Who names the dynamic (story: the reply's hidden line; meters: the numbers), your picks for
        // this pair, how fast things move, and the scene reader's last call.
        // Meters is the default now that feelings feed the meters; Story costs a line of instructions a reply.
        // One pace for everything this character feels here: meters, feelings (MOOD_PACE) and desire.
        under: b.under !== false, opposites: b.opposites === true, been: cleanBeen(b.been), mode: b.mode === 'story' ? 'story' : 'meters', pace: PACE[b.pace] ? b.pace : 'steady', nudge: b.nudge !== false, ties: TIES[b.ties] ? b.ties : 'balanced', offered: Array.isArray(b.offered) ? b.offered.filter(x => typeof x === 'string').slice(-40) : [],
        // Pronouns for the lines Claude reads (auto guesses from the card and persona).
        pn: ['he', 'she', 'they'].includes(b.pn) ? b.pn : 'auto', pu: ['he', 'she', 'they'].includes(b.pu) ? b.pu : 'auto',
        // 2.0.51: picks became an on/off catalogue. An older chat's picks turn everything it didn't pick off, once.
        pool: converted ? [] : pool0,
        blocked: converted ? DYNAMICS.map(r => r[0]).filter(x => x !== 'Strangers' && !pool0.includes(x)) : [...new Set((Array.isArray(b.blocked) ? b.blocked : []).map(x => text(x, 60)).map(x => DYN_RENAMED[x] ?? x).filter(Boolean))],
        // Who they are to each other (up to three from the list, plus one typed), and the slower layers when you pick them.
        roles: cleanRoles([...(Array.isArray(b.roles) ? b.roles : []), ...[b.fixed, ...(Array.isArray(b.pool) ? b.pool : [])].map(x => ROLE_FROM[text(x, 60)]).filter(Boolean).map(([id, dir]) => ({ id, dir }))]),
        roleText: text(b.roleText, 160), underFixed: DYN_RENAMED[text(b.underFixed, 60)] ?? text(b.underFixed, 60),
        natureFixed: b.natureFixed && NATURE_ROWS.some(r => r[0] === b.natureFixed.name) ? { name: b.natureFixed.name, dir: b.natureFixed.dir === 'u' ? 'u' : 'n' } : null,
        read: b.read && typeof b.read === 'object' && text(b.read.name, 60) ? { name: text(b.read.name, 60), why: text(b.read.why, 160), key: text(b.read.key, 120), pos: Math.round(Number(b.read.pos) || -1) } : null,
        v: b.v === 2 ? 2 : 1, anchors,
        base: Object.fromEntries(METERS.map(k => [k, n(b.base?.[k])])),
        pins: Object.fromEntries(METERS.map(k => [k, pin(b.pins?.[k])])),
        steps: b.v === 2 ? {} : Object.fromEntries(keep.map(i => [i, steps[i]])),
        muted: [...new Set((b.muted ?? []).map(t => text(t).toLowerCase()).filter(Boolean))].slice(0, 30),
        own: [...new Set((b.own ?? []).map(t => text(t)).filter(Boolean))].slice(0, 6),
        desire: cleanDesire(b.desire), more: cleanMore(b.more),
        // 3.0: the two sides (engine/sides.js); a chat from before starts both where its meters started.
        // 3.1: strings, clocks and the shelf set by hand (the story's come from the chat), what was let go, and which
        // shape held at each reply (for the shape's clock).
        strings: (Array.isArray(b.strings) ? b.strings : []).filter(x => x && text(x.text, 90) && ['n', 'u'].includes(x.holder)).slice(-12).map(x => ({ key: text(x.key, 12) || stringKey(`${x.holder}:${x.text}`), holder: x.holder, text: text(x.text, 90), at: Number.isFinite(x.at) ? x.at : -1, spent: Number.isFinite(x.spent) ? x.spent : null })),
        stringsSpent: Object.fromEntries(Object.entries(b.stringsSpent && typeof b.stringsSpent === 'object' ? b.stringsSpent : {}).filter(([k, v]) => text(k, 12) && Number.isFinite(v)).slice(-40)),
        stringsGone: [...new Set((Array.isArray(b.stringsGone) ? b.stringsGone : []).map(x => text(x, 12)).filter(Boolean))].slice(-40),
        clocks: cleanClocks(b.clocks), clocksGone: [...new Set((Array.isArray(b.clocksGone) ? b.clocksGone : []).map(x => text(x, 40)).filter(Boolean))].slice(-30),
        shelf: (Array.isArray(b.shelf) ? b.shelf : []).filter(x => x && text(x.text, 60)).slice(-10).map(x => ({ key: text(x.key, 40) || text(x.text, 40).toLowerCase(), text: text(x.text, 60), at: Number.isFinite(x.at) ? x.at : -1 })),
        shelfGone: [...new Set((Array.isArray(b.shelfGone) ? b.shelfGone : []).map(x => text(x, 40)).filter(Boolean))].slice(-40),
        payoff: b.payoff && text(b.payoff.key, 40) ? { key: text(b.payoff.key, 40), pos: Number.isFinite(b.payoff.pos) ? b.payoff.pos : -1 } : null,
        loreSaved: (Array.isArray(b.loreSaved) ? b.loreSaved : []).map(x => text(x, 40)).filter(Boolean).slice(-80),
        loreSkipped: (Array.isArray(b.loreSkipped) ? b.loreSkipped : []).map(x => text(x, 40)).filter(Boolean).slice(-80),
        shapeAt: Object.fromEntries(Object.entries(b.shapeAt && typeof b.shapeAt === 'object' ? b.shapeAt : {}).filter(([k, v]) => /^\d+$/.test(k) && typeof v === 'string').slice(-40).map(([k, v]) => [k, v.slice(0, 20)])),
        sides: cleanSides(b.sides, Object.fromEntries(METERS.map(k => [k, n(b.base?.[k])]))),
        // 3.13.15: where they started (engine/starts.js): which start, set by you or found by itself, and when.
        start: b.start && typeof b.start === 'object' && /^[a-z]{2,12}$/.test(b.start.id) ? { id: b.start.id, by: b.start.by === 'auto' ? 'auto' : 'you', pos: Math.max(-1, Math.round(Number(b.start.pos) || 0)), why: text(b.start.why, 160), ...(b.start.lean ? { lean: text(b.start.lean, 160) } : {}) } : null,
    };
}
// Older saves kept steps by message number; they're still readable for the one-time move to 1.36.
export const storedSteps = (bond, chatLength = Infinity) => Object.entries(bond?.steps ?? {}).map(([i, s]) => ({ pos: Number(i), key: `i${i}`, s }))
    .filter(x => x.pos < chatLength).sort((a, c) => a.pos - c.pos);
// Where a meter starts: its anchor if it has one (just after the reply it was set on, or where that
// reply used to be), otherwise its base before the first reply.
function startOf(bond, k, steps) {
    const a = bond.anchors?.[k];
    if (!a) return [bond.base[k] ?? 0, 0];
    let at = a.key ? steps.findIndex(x => x.key === a.key) : -1;
    if (at < 0 && a.key) for (let i = steps.length - 1; i >= 0; i--) if (steps[i].pos < a.pos) { at = i; break; }
    return [a.v, at + 1];
}
// A meter fills and drains like a Sims bar: each reply moves it from where it is, and it can't go
// past the ends, so a long run of good replies doesn't bank hundreds of points against the next fight.
function meterValue(bond, k, steps) {
    if (bond.pins?.[k] !== null && bond.pins?.[k] !== undefined) return bond.pins[k];
    let [v, from] = startOf(bond, k, steps);
    const cap = paceOf(bond).cap;
    for (let i = from; i < steps.length; i++) v = clamp(v + clamp(steps[i].s?.[k] ?? 0, -cap, cap), -100, 100);
    return v;
}
// list: [{ pos, key, s }] oldest first, read from the chat. Without one, older stored steps are used.
export function computeBond(bond, chatLength = Infinity, n = 'one', u = 'the other', axes = null, list = null, raw = false) {
    const all = Array.isArray(list) ? list : storedSteps(bond, chatLength);
    const steps = all.map(x => [x.pos, x.s]);
    const v = Object.fromEntries(METERS.map(k => [k, meterValue(bond, k, all)]));
    // 5.1.36: on Moodweaver 5 the caller passes bond.lift (engine/v5/meters5.js liftFrom): the bars follow his feelings
    // toward her. A pinned bar holds.
    if (bond.lift?.main) { for (const k of ['f', 'r', 't']) if ((bond.pins?.[k] ?? null) === null) v[k] = liftBlend(v[k], bond.lift.main[k]); for (const k of ['p', 'l']) if ((bond.pins?.[k] ?? null) === null) v[k] = liftDir(v[k], bond.lift.main[k]); }
    // Opinions strengthen when repeated and fade when they stop coming up.
    const seen = new Map();
    for (const [, s] of steps) {
        for (const [k, o] of seen) seen.set(k, { ...o, value: o.value - 8 });
        for (const t of s.thinks) { const k = traitKey(t), old = seen.get(k); if (k) seen.set(k, { text: t, value: old && old.value > 0 ? Math.min(100, old.value + 20) : 55 }); }
    }
    const muted = new Set(bond.muted.map(traitKey)), own = new Set(bond.own.map(traitKey));
    const thinks = [...bond.own.map(t => ({ text: t, value: 70, own: true })),
        ...[...seen.entries()].filter(([k, t]) => t.value > 0 && !muted.has(k) && !own.has(k)).map(([, t]) => t).sort((a, c) => c.value - a.value)].slice(0, 6);
    // Sparked turn-ons from the last three replies; the newest glows brightest.
    const last = steps.length ? steps.at(-1)[0] : -1;
    const sparks = steps.slice(-3).reverse().flatMap(([i, s]) => (s.sparks ?? []).map(x => ({ ...x, fresh: i === last, index: i }))).slice(0, 6);
    const recent = steps.slice(-5).reverse().map(([i, s]) => ({ index: i, f: s.f, r: s.r, t: s.t ?? 0, p: s.p ?? 0, l: s.l ?? 0 }));
    // The upper hand keeps changing hands: control or pull flipped direction twice or more in the last eight replies.
    const flips = key => steps.slice(-8).map(([, s]) => Math.sign(s[key] ?? 0)).filter(Boolean).reduce((n, sign, i, all) => n + (i && sign !== all[i - 1] ? 1 : 0), 0);
    const swing = Math.max(flips('p'), flips('l')) >= 2;
    const pace = paceOf(bond), more = computeMore(bond.more, all, pace.cap, bond.lift?.more).values;
    // Shared past never reads as "no history" when you've tied them as childhood friends, family or best friends (1.91.6).
    const pastTies = axes?.lean?.ties, pastFloor = !pastTies ? 0 : ['childhood_friends', 'siblings', 'step_siblings', 'family', 'sees_as_family', 'chosen_family', 'estranged_friends', 'estranged_family'].some(id => pastTies.has(id)) ? 61 : pastTies.has('best_friends') ? 41 : 0;
    if (more.hi !== undefined && pastFloor && cleanMore(bond.more).pins.hi === null) more.hi = Math.max(more.hi, pastFloor);
    // The named dynamic leans on the last few replies, so a turn in the scene shows up fast.
    const recentSteps = all.slice(-pace.window), sum = get => recentSteps.reduce((t, x) => t + clamp(get(x.s) ?? 0, -pace.cap, pace.cap), 0);
    const trend = Object.fromEntries(METERS.map(k => [k, sum(s => s?.[k])]));
    // The scene pulls hard (1.79.1): up to SCENE_PULL either way, so a fight still reads as a fight after a hundred
    // tender replies have filled the meters. The meters themselves don't move for it.
    const pull = t => clamp(t * pace.lean * SCENE_GAIN, -SCENE_PULL, SCENE_PULL);
    const lean = (k, val, lo = -100) => clamp(Math.round(val + pull(trend[k])), lo, 100);
    const base = blend(v, axes, bond.pins, trend, TIES[bond.ties] ?? TIES.balanced), eff = Object.fromEntries(METERS.map(k => [k, bond.pins[k] !== null ? base[k] : lean(k, base[k])]));
    const moreEff = Object.fromEntries(Object.entries(more).map(([k, val]) => {
        const def = MORE_METERS.find(m => m[0] === k), t = sum(s => s?.m?.[k]);
        return [k, bond.more?.pins?.[k] !== null && bond.more?.pins?.[k] !== undefined ? val : clamp(Math.round(val + pull(t)), def?.[2] ? -100 : 0, 100)];
    }));
    const ds = bond.desire?.on ? computeDesire(bond, all).a : undefined;
    // 2.0.19: meters that are off read from his feelings and ties (replies.js shadowMeters), so their dynamics can still come up.
    const shadow = Object.fromEntries(Object.entries(axes?.shadow ?? {}).filter(([k]) => !(k in more)));
    const axesNow = { ...shadow, ...eff, ...moreEff, ...(ds !== undefined ? { ds } : {}), sx: axes?.slept === true };
    // The main dynamic is the scene's: what's on the cards right now weighs about as much as how specific a row is.
    const turn = Math.floor(all.length / ROTATE_EVERY[PACE[bond.pace] ? bond.pace : 'steady']);
    const ctxLean = axes?.lean ? { ...axes.lean, weight: 2 * (0.6 + 0.4 * pace.lean), turn } : { turn }, sceneBan = banOf(bond, true), meters = dynamicOf(axesNow, n, u, '', bond.pool, ctxLean, '', sceneBan);
    // The secondary dynamic: read from where the meters have settled (no pull from the last few replies, and the
    // feelings of the moment count for little). It's read on its own, not as "whatever the main one isn't", so
    // it doesn't flip each time the main one does. It's what runs under the scene.
    // fall: how far friendship, romance and loyalty actually dropped over the slow window (1.91.6). Rows about a bond
    // thinning out (Fading out, Drifting apart) need it, so low meters early in a chat never read as two people drifting.
    const slow = all.slice(-(UNDER_WINDOW[bond.pace] ?? UNDER_WINDOW.steady)), fall = Math.max(0, -slow.reduce((t, x) => t + (Number(x.s?.f) || 0) + (Number(x.s?.r) || 0) + (Number(x.s?.m?.ly) || 0), 0));
    axesNow.fall = fall;
    const settled = { ...shadow, ...base, ...more, ...(ds !== undefined ? { ds } : {}), fall, sx: axes?.slept === true };
    // How their natures fit (2.0.23) leans the slower dynamic underneath, not the scene's.
    const ng = axes?.nature?.[0]?.group, underLean = { ...(axes?.lean ?? {}), weight: 0.5, turn: undefined, noGroups: UNDER_SKIP, groups: ng ? { ...axes?.lean?.groups, [ng]: Math.min(1, (axes?.lean?.groups?.[ng] ?? 0) + 0.6) } : axes?.lean?.groups };
    const underBan = banOf(bond, false); for (const x of NEEDS_SEX) underBan.add(x);
    let underRaw = bond.under && bond.extra ? (bond.underFixed ? dynamicOf(settled, n, u, bond.underFixed) : dynamicOf(settled, n, u, '', [], underLean, '', underBan)) : null;
    // Underneath colours the main dynamic; it doesn't contradict it. A distant one under a close one needs a real
    // drop or actual ill will (friendship below zero), or the next best fit is used.
    if (!bond.underFixed && underRaw?.group === 'distance' && meters.group !== 'distance' && fall < 5 && (settled.f ?? 0) >= 0) underRaw = dynamicOf(settled, n, u, '', [], underLean, 'distance', underBan);
    // The story's call lasts STORY_HOLD replies; after that the meters and the scene take over again until the
    // story names a new one, so one old call can't hold the dynamic for the rest of the chat.
    const call0 = bond.mode === 'story' && !bond.fixed ? storyCall(bond, all) : null, call = call0 && call0.ago < (STORY_HOLD[bond.pace] ?? STORY_HOLD.steady) ? call0 : null;
    // A story call for a dynamic that assumes they've slept together, before they have, doesn't count (1.96).
    const slept = axes?.slept === true, called = call && (slept || !NEEDS_SEX.has(matchDynamic(call.text, dynamicRows(), n, u)?.[0])) ? resolveCall(call.text, n, u, bond.pool, slept, sceneBan, axesNow, ctxLean.words, ctxLean.sig) : null;
    // No flicker. A dynamic read from the meters takes over once it has won two replies running; until
    // then the last one holds and the card says what it's moving toward. Volatile switches straight away.
    let shown = meters;
    if (!raw && !bond.fixed && !called && !['volatile', 'quick'].includes(bond.pace) && all.length >= 2) {
        const before = computeBond(bond, chatLength, n, u, axes, all.slice(0, -1), true).byMeters;
        if (before.key !== meters.key) shown = { ...before, toward: meters.name };
    }
    const dynamic = bond.fixed ? dynamicOf(axesNow, n, u, bond.fixed) : called ?? shown;
    // It's the one that led most of the last UNDER_WINDOW replies (the newer wins a tie), so it changes only when
    // a new one has taken over for a good while, not for one scene.
    let under = underRaw;
    if (under && !raw && !bond.underFixed && all.length >= 3) {
        const w = Math.min(all.length, UNDER_WINDOW[bond.pace] ?? UNDER_WINDOW.steady), count = new Map();
        const back = [underRaw, ...Array.from({ length: w - 1 }, (_, i) => computeBond(bond, chatLength, n, u, axes, all.slice(0, -(i + 1)), true).underRaw)];
        for (const b of back) if (b) count.set(b.key, { b, n: (count.get(b.key)?.n ?? 0) + 1 });
        under = [...count.values()].reduce((a, c) => c.n > a.n ? c : a, { n: 0, b: underRaw }).b;
    }
    // When the scene is the same as what runs underneath, there's only one to show.
    if (under && !bond.underFixed && (under.key === dynamic.key || under.key === 'Strangers')) under = null;
    const source = bond.fixed ? 'you' : called ? call.by : 'meters';
    // 2.0.52: how the layers combine (who they are, now, underneath, by nature), up to two lines.
    const natures = bond.natureFixed ? [bond.natureFixed.name] : (axes?.nature ?? []).map(x => x.name);
    const combos = raw ? [] : layerCombos({ roles: (bond.roles ?? []).map(x => x.id), groups: [dynamic.group, under?.group], natures, m: axesNow, n, u });
    // 3.0: a second card right now, from another group, when one fits too (any mix of light and dark).
    const fits = raw ? [] : dynamicShortlist(axesNow, n, u, bond.pool, { ...ctxLean, turn: undefined }, sceneBan, 6);
    const second = raw || bond.fixed ? null : dynamicShortlist(axesNow, n, u, bond.pool, { ...ctxLean, turn: undefined }, sceneBan, 3, dynamic.group).find(x => x.key !== dynamic.key && x.key !== under?.key) ?? null;
    return { ...v, more, thinks, sparks, recent, friend: levelOf(FRIEND_LEVELS, v.f), romance: levelOf(ROMANCE_LEVELS, v.r), trust: levelOf(TRUST_LEVELS, v.t),
        control: controlWord(v.p, n, u), pull: pullWord(v.l, n, u), power: controlWord(v.p, n, u), swing,
        dynamic, auto: meters.name, byMeters: meters, fits, second, underFits: raw || !bond.under ? [] : dynamicShortlist(settled, n, u, [], underLean, underBan, 6), moment: axes?.moment ?? null, nature: bond.natureFixed ? [fixedNature(bond.natureFixed, n, u, axes?.nature)] : axes?.nature ?? [], roles: rolesOf(bond, n, u, axes?.genders), combos, under, underRaw, source, call: called ? { ...call, name: called.name } : null, trend, scene: axesNow };
}
// Dragging a meter sets where it stands now; later replies move it from there. The anchor sits just
// after the newest reply, so swiping that reply keeps your value and the new swipe moves it.
// What can't come up: the dynamics you switched off, and for the scene's own dynamic the long-history ones too.
const banOf = (bond, scene) => { const ban = new Set(bond.blocked ?? []); if (scene) for (const x of SLOW_ONLY) ban.add(x);
    for (const name of Object.keys(AFTER_OF)) if (!chapterOpen(bond, name)) ban.add(name); return ban; };
// A nature you picked yourself: their own pairing's words when the traits are there, or the row's first words.
function fixedNature(pick, n, u, found = []) {
    const own = found?.find(x => x.name === pick.name); if (own) return own;
    const row = NATURE_ROWS.find(r => r[0] === pick.name), [a, b] = pick.dir === 'u' ? [u, n] : [n, u], word = id => String(id).replace(/_/g, ' ');
    return { name: row[0], group: row[5], words: row[6], line: row[3](a, b, word(row[1][0]), word(row[2][0])), picked: true };
}
// Who they are to each other, as sentences in names: [{ id, dir, text }], then the one you typed.
export function rolesOf(bond, n, u, genders = {}) {
    const out = (bond?.roles ?? []).filter(x => ROLE_BY_ID[x.id]).map(x => ({ ...x, group: ROLE_BY_ID[x.id][4], text: roleText(x, n, u, genders) }));
    if (bond?.roleText) out.push({ id: '', dir: 'n', group: '', text: bond.roleText });
    return out;
}
export function roleText(pick, n, u, genders = {}) {
    const row = ROLE_BY_ID[pick.id]; if (!row) return '';
    const [a, b, ga] = pick.dir === 'u' ? [u, n, genders.u] : [n, u, genders.n], i = ga === 'he' ? 0 : ga === 'she' ? 1 : 2;
    return row[2].replaceAll('{a}', a).replaceAll('{b}', b).replace(/\[([^\]|]*)\|([^\]|]*)\|([^\]]*)\]/g, (m, ...w) => w[i]);
}
export function setMeter(bond, key, value, list = []) {
    if (!METERS.includes(key)) return;
    const v = clamp(Math.round(Number(value) || 0), -100, 100), last = Array.isArray(list) ? list[list.length - 1] : null;
    (bond.anchors ??= {})[key] = { v, key: last?.key ?? '', pos: last?.pos ?? -1 };
    if (bond.pins[key] !== null) bond.pins[key] = v;
}
// A sparked phrase matched to one of the character's own turn-ons, if it names one.
// The turn-on's own name wins outright, then its extra words (kinks: "choked" finds Choking).
const sparkWords = text => String(text).toLowerCase().replace(/[^a-z' -]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !['the', 'and', 'her', 'his', 'their', 'with', 'being', 'someone'].includes(w));
const stem = w => w.replace(/(ing|ed|es|s)$/, '');
function bestMatch(text, items) {
    const raw = String(text).toLowerCase().trim(), words = sparkWords(text);
    // Whole words only, and the longest name wins, so "lipstick marks" isn't read as "lips".
    const whole = n => raw === n || (n.length > 3 && new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`).test(raw));
    const exact = items.map(x => [x.id, Math.max(0, ...x.names.filter(n => n && whole(n)).map(n => n.length))]).filter(([, len]) => len > 0).sort((a, b) => b[1] - a[1])[0];
    if (exact) return exact[0];
    // A word that is one of its keys outright counts double, so "spanked" finds Being spanked over Spanking someone.
    const score = x => words.reduce((n, w) => n + (x.keys.includes(w) ? 2 : w.length > 4 && x.keys.some(k => stem(k) === stem(w)) ? 1 : 0), 0);
    const best = items.map(x => [x.id, score(x)]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1])[0];
    return best?.[0] ?? '';
}
const turnItem = id => { const t = TURN_BY_ID[id]; const names = [t.noun, t.label, t.prompt].map(x => String(x).toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').trim());
    return { id, names, keys: [...new Set(`${names.join(' ')} ${t.keys ?? ''}`.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(w => w.length > 2))] }; };
function turnIdFor(text, prefs = {}) {
    return bestMatch(text, Object.keys(prefs).filter(id => prefs[id] && TURN_BY_ID[id]).map(turnItem));
}
// A sparked phrase matched to a turn-on first, then to one of their active Intimacy options
// (traits = [{ id, label }]). Returns { id } for a turn-on or { trait } for a trait.
export function sparkTarget(text, prefs = {}, traits = []) {
    const id = turnIdFor(text, prefs);
    if (id) return { id, trait: '' };
    const items = traits.map(t => { const n = String(t.label).toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').trim(); return { id: t.id, names: [n], keys: n.split(/[\s/-]+/).filter(w => w.length > 3) }; });
    return { id: '', trait: bestMatch(text, items) };
}

// Rows for the relationships block, under "[character] toward [player]". Words only: a number tells the
// model less than "wary" does. The request for the hidden line is built in weave.js.
// 4.11.0 New note (plain): power is the circumstances only, and nothing when they're even; pull is left out, because it
// is read from the player's side as well as the character's. plain 'nopower': the settled "what keeps them" line says it.
export function bondStanding({ bond, chatLength, n, u, axes = null, list = null, mood = null, plain = false }) {
    if (!bond?.on) return [];
    const d = computeBond(bond, chatLength, n, u, axes, list), word = w => w === 'Even' ? 'even' : pt(w);
    // 3.0: each side in its own words, then the two kinds of power: control (literal: the door, the money, the
    // facility) and pull (who needs whom less, leaned by how attached each side is).
    // The player's side goes with Between them (app/note.js betweenLines); this is the character's toward them.
    const sd = computeSides(bond, list ?? [], paceOf(bond).cap), feels = sideWords(sd.c, undertows(sd.c, mood?.aimed?.c ?? {}));
    return [
        ...(feels ? [`feels: ${feels}`] : []),
        ...(bond.extra && !plain ? [`power: control ${word(d.control)}; pull ${word(pullWordOf(pullOf(d.l, sd), n, u))}`] : []),
        ...(bond.extra && plain === true && d.control !== 'Even' ? [`power: control ${word(d.control)}`] : []),
        // 3.6.8: the three strongest only. Six pet-name-like phrases every reply (my blue girl, my blushing student) came back
        // as the character's epithets in the prose.
        ...(d.thinks.length ? [`${pt(n)} thinks ${pt(u)} is: ${d.thinks.slice(0, 3).map(t => pt(String(t.text).replace(new RegExp(`^(?:${u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}|she|he|they)\\s+(?:is|are)\\s+`, 'i'), ''))).join(', ')}`] : []),
        ...moreLines(bond.more, list ?? [], pt(n), pt(u), paceOf(bond).cap, mood),
        ...desireLines(bond, list ?? [], pt(n), pt(u)),
    ];
}

// 2.0.51: the layers of what's between them, for the note's "Between them" lines, from a computeBond() result:
// who they are (fixed), the scene's dynamic, and the slower one underneath. By nature comes with the scene links.
// 4.4.0: names: false sends what the dynamic right now is like without its name.
// 4.10.0: 115 descriptions end in a list of concrete examples ("a near kiss, a joke to break it", "a door left
// unlocked"); sent every reply, those become the same gestures again and again. The full description goes one reply in
// four (at), the core before the list on the others, so the substance stays and the props don't repeat. The layer
// underneath can go without its name (under.unnamed) so its substance isn't lost when names are off or one.
const EXAMPLES = /\b(the|a|an|his|her|their|\w+'s) [a-z]+/gi;
// 4.10.2: whether the layer underneath goes this reply, and how: 'named', 'unnamed' or null. at is the reply number.
// A different kind from the one right now goes every other reply (named one reply in four in One mode), the same kind
// one reply in four unnamed; All sends it every reply by name.
export function underPlan(bd, mode = 'one', at = 0) {
    if (!bd?.under || bd.under.key === bd.dynamic?.key) return null;
    if (mode === 'all') return 'named';
    const otherKind = bd.under.group !== bd.dynamic?.group;
    if (!(otherKind ? at % 2 === 0 : at % 4 === 0)) return null;
    return mode === 'one' && otherKind && at % 4 === 0 ? 'named' : 'unnamed';
}
export function cueNow(cue, at = 0) {
    const t = String(cue ?? ''), i = t.indexOf(':');
    if (i < 0 || at % 4 === 1) return t;
    const core = t.slice(0, i).trim(), list = t.slice(i + 1);
    return core.split(/\s+/).length >= 6 && (list.match(EXAMPLES) ?? []).length >= 2 ? core : t;
}
export function bondBetween(d, n, u, roles = [], { names = true, at = 1 } = {}) {
    const low = s => s.toLowerCase(), swing = d?.swing ? `. Lately the upper hand keeps changing hands, so either of them can take it` : '';
    const under = d?.under ? (d.under.unnamed ? `underneath, slower to change: ${pt(cueNow(d.under.cue, at))}. It colours what they have right now without replacing it, and a few good moments don't undo it` : `underneath, slower to change, ${low(d.under.name)}: ${pt(cueNow(d.under.cue, at))}. It tints the dynamic above rather than replacing it`) : '';
    return [
        ...(roles.length ? [`who they are to each other, which holds whatever the mood: ${roles.map(r => pt(r.text)).join('; ')}`] : []),
        ...(d ? [names ? `right now, ${low(d.dynamic.name)}: ${pt(cueNow(d.dynamic.cue, at))}${swing}` : `what they have right now: ${pt(cueNow(d.dynamic.cue, at))}${swing}`] : []),
        ...(under ? [under] : []),
        ...(d?.combos ?? []).map(c => `together, ${low(c.name)}: ${pt(c.line)}`),
    ];
}

// ---- The desire meter (1.39.1; scales added in 1.39.2) ----
// Arousal toward the player right now, plus scales for how it shows: boldness, tender \u2194 rough, fixation on
// them, shame, and holding back. Frustration builds without release. Read from the hidden line reply by
// reply like the other meters, so swipes undo it. Pace caps how fast arousal climbs; a cap stops it at a stage.
// Its pace is the character's one pace (set on the Moods card).
export const DESIRE_CAPS = [[100, 'No limit'], [94, 'Desperate'], [80, 'Aching'], [60, 'Warm'], [40, 'Interested']];
const DESIRE_STAGES = [[95, 'Past thinking'], [81, 'Desperate'], [61, 'Aching'], [41, 'Warm'], [26, 'Interested'], [11, 'Noticing'], [0, 'Not in the mood']];
// key, label, starting value, words by strength.
export const DESIRE_SCALES = [
    ['b', 'Boldness', 50, [[81, 'predatory'], [61, 'forward'], [41, 'open about it'], [21, 'coy'], [0, 'shy']]],
    ['t', 'Tender \u2194 rough', 45, [[81, 'cruel'], [61, 'rough'], [41, 'eager'], [21, 'sweet'], [0, 'tender']]],
    ['x', 'Fixation', 50, [[81, 'only them'], [61, 'fixed on them'], [41, 'mostly them'], [21, 'drawn to them'], [0, 'anyone would do']]],
    ['h', 'Shame', 0, [[81, 'hates themselves for it'], [61, 'sick with it'], [41, 'ashamed'], [21, 'uneasy about it'], [1, 'a twinge'], [0, 'none']]],
    ['s', 'Holding back', 25, [[81, 'fighting it with everything'], [61, 'holding back hard'], [41, 'holding back some'], [21, 'barely holding back'], [0, 'not holding back']]],
];
const SCALE = Object.fromEntries(DESIRE_SCALES.map(r => [r[0], r]));
const KEYS = ['a', 'f', ...DESIRE_SCALES.map(([k]) => k)];
const START = { a: 0, f: 0, ...Object.fromEntries(DESIRE_SCALES.map(([k, , v]) => [k, v])) };
const desireStage = (a, after = false) => after ? 'Afterglow' : DESIRE_STAGES.find(([min]) => a >= min)[1];
export const scaleWord = (key, v) => SCALE[key][3].find(([min]) => v >= min)[1];
export const frustrationWord = v => v >= 81 ? 'unbearable' : v >= 61 ? 'high' : v >= 31 ? 'building' : v >= 1 ? 'low' : 'none';
export function cleanDesire(raw) {
    const x = raw && typeof raw === 'object' ? raw : {};
    const n = (v, d) => Number.isFinite(Number(v)) && v !== null && v !== '' ? clamp(Math.round(Number(v)), 0, 100) : d;
    const pin = v => v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : n(v, 0);
    const anchor = x.anchor && typeof x.anchor === 'object' ? { ...Object.fromEntries(KEYS.map(k => [k, n(x.anchor[k], START[k])])),
        key: String(x.anchor.key ?? '').slice(0, 120), pos: Number.isFinite(Number(x.anchor.pos)) ? Math.round(Number(x.anchor.pos)) : -1 } : null;
    return { on: x.on === true, cap: DESIRE_CAPS.some(([c]) => c === Number(x.cap)) ? Number(x.cap) : 100,
        anchor, pins: Object.fromEntries(KEYS.map(k => [k, pin(x.pins?.[k])])), scales: Object.fromEntries(DESIRE_SCALES.map(([k]) => [k, x.scales?.[k] !== false])) };
}
// list: [{ pos, key, s: { d: { a, s, b, t, x, h, release } | null } }] oldest first.
export function computeDesire(bond, list = []) {
    const d = cleanDesire(bond?.desire), pace = PACE[bond?.pace] ? bond.pace : 'steady', up = PACE[pace].cap, side = Math.max(up, 10), v = { ...START };
    let after = 0, start = 0;
    if (d.anchor) {
        let at = d.anchor.key ? list.findIndex(x => x.key === d.anchor.key) : -1;
        if (at < 0 && d.anchor.key) for (let i = list.length - 1; i >= 0; i--) if (list[i].pos <= d.anchor.pos) { at = i; break; }
        for (const k of KEYS) v[k] = d.anchor[k]; start = at + 1;
    }
    for (let i = start; i < list.length; i++) {
        const x = list[i].s?.d;
        if (x?.release) { v.a = 15; v.f = 0; after = 2; } else after = Math.max(0, after - 1);
        if (x?.a) v.a = clamp(v.a + clamp(x.a, -40, up), 0, d.cap);
        else if (!x && v.a > 20) v.a -= 2;
        for (const [k] of DESIRE_SCALES) if (x?.[k] && d.scales[k]) v[k] = clamp(v[k] + clamp(x[k], -side, side), 0, 100);
        if (!x?.release) v.f = clamp(v.f + (v.a >= 41 ? Math.ceil((v.a - 35) / 8) : -3), 0, 100);
    }
    for (const k of KEYS) if (d.pins[k] !== null) v[k] = d.pins[k];
    v.a = Math.min(v.a, d.cap);
    const glow = after > 0 && d.pins.a === null;
    return { ...v, after: glow, stage: desireStage(v.a, glow), cap: d.cap, pace, pins: d.pins, scales: d.scales };
}
// Dragging a bar sets them all where they stand now; later replies move them from there.
export function setDesire(bond, key, value, list = []) {
    const d = bond.desire = cleanDesire(bond.desire), now = computeDesire(bond, list), last = list[list.length - 1];
    if (!KEYS.includes(key)) return;
    const val = clamp(Math.round(Number(value) || 0), 0, 100);
    d.anchor = { ...Object.fromEntries(KEYS.map(k => [k, now[k]])), [key]: val, key: last?.key ?? '', pos: last?.pos ?? -1 };
    if (d.pins[key] !== null) d.pins[key] = val;
}
const BOLD_HOW = { shy: (n, u) => `${n} wants ${u} but can't make the move: blushes, fumbles, waits to be led`, coy: (n, u) => `${n} hints with glances and half-touches and waits for ${u} to notice`,
    'open about it': n => `${n} lets it show and takes openings`, forward: n => `${n} makes the move and says what they want`, predatory: n => `${n} doesn't wait for an opening but makes one: corners, closes in, takes` };
const TOUCH_HOW = { tender: 'Touches are slow and gentle.', sweet: 'Warm and affectionate about it.', eager: '', rough: 'Grabby and hard: grips, pins, bites.', cruel: 'Wants it to hurt: cruel words, pain and marks.' };
// The rows Claude reads under "[character] toward [player]". Only scales that say something get a word.
function desireLines(bond, list, n, u) {
    if (!bond?.desire?.on) return [];
    const x = computeDesire(bond, list), on = k => x.scales[k], live = x.a > 10 && !x.after;
    const cap = DESIRE_CAPS.find(([c]) => c === x.cap)?.[1];
    const tags = [x.stage.toLowerCase()];
    if (on('b') && live) tags.push(scaleWord('b', x.b));
    if (on('t') && live && (x.t <= 40 || x.t >= 61)) tags.push(scaleWord('t', x.t));
    if (on('x') && live && (x.x <= 20 || x.x >= 61)) tags.push(scaleWord('x', x.x).replace('them', u));
    if (on('h') && x.h >= 21) tags.push(scaleWord('h', x.h));
    if (on('s') && x.s >= 41 && live) tags.push(scaleWord('s', x.s));
    if (x.f >= 31) tags.push(`frustration ${frustrationWord(x.f)}`);
    const how = x.after ? `just after release: spent, loose and slow${on('h') && x.h >= 41 ? ', until the shame comes in' : ''}`
        : x.a <= 10 ? `desire isn't part of this moment; don't add it`
        : x.a <= 40 ? `slight: ${n} notices ${u}'s body in passing${on('b') && x.b <= 20 ? ' and hides it' : on('b') && x.b >= 61 ? ' and lets it show' : ''}`
        : on('s') && x.s >= 61 ? `${n} wants ${u} and is fighting it: it leaks into looks, standing too close and touches pulled back`
        : on('b') ? BOLD_HOW[scaleWord('b', x.b)](n, u) : `it shows in looks, closeness and loaded words, and ${n} takes openings`;
    const extra = [
        on('t') && live && x.a > 40 ? TOUCH_HOW[scaleWord('t', x.t)] : '',
        on('x') && live ? (x.x <= 20 ? `It isn't about ${u} in particular.` : x.x >= 81 ? `Only ${u} will do; anyone else is invisible.` : x.x >= 61 ? `It's all aimed at ${u}.` : '') : '',
        on('h') && live && x.h >= 41 ? (x.h >= 61 ? `${n} hates wanting it, and it comes out as anger, coldness or self-punishment.` : `${n} is ashamed of wanting it.`) : '',
        x.f >= 61 && !x.after ? `Pent-up frustration sharpens ${n}'s temper and makes small touches land hard.` : '',
        x.pace === 'slow' ? 'It builds slowly in this chat: a small step a reply at most.' : x.pace === 'quick' || x.pace === 'volatile' ? 'It can build fast.' : '',
        x.cap < 100 ? `For now it tops out at ${cap.toLowerCase()}; don't take it past that.` : '',
    ].filter(Boolean);
    return [`desire for ${u}: ${tags.join('; ')}. ${how[0].toUpperCase()}${how.slice(1)}.${extra.map(e => ` ${e}`).join('')}`];
}

export const pullWordOf = (v, n, u) => pullWord(v, n, u);
