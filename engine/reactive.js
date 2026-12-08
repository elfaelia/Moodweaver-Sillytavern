import { pronounize } from './pronouns.js';
import { TURN_MERGED } from './turns.js';
// Cravings and combos, built on Lit.
// Craving: a strong turn-on that hasn't been lit for a while starts pulling the character toward it.
// Combo: two things at once (something lit, a feeling, a pressed button, a meter) fire a bigger effect.
// Pure functions; everything is worked out from the replies still in the chat, so swipes undo it.

// history: one Set of lit turn-on ids per reply with a hidden line, oldest first.
// Strong turn-ons crave after 8 quiet replies, intense and above after 5. At most three at once.
export function cravingsFrom(prefs = {}, history = [], { min = 4 } = {}) {
    if (history.length < min) return [];
    const out = [];
    for (const [id, v] of Object.entries(prefs ?? {})) {
        if (!(v >= 61)) continue;
        let last = -1; for (let i = history.length - 1; i >= 0; i--) if (history[i].has(id)) { last = i; break; }
        const gap = history.length - 1 - last, need = v >= 81 ? 5 : 8;
        if (gap >= need) out.push({ id, gap, value: v });
    }
    return out.sort((a, b) => b.value - a.value || b.gap - a.gap).slice(0, 3);
}

