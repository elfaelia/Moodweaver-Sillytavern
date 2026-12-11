import { pronounize } from './pronouns.js';
import { keyName } from './util.js';
import { TURN_BY_ID, TURN_MERGED } from './turns.js';
import { BY_ID } from '../data/catalogue.js';
import { themeOf } from './v5/meet.js';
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
// 5.1.44 (her picks on the combos review): every turn-on combo rewritten. Each one is something she did or showed
// that lit one of his turn-ons, meeting a feeling of his, and says what is charged between them: never what he does
// next, how she takes it, or which way it goes. They are read by group as well as by id, so any turn-on in a group
// counts (her ask: they work with everything that can be turned on), and the line names the actual thing that lit
// ("Lamb's nightgowns meets Easterman's tenderness"). One person's state on its own (shame and want, devotion past
// its limits, the obsession taking it in) and always-true pairs (a clinical man who wants her) were cut: they went
// out on a timer rather than when something happened. A lit turn-on no row names still meets his strongest warm or
// wanting feeling at her (Noticed), so every turn-on can pair.
const feelOf = (c, ids, min = 41) => ids.filter(id => (c.moods?.[id] ?? 0) >= min).sort((a, b) => c.moods[b] - c.moods[a])[0] ?? '';
const litOf = (c, ids = [], subs = []) => [...(c.lit ?? [])].find(id => ids.includes(id) || subs.includes(TURN_BY_ID[id]?.sub)) ?? '';
const wanting = (c, min = 41) => (c.desire?.a ?? 0) >= min;
const DESIRE_FEEL = ['horny', 'heated', 'craving', 'desperate_for_it', 'kiss_hungry', 'seductive', 'flirty', 'jealous_lust'];
const WARM_FEEL = ['affectionate', 'tender', 'devoted', 'lovesick', 'worshipful', 'soft', 'indulgent', 'cherishing', 'fond', 'adoring', 'soft_spot', 'proud_of_them', 'protective', 'caretaker'];
// [name, test(c) -> { thing, feel } | null, text(n, u, m), themes]
const R = (name, spec, text, themes) => [name, c => {
    const thing = spec.lit || spec.subs ? litOf(c, spec.lit, spec.subs) : '';
    if ((spec.lit || spec.subs) && !thing && !(spec.rival && (c.more?.ri ?? 0) >= 61)) return null;
    const feel = spec.feel ? feelOf(c, spec.feel, spec.min ?? 41) : '';
    if (spec.feel && !feel && !(spec.want && wanting(c, spec.want))) return null;
    if (spec.needWant && !wanting(c, spec.needWant)) return null;
    return { thing, feel: feel || (spec.want ? 'want' : '') };
}, text, themes];
// How the lit thing reads with her name: "Lamb's obedience", "Lamb, innocent," (a kind of person), "being chosen by
// Lamb" (something done to him). Feelings read "Easterman (affectionate)", since most are words like tender or proud.
const T = (m, n, u, d) => { const t = m?.thingLabel; if (!t) return d;
    if (/ (?:people|types|partners)$/.test(t)) return `${u}, ${t.replace(/ (?:people|types|partners)$/, '')},`;
    if (/^being /.test(t)) return `${t} by ${u}`;
    return `${u}'s ${t}`; };
