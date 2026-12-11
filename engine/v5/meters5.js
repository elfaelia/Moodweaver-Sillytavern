// 5.1.36: Moodweaver 5 doesn't ask the story for the Bonds bars (Friendship, Romance, Trust, Control, Pull) or the
// extra meters any more: what one person feels toward another is a feeling aimed at them. These bars now read those
// feelings, so they move with the story. A bar shows the stronger of where it stood (what was set or carried over) and
// what the feelings say; feelings that pull the other way take it down. Nothing here is sent: it is only shown, and
// read by the wants from the meters.

// Feeling id -> [bar, +1 or -1]. Bars: f friendship, r romance, t trust, p control (+ the character holds it),
// l pull (+ the player is hooked on the character, so the character's own hook counts minus).
const MAIN = {
    f: [['warm', 'affectionate', 'fond_exasperation', 'grudging_fondness', 'platonic_love', 'grateful', 'grateful_joy', 'cherishing', 'openhearted', 'at_ease_with_them', 'soft_spot', 'charmed', 'caring', 'welcoming'],
        ['icy_contempt', 'contemptuous', 'hateful', 'spiteful', 'vengeful', 'disgusted', 'dismissive', 'resentful', 'bored_of_them', 'sour', 'icy']],
    r: [['romantic', 'smitten', 'lovesick', 'yearning', 'butterflies_kiss', 'sweet_on_them', 'melting', 'butterflies', 'new_relationship_energy', 'limerent', 'heartsick', 'reverent_desire', 'devotion_quiet', 'wanting_to_belong_to'],
        ['turned_off', 'disenchanted', 'over_it', 'mourning_the_relationship', 'unmoved']],
    t: [['trusting', 'feels_safe', 'at_ease_with_them', 'opening_up'],
        ['suspicious', 'paranoid', 'betrayed', 'guarded', 'dread_of_them', 'cheated', 'second_guessing', 'caught_out']],
    p: [['controlling', 'commanding', 'in_control', 'power_drunk', 'dominant_hunger', 'taking_charge', 'coercive', 'intimidating', 'playing_god', 'blackmailing', 'paternalistic_control', 'dangling_it'],
        ['cowed', 'helpless', 'trapped', 'performing_obedience', 'pleading', 'cornered', 'out_of_depth', 'submissive_longing', 'desperate_for_approval']],
    l: [[], ['obsessed', 'hooked', 'cant_let_go', 'codependent', 'clingy', 'love_addiction', 'limerent', 'separation_anxiety', 'holding_on_too_tight', 'resentful_need', 'trauma_bonded', 'starved_for_them']],
};
// Extra meters (engine/meters.js MORE_METERS). Two-sided ones (re, pe) have a minus list too.
const MORE = {
    ob: [['obsessed', 'fixated_watching', 'limerent', 'keeping_tabs', 'cant_let_go', 'hooked', 'shrine_keeping', 'love_addiction']],
    po: [['possessive', 'possessive_lust', 'staking_a_claim', 'possessive_tenderness', 'possessive_cruelty', 'territorial']],
    je: [['jealous', 'jealous_lust', 'retroactive_jealousy', 'competing_for_them', 'jealous_fury', 'afraid_to_be_replaced', 'envious']],
    pr: [['protective', 'protective_rage', 'watching_over', 'keeping_vigil', 'angry_for_them']],
    re: [['proud_of_them', 'admiration_to_desire', 'intellectual_chemistry'], ['contemptuous', 'icy_contempt', 'condescending', 'belittling', 'dismissive', 'unimpressed']],
    fa: [['aesthetic_fascination', 'intellectual_chemistry', 'curious', 'morbid_curiosity', 'hypnotised', 'checking_out']],
    pe: [['idealised_stranger', 'reverent_desire', 'worshipful'], ['disappointed_in_them', 'disenchanted']],
    de: [['codependent', 'clingy', 'separation_anxiety', 'resentful_need', 'trauma_bonded', 'cant_lose_another']],
    hu: [['hungry_to_ruin', 'violent', 'cruel', 'sadistic_glee', 'breaking_them', 'murderous', 'enjoying_their_fear', 'murderous_glare']],
    op: [['opening_up', 'openhearted', 'confession_close']],
    gu: [['guilty', 'guilt_sick', 'contrite']],
    co: [['corrupting']],
    ca: [['caring', 'caretaker', 'aftercare_mode', 'cherishing']],
    di: [['stern', 'teaching']],
    lu: [['horny', 'heated', 'kiss_hungry', 'starved_for_them', 'forbidden_want', 'desperate_for_it', 'craving', 'guilty_lust', 'conflicted_attraction', 'dominant_hunger', 'wants_to_take', 'insatiable', 'sexually_frustrated', 'primal', 'checking_out']],
    rs: [['resentful', 'resentful_need', 'sour']],
    vo: [['seething', 'seeing_red', 'temper_tantrum', 'jealous_fury', 'spoiling_for_fight']],
    ly: [['ride_or_die_energy', 'covering_for_them']],
    gd: [['teaching']],
    cl: [['taking_notes', 'detective_mind', 'clinical_cruelty']],
    se: [['hiding_evidence', 'lying', 'fear_of_being_found_out', 'covering_for_them', 'plausible_deniability', 'hiding_it_from_family']],
    ap: [['polite_smile', 'frosty_politeness', 'playing_nice', 'borrowed_normality', 'gritted_politeness']],
    fe: [['afraid', 'dread_of_them', 'terrified_of_losing', 'skin_crawling', 'spooked']],
    ri: [['competing_for_them', 'competitive_streak']],
    sh: [['ashamed', 'guilty_lust']],
    dv: [['devoted', 'worshipful', 'indulgent', 'devotion_quiet', 'devotion_cult']],
    rt: [['hiding_arousal', 'bottling_it']],
    sw: [['manipulative', 'love_bombing', 'gaslighting']],
    cm: [['covering_for_them']],
    uw: [['feeling_small', 'worthless', 'unwanted']],
    pa: [['arms_length', 'avoidant', 'push_pull', 'withdrawn', 'stonewalling']],
    ex: [['exasperated', 'fond_exasperation', 'impatient']],
    pl: [['playful', 'tender_teasing', 'teasing_them', 'cheeky', 'mischievous']],
    pi: [['proud_of_them']],
    fm: [['feels_safe', 'cosy_happiness', 'at_ease_with_them']],
    ts: [['testing_attachment', 'testing_limits']],
};
// "strongly" (about 45) reads like a meter at 61, the level the classic meters called strong.
const scale = v => Math.min(100, Math.round(Math.max(0, v) * 61 / 45));
// feel: { 'id>name': { v } } for one person; to: the other person's key name. -> { main: { f: {up, down} }, more: { ob: {up, down} } }
export function liftFrom(feel = {}, to = '') {
    const mine = {};
    for (const [key, f] of Object.entries(feel ?? {})) { const [id, at] = key.split('>'); if (at && at === to) mine[id] = Math.max(mine[id] ?? 0, scale(f?.v ?? 0)); }
    const read = table => Object.fromEntries(Object.entries(table).map(([k, [plus = [], minus = []]]) => [k, { up: Math.max(0, ...plus.map(id => mine[id] ?? 0)), down: Math.max(0, ...minus.map(id => mine[id] ?? 0)) }]).filter(([, x]) => x.up || x.down));
    return { main: read(MAIN), more: read(MORE) };
}
// Where a bar shows now: the stronger of where it stood and what the feelings say, less what pulls against it.
// Control's and Pull's minus side is a direction, not a weakening: their "down" moves toward the other end.
export function blend(base = 0, x = null, two = true) {
    if (!x) return base;
    const lo = two ? -100 : 0, clamp = v => Math.max(lo, Math.min(100, Math.round(v)));
    return clamp(Math.max(base, x.up) - x.down);
}
export function blendDir(base = 0, x = null) {
    if (!x) return base;
    const clamp = v => Math.max(-100, Math.min(100, Math.round(v)));
    if (x.up >= x.down) return clamp(Math.max(base, x.up - x.down));
    return clamp(Math.min(base, x.up - x.down));
}
// 5.1.36: her tap on a bar on 5 becomes his feeling toward her (the bar is only a view of the feelings, so the two never
// disagree). -> [{ id, v, user }] to set: the bar's first feeling for the side she moved it to, at the matching strength,
// and the feelings on the other side, or above where she put it, set to 0 so the bar lands where she left it.
// user: true for Pull's plus side (she is the one hooked), which is her own feeling.
const LEAD = { f: ['affectionate', 'contemptuous'], r: ['romantic', 'turned_off'], t: ['trusting', 'suspicious'], p: ['controlling', 'cowed'], l: ['hooked', 'hooked'] };
const unscale = v => Math.max(0, Math.min(100, Math.round(Math.abs(v) * 45 / 61)));
export function tapFeelings(key, value, feel = {}, to = '', more = false) {
    const row = (more ? MORE : MAIN)[key]; if (!row) return [];
    const [plus = [], minus = []] = row, v = Number(value) || 0, out = [];
    const now = id => { let best = 0; for (const [k, f] of Object.entries(feel ?? {})) { const [i, at] = k.split('>'); if (i === id && at === to) best = Math.max(best, f?.v ?? 0); } return best; };
    if (!more && key === 'l') {
        const t = unscale(v);
        if (v > 0) { for (const id of minus) if (now(id) > 0) out.push({ id, v: 0 }); return [...out, { id: 'hooked', v: t, user: true }]; }
        for (const id of minus) if (id !== 'hooked' && now(id) > t) out.push({ id, v: t });
        return [...out, { id: 'hooked', v: 0, user: true }, { id: 'hooked', v: t }];
    }
    const lead = more ? (v >= 0 ? plus[0] : minus[0]) : LEAD[key][v >= 0 ? 0 : 1];
    const target = unscale(v), same = v >= 0 ? plus : minus, other = v >= 0 ? minus : plus;
    for (const id of other) if (now(id) > 0) out.push({ id, v: 0 });
    for (const id of same) if (id !== lead && now(id) > target) out.push({ id, v: target });
    if (lead) out.push({ id: lead, v: target });
    return out;
}