const any = (set, ids) => ids.some(id => set.has(id));
const feel = (moods, ids, min = 41) => ids.some(id => (moods?.[id] ?? 0) >= min);
// ctx: { lit: Set (turn-ons lit last reply), litTraits: Set, moods, pressed, blocked, desire: { a, h } | null,
// needsLow: Set, more: { ob, fa, ... }, cravingMet: Set }. Each combo: name, test, what Claude reads.
// 5 (her ask, all rewritten): each says what meets in someone and the pull between, in one clause. No "needs to",
// no "right now", no three ways it shows, and never what the player's character does: a pull, not a step. Cut as
// covered elsewhere: Craving met (cravings), Snap and Breaking point (stress), Then and now, Nerves in the body and
// After the treatment (one person's state, not two things meeting). Merged: Claim and Prize into Mine; Treatment plan
// and The doctor's eye into Subject or sweetheart; Good wife's smile into Behind closed doors; Shame spiral into
// Shamed into it. Every cut and merge is on the review sheet (COMBO_CUTS below) and can come back.
const met = (c, ids, min = 41) => feel(c.moods, ids, min);
const wanting = (c, min = 41) => (c.desire?.a ?? 0) >= min;
export const COMBOS = [
    ['Mine', c => (any(c.lit, ['defiance', 'rebelliousness', 'stubbornness', 'a_struggle', 'being_ignored']) && met(c, ['possessive', 'controlling', 'jealous', 'power_drunk', 'reasserting']))
        || (c.lit.size > 0 && met(c, ['jealous', 'possessive', 'jealous_fury', 'staking_a_claim'], 61)) || ((c.more?.ri ?? 0) >= 61 && met(c, ['jealous', 'possessive', 'competitive', 'territorial'])),
        (n, u) => `possessiveness meets what ${u} just did: it lands with ${n} as a question of whose ${u} is`],
    ['Undone', c => any(c.lit, ['crying', 'vulnerability', 'helplessness', 'trembling_people', 'begging']) && met(c, ['guilty', 'contrite', 'affectionate', 'devoted', 'lovesick', 'worshipful', 'soft', 'indulgent']),
        (n, u) => `${u}'s distress meets the soft place in ${n}: resolve wears thin, and ${n} may give more than ${n} meant to`],
    ['Feeding on it', c => any(c.lit, ['crying', 'screams', 'being_feared', 'begging', 'trembling_people', 'watching_break', 'whimpering']) && met(c, ['sadistic_glee', 'cruel', 'toying', 'predatory', 'bloodthirsty', 'power_drunk', 'breaking_them']),
        (n, u) => `${u}'s fear meets the part of ${n} that enjoys it`],
    ['Hate-heat', c => wanting(c, 61) && met(c, ['angry', 'resentful', 'contemptuous', 'seething', 'icy_contempt']),
        (n) => `anger and want in the same person: ${n} may not know which one is moving ${n}'s hands`],
    ['Good', c => any(c.lit, ['obedience', 'submissiveness', 'good_manners', 'surrender', 'being_pet_named']) && met(c, ['affectionate', 'indulgent', 'proud_of_them', 'caretaker', 'fond_exasperation']),
        (n) => `obedience meets ${n}'s indulgence: ${n} likes rewarding it, in ${n}'s own way`],
    ['Rush', c => any(c.lit, ['mortal_danger', 'danger', 'killers', 'hoplophilia', 'erotophonophilia', 'blood_on_others', 'gun_play', 'knife_play']) && met(c, ['horny', 'heated', 'adrenaline_high', 'thrill_of_chase']),
        (n) => `danger and desire run together in ${n}: the risk sharpens the want`],
    ['Keeping', c => any(c.lit, ['vulnerability', 'crying', 'bandaged', 'brokenness', 'helplessness', 'captives']) && met(c, ['possessive_tenderness', 'protective', 'caretaker', 'keeping_vigil', 'watching_over']),
        (n, u) => `care and keeping sit close in ${n}: tending ${u} and holding on to ${u} are often the same gesture`],
    ['Wounded', c => c.blocked && met(c, ['hurt', 'insecure', 'wounded_pride', 'desperate_for_approval', 'humiliated_rage']),
        (n) => `being thwarted lands with ${n} as something personal`],
    ['Into the obsession', c => c.lit.size > 0 && ((c.more?.ob ?? 0) >= 61 || (c.more?.fa ?? 0) >= 61 || met(c, ['obsessed', 'fixated', 'fascinated'], 61)),
        (n) => `it goes into the obsession: ${n} will keep turning it over long after`],
    ['Clinical heat', c => any(c.lit, ['hospital_gowns', 'clinical_voice', 'gurneys', 'being_experimented_on', 'being_studied', 'medplay_giving', 'clinical_scent', 'paperwork', 'glazed_eyes', 'sickliness']) && (wanting(c) || met(c, ['horny', 'heated', 'curious'])),
        (n) => `the clinic and the want share the same hands: ${n}'s professional manner and what ${n} wants don't come apart cleanly`],
    ['Subject or sweetheart', c => ((c.more?.cl ?? 0) >= 61 || (c.more?.cd ?? 0) >= 61 || met(c, ['god_complexed', 'messiah_complex', 'persona_bound', 'playing_god', 'paternalistic_control', 'clinical'], 41))
        && (wanting(c) || (c.more?.dv ?? 0) >= 61 || met(c, ['obsessed', 'possessive', 'controlling', 'devoted', 'horny', 'heated'], 41)),
        (n, u) => `${n} studies ${u} as a case and wants ${u} as a person, and doesn't keep the two apart`],
    ['On schedule', c => any(c.lit, ['obedience', 'submissiveness', 'surrender', 'good_manners']) && ((c.more?.cd ?? 0) >= 41 || met(c, ['paternalistic_control', 'controlling', 'playing_god'])),
        (n) => `obedience meets ${n}'s habit of shaping people: ${n} knows how to time warmth and its withdrawal`],
    ['Taking the bait', c => any(c.lit, ['brattiness', 'defiance', 'rebelliousness', 'being_teased']) && met(c, ['playful', 'indulgent', 'fond_exasperation', 'smug', 'flirty', 'toying']),
        (n, u) => `${u}'s provoking meets ${n}'s amusement: ${n} enjoys rising to it more than ${n} lets on`],
    ['Something to keep', c => any(c.lit, ['keepsakes', 'polaroids', 'tape_recordings', 'writing_on_skin', 'posing_someone']) && (met(c, ['possessive', 'obsessed', 'predatory']) || (c.more?.ob ?? 0) >= 41),
        (n) => `possessiveness reaches for keepsakes: ${n} would like something of this to keep`],
    ['Punishment', c => any(c.lit, ['spanking_receiving', 'caning_receiving', 'whipping_receiving', 'being_punished', 'crop_play', 'being_scolded']) && met(c, ['punitive', 'commanding', 'stern', 'controlling', 'disappointed_in_them']),
        (n) => `sternness in ${n} meets punishment as something wanted: discipline and desire can sit in the same act`],
    ['Near miss', c => any(c.lit, ['almost_caught', 'risky_places', 'being_the_other_woman', 'backseat']) && met(c, ['fear_of_being_found_out', 'jumpy', 'paranoid', 'anxious', 'butterflies', 'hiding_arousal', 'daring']),
        (n) => `the chance of being caught sharpens it for ${n}`],
    ['Cooing cruelty', c => any(c.lit, ['being_mock_pitied', 'faux_sympathy_kink', 'crying', 'begging', 'whimpering']) && met(c, ['sadistic_glee', 'toying', 'mocking', 'weaponised_kindness', 'teasing_cruelly']),
        (n) => `pity and cruelty meet in ${n}: the softness can be part of the cruelty`],
    ['Mind going', c => any(c.lit, ['dumbification', 'mind_break_giving', 'mind_break_receiving', 'being_made_dumb', 'drool_mess', 'overstimulation', 'fucked_out']) && (wanting(c, 61) || met(c, ['subspace', 'broken_mind', 'hypnotised', 'dazed', 'domspace'])),
        () => `the heat is past where thinking keeps up, and talk thins out with it`],
    ['Smoke and mouths', c => any(c.lit, ['smoking', 'shotgunning', 'smoke_breath', 'oral_fixation_sound', 'lips', 'lipstick']) && (wanting(c) || met(c, ['flirty', 'heated', 'horny', 'seductive', 'kiss_hungry'])),
        (n) => `smoke and wanting meet at the mouth: ${n}'s attention keeps going there`],
    ['Captive heart', c => any(c.lit, ['lima_syndrome', 'stockholm_captive', 'captives', 'captors', 'being_kidnapped']) && met(c, ['soft_spot', 'tender_after_cruelty', 'grudging_fondness', 'conflicted_attraction', 'possessive_tenderness', 'trauma_bonded']),
        (n) => `the locked door and the softening pull against each other in ${n}: gentleness doesn't open the door, and can make it harder to read`],
    ['Brawl', c => any(c.lit, ['fighting_foreplay', 'wrestling_for_top', 'being_cornered', 'beating_giving', 'beating_receiving']) && (wanting(c) || met(c, ['spoiling_for_fight', 'provoked', 'feral_energy', 'primal'])),
        (n) => `the fight and the want blur in ${n}: grabbing and holding are close, and ${n} won't name which it is`],
    ['Behind closed doors', c => ((c.more?.ap ?? 0) >= 41 || met(c, ['keeps_up_appearances', 'masking_warmth', 'performing_obedience', 'polite_smile']))
        && ((c.more?.se ?? 0) >= 41 || met(c, ['fear_of_being_found_out', 'hiding_fear', 'resentful', 'seething'])),
        (n) => `the proper face and what's behind it: ${n} keeps one for the world, and the other leaks through small things`],
    ['Afraid of wanting', c => ((c.more?.fe ?? 0) >= 61 || met(c, ['afraid', 'scared_of_feelings', 'fear_of_intimacy'], 41)) && (wanting(c) || met(c, ['lovesick', 'craving', 'needy_for_touch'])),
        (n, u) => `wanting ${u} and fearing what ${u} could do with it, both at once in ${n}`],
    ['Devoted to a fault', c => ((c.more?.dv ?? 0) >= 81 || met(c, ['devoted', 'worshipful'], 81)) && met(c, ['hurt', 'jealous', 'insecure', 'abandonment_dread', 'desperate']),
        (n, u) => `${n}'s devotion is past its limits: what ${n} would forgive ${u} has no floor`],
    ['Shamed into it', c => ((c.more?.sh ?? 0) >= 61 || (c.desire?.h ?? 0) >= 61 || met(c, ['ashamed', 'self_loathing', 'guilt_sick'], 41)) && wanting(c),
        (n, u) => `desire and shame arrive together in ${n}, and the shame can turn on ${u}`],
    ['Clings harder', c => met(c, ['anxious_attachment', 'abandonment_dread', 'abandonment_issues', 'borderline', 'dependent_personality']) && met(c, ['hurt', 'jealous', 'insecure', 'abandoned', 'rejected']),
        (n) => `the old fear of being left meets this hurt: ${n} may hold on harder, or cut first`],
    ['Cold method', c => met(c, ['psychopathic', 'sociopathic', 'malignant_narcissism', 'sadistic_personality']) && ((c.more?.ob ?? 0) >= 61 || met(c, ['obsessed', 'possessive'])),
        (n, u) => `what ${n} wants with ${u} runs through ${n}'s coldness: charm and patience are tools`],
];
// For the review sheet: what went, and where it went.
export const COMBO_CUTS = [['Craving met', 'cut: Cravings already say it'], ['Snap', 'cut: stress and snaps cover it'], ['Breaking point', 'cut: stress covers it'],
    ['Then and now', 'cut: one person\u2019s state'], ['Nerves in the body', 'cut: one person\u2019s state'], ['After the treatment', 'cut: one person\u2019s state'],
    ['Claim', 'merged into Mine'], ['Prize', 'merged into Mine'], ['Treatment plan', 'merged into Subject or sweetheart'], ['The doctor\u2019s eye', 'merged into Subject or sweetheart'],
    ['Good wife\u2019s smile', 'merged into Behind closed doors'], ['Shame spiral', 'merged into Shamed into it']];