const F = (m, n, d) => m?.feel && m.feel !== 'want' ? `${n} (${m.feelLabel ?? m.feel})` : d;
export const COMBOS = [
    R('Mine', { lit: ['defiance', 'rebelliousness', 'stubbornness', 'a_struggle', 'being_ignored', 'brattiness', 'struggling_self'], rival: true, feel: ['possessive', 'jealous', 'territorial', 'controlling', 'staking_a_claim'] },
        (n, u, m) => `${T(m, n, u, `what ${u} just did`)} meets ${F(m, n, `${n}'s possessiveness`)}: something ${n} thinks of as belonging to ${n} has been tested`, ['possession']),
    R('Undone', { lit: ['crying', 'vulnerability', 'helplessness', 'trembling_people', 'begging', 'whimpering', 'brokenness', 'voice_cracking'], feel: ['guilty', 'contrite', ...WARM_FEEL] },
        (n, u, m) => `${T(m, n, u, `${u}'s distress`)} meets ${F(m, n, `the soft place in ${n}`)}: ${n}'s resolve is what's on the line`, ['tenderness']),
    R('Feeding on it', { lit: ['crying', 'screams', 'being_feared', 'begging', 'trembling_people', 'watching_break', 'whimpering', 'being_scared'], feel: ['sadistic_glee', 'cruel', 'toying', 'predatory', 'bloodthirsty', 'power_drunk', 'breaking_them'] },
        (n, u, m) => `${T(m, n, u, `${u}'s fear`)} meets ${F(m, n, `the part of ${n} that enjoys fear`)}: the fear has an audience`, ['cruelty']),
    R('Hate-heat', { feel: ['angry', 'resentful', 'contemptuous', 'seething', 'icy_contempt'], min: 41, needWant: 61 },
        (n, u, m) => `want and ${m?.feelLabel ?? 'anger'} in ${n} at once, both pointed at ${u}`, ['desire', 'anger']),
    R('Good', { lit: ['obedience', 'submissiveness', 'good_manners', 'surrender', 'being_pet_named', 'silent_obedience', 'kneeling_self', 'praise_in_bed', 'giving_in'], feel: ['affectionate', 'indulgent', 'proud_of_them', 'caretaker', 'fond_exasperation', 'devoted'] },
        (n, u, m) => `${T(m, n, u, `${u}'s obedience`)} meets ${F(m, n, `${n}'s indulgence`)}: praise is in ${n}'s gift`, ['pride']),
    R('Rush', { lit: ['mortal_danger', 'danger', 'killers', 'hoplophilia', 'erotophonophilia', 'blood_on_others', 'gun_play', 'knife_play'], feel: ['horny', 'heated', 'adrenaline_high', 'thrill_of_chase'], want: 41 },
        (n, u, m) => `${T(m, n, u, 'danger')} and ${F(m, n, `${n}'s want`)} arrive in the same moment`, ['desire']),
    R('Keeping', { lit: ['vulnerability', 'crying', 'bandaged', 'brokenness', 'helplessness', 'captives', 'sickliness', 'sleepy_rumpled'], feel: ['possessive_tenderness', 'protective', 'caretaker', 'keeping_vigil', 'watching_over'] },
        (n, u, m) => `${T(m, n, u, `${u}'s need`)} meets ${F(m, n, `${n}'s care`)}: tending ${u} and holding on to ${u} sit close together in ${n}`, ['care']),
    R('Cared for', { subs: ['Cared for'], feel: [...WARM_FEEL, 'possessive_tenderness'] },
        (n, u, m) => `${m?.thingLabel ?? 'looking after someone'} meets ${F(m, n, `${n}'s tenderness`)}: looking after ${u} is in ${n}'s hands here`, ['care']),
    R('Clinical heat', { lit: ['hospital_gowns', 'clinical_voice', 'gurneys', 'being_experimented_on', 'being_studied', 'medplay_giving', 'medplay_receiving', 'clinical_scent', 'paperwork', 'white_coats', 'doctors', 'nurses'], feel: ['horny', 'heated', 'curious'], want: 41 },
        (n, u, m) => `${T(m, n, u, 'the clinic')} meets ${F(m, n, `${n}'s want`)}: work and want share the same hands here`, ['clinical', 'desire']),
    R('Taking the bait', { lit: ['brattiness', 'defiance', 'rebelliousness', 'being_teased', 'teasing', 'sarcasm', 'wit'], feel: ['playful', 'indulgent', 'fond_exasperation', 'smug', 'flirty', 'toying'] },
        (n, u, m) => `${T(m, n, u, `${u}'s provoking`)} meets ${F(m, n, `${n}'s amusement`)}: a rise is being asked for`, ['play']),
    R('Something to keep', { lit: ['keepsakes', 'polaroids', 'tape_recordings', 'love_letters', 'handwriting', 'ribbons_bows', 'pearls', 'their_pillow', 'wearing_their_clothes'], feel: ['possessive', 'obsessed', 'devoted', 'lovesick', 'worshipful'] },
        (n, u, m) => `${T(m, n, u, 'a keepsake')} meets ${F(m, n, `${n}'s attachment`)}: something of ${u}'s is within reach`, ['possession']),
    R('Punishment', { lit: ['spanking_receiving', 'caning_receiving', 'whipping_receiving', 'being_punished', 'being_cropped', 'being_scolded', 'crop_play'], feel: ['punitive', 'commanding', 'stern', 'controlling', 'disappointed_in_them'] },
        (n, u, m) => `${T(m, n, u, 'punishment')} meets ${F(m, n, `${n}'s sternness`)}: discipline and desire are in the same act`, ['control', 'desire']),
    R('Near miss', { lit: ['almost_caught', 'risky_places', 'being_the_other_woman', 'backseat', 'taken_people', 'wedding_rings', 'infidelity'], feel: ['fear_of_being_found_out', 'jumpy', 'paranoid', 'anxious', 'butterflies', 'hiding_arousal', 'daring', 'guilty'] },
        (n, u, m) => `${T(m, n, u, 'the risk')} meets ${F(m, n, `${n}'s nerves`)}: being caught is a real chance`, ['secrecy']),
    R('Cooing cruelty', { lit: ['being_mock_pitied', 'faux_sympathy_kink', 'crying', 'begging', 'whimpering'], feel: ['sadistic_glee', 'toying', 'mocking', 'weaponised_kindness', 'teasing_cruelly'] },
        (n, u, m) => `${T(m, n, u, `${u}'s tears`)} meets ${F(m, n, `${n}'s cruel streak`)}: pity and cruelty are close in ${n}`, ['cruelty']),
    R('Smoke and mouths', { lit: ['smoking', 'shotgunning', 'smoke_breath', 'oral_fixation_sound', 'lips', 'lipstick', 'kiss_swollen_lips', 'lipstick_marks', 'frosted_lips'], feel: ['flirty', 'heated', 'horny', 'seductive', 'kiss_hungry'], want: 41 },
        (n, u, m) => `${T(m, n, u, 'smoke')} and ${F(m, n, `${n}'s want`)} meet at the mouth`, ['desire']),
    R('Dressed', { subs: ['Dressed', 'Clothes and fabrics'], feel: [...DESIRE_FEEL, ...WARM_FEEL], want: 41 },
        (n, u, m) => `${u} in ${m?.thingLabel ?? 'what ' + u + ' has on'} meets ${F(m, n, `${n}'s want`)}: what ${u} has on is under ${n}'s eye`, ['desire']),
    R('Titles and names', { lit: ['titles', 'name_said', 'being_named', 'being_pet_named', 'being_claimed', 'being_owned', 'being_kept'], feel: [...DESIRE_FEEL, 'possessive', 'devoted', 'proud_of_them'], want: 41 },
        (n, u, m) => `${T(m, n, u, 'what ' + u + ' called ' + n)} meets ${F(m, n, `${n}'s want`)}: what ${u} is to ${n} has been said out loud`, ['control']),
    R('Captive heart', { lit: ['lima_syndrome', 'stockholm_captive', 'captives', 'captors', 'being_kidnapped', 'being_kept', 'keeping_someone'], feel: ['soft_spot', 'tender_after_cruelty', 'grudging_fondness', 'conflicted_attraction', 'possessive_tenderness', 'trauma_bonded'] },
        (n, u, m) => `${T(m, n, u, 'the locked door')} meets ${F(m, n, `${n}'s softening`)}: the lock and the softening are both real`, ['control', 'tenderness']),
    R('Brawl', { lit: ['fighting_foreplay', 'wrestling_for_top', 'being_cornered', 'beating_giving', 'beating_receiving', 'pinning_receiving', 'rough_handling'], feel: ['spoiling_for_fight', 'provoked', 'feral_energy', 'primal', 'horny', 'heated'], want: 41 },
        (n, u, m) => `${T(m, n, u, 'the fight')} meets ${F(m, n, `${n}'s want`)}: grabbing and holding are close`, ['desire', 'anger']),
    R('Warm side', { subs: ['Warm'], lit: ['innocence', 'kindness', 'shyness', 'earnestness', 'bookishness', 'softness'], feel: WARM_FEEL },
        (n, u, m) => `${T(m, n, u, `${u}'s warmth`)} meets ${F(m, n, `${n}'s tenderness`)}: warmth is coming from both sides`, ['tenderness']),
    R('Wanted and chosen', { subs: ['Wanted and chosen'], feel: [...WARM_FEEL, ...DESIRE_FEEL] },
        (n, u, m) => `${T(m, n, u, 'being chosen')} meets ${F(m, n, `${n}'s feeling for ${u}`)}: who chose whom is in the air`, ['tenderness']),
];
// For the review sheet: what went, and where it went (5.1.44 cuts are one person's state or always-true pairs).
export const COMBO_CUTS = [['Craving met', 'cut: Cravings already say it'], ['Snap', 'cut: stress and snaps cover it'], ['Breaking point', 'cut: stress covers it'],
    ['Then and now', 'cut: one person\u2019s state'], ['Nerves in the body', 'cut: one person\u2019s state'], ['After the treatment', 'cut: one person\u2019s state'],
    ['Claim', 'merged into Mine'], ['Prize', 'merged into Mine'], ['Treatment plan', 'cut'], ['The doctor\u2019s eye', 'cut'],
    ['Good wife\u2019s smile', 'cut'], ['Shame spiral', 'cut'],
    ['Subject or sweetheart', 'cut 5.1.44: always true for a clinical man who wants her, so it went out on a timer'], ['On schedule', 'cut 5.1.44: the same as Good, pushed toward using her'],
    ['Into the obsession', 'cut 5.1.44: fired on any turn-on for an obsessed man'], ['Wounded', 'cut 5.1.44: one person\u2019s state'], ['Mind going', 'cut 5.1.44: one person\u2019s state'],
    ['Behind closed doors', 'cut 5.1.44: two traits, always true'], ['Afraid of wanting', 'cut 5.1.44: one person\u2019s state'], ['Devoted to a fault', 'cut 5.1.44: one person\u2019s state'],
    ['Shamed into it', 'cut 5.1.44: one person\u2019s state, and it turned the shame on her'], ['Clings harder', 'cut 5.1.44: one person\u2019s state'], ['Cold method', 'cut 5.1.44: two traits, always true']];
const NOTICED = ['Noticed', null, (n, u, m) => `${T(m, n, u, `something about ${u}`)} meets ${F(m, n, `${n}'s feeling for ${u}`)}: it has ${n}'s attention`, []];
const nounOf = id => String(TURN_BY_ID[id]?.noun ?? String(id).replace(/_/g, ' ')).toLowerCase();
const feelLabel = id => id === 'want' ? 'want' : String(BY_ID[id]?.label ?? id).split('/')[0].replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase();
// custom: [{ id, a, b, name, text }] where a and b are 'turn:id' (lit last reply), 'trait:id' (lit),
// 'mood:id' (at clear or above), 'button' (a hot button went off) or 'need:id' (low).
const comboToken = (token, c) => {
    const [kind, id] = String(token).split(':');
    return kind === 'turn' ? c.lit.has(id) : kind === 'trait' ? c.litTraits.has(id) : kind === 'mood' ? (c.moods?.[id] ?? 0) >= 41
        : kind === 'button' ? c.pressed : kind === 'need' ? c.needsLow.has(id) : false;
};
export function findCombos(ctx, custom = [], n = 'they', u = 'them', all = false) {
    const c = { lit: new Set(), litTraits: new Set(), moods: {}, pressed: false, blocked: false, desire: null, needsLow: new Set(), more: {}, cravingMet: new Set(), ...ctx };
    const mine = (custom ?? []).filter(x => x?.a && x?.b && x?.name && comboToken(x.a, c) && comboToken(x.b, c)).map(x => ({ name: x.name, text: x.text || x.name, own: true, themes: [], halves: [{ id: x.a, label: x.a }, { id: x.b, label: x.b }] }));
    const done = new Set(), built = [];
    for (const [name, test, text, themes] of COMBOS) {
        const m = test(c); if (!m) continue;
        const mm = { ...m, thingLabel: m.thing ? nounOf(m.thing) : '', feelLabel: m.feel ? feelLabel(m.feel) : '' };
        if (m.thing) done.add(m.thing);
        built.push({ name, text: pronounize(text(n, u, mm), n, u), themes: [...themes, ...(m.feel && m.feel !== 'want' ? [themeOf(m.feel)].filter(Boolean) : [])].filter((t, i, a) => a.indexOf(t) === i),
            halves: [...(m.thing ? [{ id: `turn:${m.thing}`, label: mm.thingLabel }] : []), ...(m.feel ? [{ id: `feel:${m.feel}`, label: mm.feelLabel }] : [])], thing: m.thing });
    }
    // Noticed: a lit turn-on no row took, meeting his strongest warm or wanting feeling (aimed at her first).
    const free = [...c.lit].filter(id => !done.has(id));
    if (free.length) {
        const aimed = id => c.about?.[id] && c.player && String(c.about[id]).toLowerCase().includes(keyName(c.player));
        const feel = [...DESIRE_FEEL, ...WARM_FEEL].filter(id => (c.moods?.[id] ?? 0) >= 41).sort((a, b) => Number(aimed(b)) - Number(aimed(a)) || c.moods[b] - c.moods[a])[0];
        if (feel) for (const id of free.slice(0, 2)) { const mm = { thing: id, feel, thingLabel: nounOf(id), feelLabel: feelLabel(feel) };
            built.push({ name: `Noticed: ${mm.thingLabel}`, text: pronounize(NOTICED[2](n, u, mm), n, u), themes: [themeOf(feel)].filter(Boolean), halves: [{ id: `turn:${id}`, label: mm.thingLabel }, { id: `feel:${feel}`, label: mm.feelLabel }], thing: id }); }
    }
    const out = [...mine, ...built];
    return all ? out : out.slice(0, 3);
}
export function cleanCombos(list = []) {
    const t = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
    const ok = v => /^(turn|trait|mood|need):[a-z0-9_]+$/.test(v) || v === 'button';
    // A removed turn-on points at the first one that replaced it.
    const token = v => { const s = t(v, 60), to = s.startsWith('turn:') && TURN_MERGED[s.slice(5)]; return to ? `turn:${to[0]}` : s; };
    return (Array.isArray(list) ? list : []).map(x => ({ id: t(x?.id, 40) || Math.random().toString(36).slice(2, 10), a: token(x?.a), b: token(x?.b), name: t(x?.name, 40), text: t(x?.text, 160) }))
        .filter(x => ok(x.a) && ok(x.b) && x.name).slice(0, 20);
}