// 5.1.40: a Bonds tag that is really a feeling (Trusts, Loves, Hates, Possessive of...) -> that feeling's id, so on 5
// setting the tag sets the feeling (bars and note agree, and it's said once). Hand-picked where the plain word is
// clear; otherwise the bar or meter the tag already stood for (TO_METER) gives its first feeling. '' for tags that are
// opinions, stances or roles (Thinks they're naive, Wants to mould, Boss of), which stay tags.
const TAG_FEEL = { fascinated: 'curious', intrigued_by: 'curious', safe_with: 'feels_safe', proud: 'proud_of_them', grateful_to: 'grateful',
    crush: 'smitten', charmed_by: 'charmed', finds_creepy: 'creeped_out', heartbroken_over: 'hurt', cant_let_go: 'cant_let_go',
    walks_on_eggshells: 'eggshells', hurt_by: 'hurt', betrayed_by: 'betrayed', rejected_by: 'rejected', used_by: 'used', abandoned_by: 'left_behind',
    disappointed: 'disappointed_in_them', embarrassed_by: 'embarrassed', already_mourning: 'grieving', disgusted_by: 'disgusted', fears: 'afraid',
    revenge: 'vengeful', judges: 'condescending', cold_shoulder: 'silent_treatment', hates: 'hateful', despises: 'contemptuous', resents: 'resentful',
    loves: 'affectionate', possessive: 'possessive', obsessed: 'obsessed', jealous: 'jealous', smitten: 'smitten', turned_off_by: 'turned_off', idealises: 'worshipful', idolises: 'worshipful', hides_life_from: '' };
export function tagFeeling(id, toMeter = {}) {
    if (id in TAG_FEEL) return TAG_FEEL[id];
    const m = toMeter[id]; if (!m) return '';
    const [k, sign] = m;
    if (LEAD[k]) return k === 'l' ? '' : LEAD[k][sign >= 0 ? 0 : 1];
    const row = MORE[k]; return row ? (sign >= 0 ? row[0]?.[0] : row[1]?.[0]) ?? '' : '';
}