// custom: [{ id, a, b, name, text }] where a and b are 'turn:id' (lit last reply), 'trait:id' (lit),
// 'mood:id' (at clear or above), 'button' (a hot button went off) or 'need:id' (low).
const comboToken = (token, c) => {
    const [kind, id] = String(token).split(':');
    return kind === 'turn' ? c.lit.has(id) : kind === 'trait' ? c.litTraits.has(id) : kind === 'mood' ? (c.moods?.[id] ?? 0) >= 41
        : kind === 'button' ? c.pressed : kind === 'need' ? c.needsLow.has(id) : false;
};
export function findCombos(ctx, custom = [], n = 'they', u = 'them') {
    const c = { lit: new Set(), litTraits: new Set(), moods: {}, pressed: false, blocked: false, desire: null, needsLow: new Set(), more: {}, cravingMet: new Set(), ...ctx };
    const mine = (custom ?? []).filter(x => x?.a && x?.b && x?.name && comboToken(x.a, c) && comboToken(x.b, c)).map(x => ({ name: x.name, text: x.text || x.name, own: true }));
    const built = COMBOS.filter(([, test]) => test(c)).map(([name, , text]) => ({ name, text: pronounize(text(n, u), n, u) }));
    return [...mine, ...built].slice(0, 3);
}
export function cleanCombos(list = []) {
    const t = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
    const ok = v => /^(turn|trait|mood|need):[a-z0-9_]+$/.test(v) || v === 'button';
    // A removed turn-on points at the first one that replaced it.
    const token = v => { const s = t(v, 60), to = s.startsWith('turn:') && TURN_MERGED[s.slice(5)]; return to ? `turn:${to[0]}` : s; };
    return (Array.isArray(list) ? list : []).map(x => ({ id: t(x?.id, 40) || Math.random().toString(36).slice(2, 10), a: token(x?.a), b: token(x?.b), name: t(x?.name, 40), text: t(x?.text, 160) }))
        .filter(x => ok(x.a) && ok(x.b) && x.name).slice(0, 20);
}
