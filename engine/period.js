// Setting lines (1950s\u201360s America; since 2.0.6 also the 1980s, 1990s, 2010s and 2020s, America or England): picks which lines from data/catalogue/period.js go with this reply. A line
// is about one person and only goes when something on the cards wakes it, the person's Period tab allows it, and
// it is written for their gender (he, she, or any). Opus 5.5 gets them as short plain sentences under one heading
// that says they are the world around the two of them, not who they are. Pure functions; app/note.js works out
// who leads, whether the scene is sexual and what is in play, and engine/prompt.js places the lines.

import { isEveryday } from './v5/wake.js';
import { MOODS } from '../data/catalogue.js';
import { PERIOD } from '../data/catalogue/period.js';
const MOOD_CAT = new Map(MOODS.map(m => [m.id, m.category]));

export const ERA_LINE_CHOICES = [1, 2, 3, 4, 5, 6, 8, 10];
// The sets of setting lines (2.0.6), one per era, each written for America, England or both.
export const ERA_SETS = [['60s', '1960s'], ['80s', '1980s'], ['90s', '1990s'], ['10s', '2010s'], ['20s', '2020s']];
export const PLACES = [['us', 'America'], ['uk', 'England']];
// The set a Story-tab period belongs to, and the place it names ('' when it names none).
export const eraSetOf = id => { const m = /^era_(19|20)([0-9])0s/.exec(id ?? ''); if (!m) return ''; const d = `${m[2]}0s`;
    return m[1] === '19' ? (d === '50s' || d === '60s' ? '60s' : ['80s', '90s'].includes(d) ? d : '') : ['10s', '20s'].includes(d) ? d : ''; };
export const placeOf = id => /america/.test(id ?? '') ? 'us' : /britain|england|scotland/.test(id ?? '') ? 'uk' : '';
// Which sets are on and which place counts, for one character's chat. choice: { on: { set: true | false }, place }
// from the Setting tab. The Story-tab period's set is on unless switched off there; any other set only when switched
// on. The place is the one picked, else the one the Story period names, else America. The 1950s\u201360s lines are
// America's, so 1960s Britain gets none of them unless they're switched on by hand.
export function settingFor(eraId = '', choice = {}) {
    const story = eraSetOf(eraId), on = choice?.on ?? {};
    const place = PLACES.some(([k]) => k === choice?.place) ? choice.place : placeOf(eraId) || 'us';
    const sets = ERA_SETS.map(([k]) => k).filter(k => on[k] === true || (on[k] !== false && k === story && !(k === '60s' && placeOf(eraId) === 'uk')));
    return { sets, place, story };
}
export const periodEra = (id, choice) => settingFor(id, choice).sets.length > 0;
// Soft or feminine ways on a man, and mannish ways on a woman (the "Not like the others" line).
const FEMININE = ['feminine', 'girlish', 'prissy'], MASCULINE = ['masculine', 'swagger'];
const at = (moods, ids, min = 41) => Math.max(0, ...ids.map(id => moods?.[id] ?? 0).filter(v => v >= min));

// When a line can go, for person k with the other person o. c is the context below.
const WHEN = {
    lead: (c, k, o) => c.top === k,
    under: (c, k, o) => c.top === o,
    mixed: c => new Set([c.g.n, c.g.u]).size === 2 && [c.g.n, c.g.u].every(x => x === 'he' || x === 'she'),
    notMixed: c => !WHEN.mixed(c),
    sameSex: c => c.g.n === c.g.u && ['he', 'she'].includes(c.g.n),
    romance: c => Boolean(c.romance),
    heat: c => Boolean(c.heat),
    wed: (c, k) => Boolean(c.wed) || (c.moods[k]?.married_status ?? 0) >= 41,
    unwed: (c, k) => !WHEN.wed(c, k),
    // 5.1.42: neither is married to each other or to anyone else (an affair, a spouse far away): "when are they getting
    // engaged" lines don't fit a married man and his mistress.
    free: c => !c.wed && !c.taken,
    bedLead: (c, k) => Boolean(c.heat) && c.bedTop === k,
    bedYield: (c, k, o) => Boolean(c.heat) && c.bedTop === o,
    // Wanting to give way (or to rule) in bed: only while they aren't the one leading (or being led) right now,
    // so a man with a submissive streak who is on top in this scene doesn't get a line about kneeling.
    // In a sexual scene they only go while that person is actually being led (or leading).
    subWish: (c, k, o) => Boolean(c.sub[k]) && (c.heat ? c.bedTop === o : c.top !== k),
    domWish: (c, k, o) => Boolean(c.dom[k]) && (c.heat ? c.bedTop === k : c.top !== o),
    medicine: c => Boolean(c.medicine),
    young: (c, k) => c.ages[k] > 0 && c.ages[k] <= 20,
    single: (c, k) => c.ages[k] >= (c.g[k] === 'she' ? 25 : 30) && !WHEN.wed(c, k),
    midlife: (c, k) => c.ages[k] >= 45,
    older: (c, k, o) => c.ages[k] > 0 && c.ages[o] > 0 && c.ages[k] - c.ages[o] >= 8,
    younger: (c, k, o) => c.ages[k] > 0 && c.ages[o] > 0 && c.ages[o] - c.ages[k] >= 8,
    heightOdd: (c, k) => (c.g[k] === 'he' && c.heights[k] > 0 && c.heights[k] <= 168) || (c.g[k] === 'she' && c.heights[k] >= 175),
    againstType: (c, k) => (c.g[k] === 'he' && at(c.moods[k], FEMININE) > 0) || (c.g[k] === 'she' && at(c.moods[k], MASCULINE) > 0),
};
// How strongly a line's own triggers fire for this person (0: not at all).
function wake(line, c, k) {
    const moods = c.moods[k] ?? {}, prefs = c.prefs[k] ?? {};
    const hits = [];
    if (line.ids) hits.push(at(moods, line.ids));
    if (line.cats) hits.push(Math.max(0, ...Object.entries(moods).filter(([id, v]) => v >= 41 && line.cats.includes(MOOD_CAT.get(id))).map(([, v]) => v)));
    if (line.turns) hits.push(Math.max(0, ...line.turns.map(id => prefs[id] ?? 0).filter(v => v > 40)));
    if (line.ties && line.ties.some(id => (c.ties[k]?.[id] ?? 0) >= 41)) hits.push(70);
    if (line.need && (c.needs[k] ?? []).includes(line.need)) hits.push(60);
    if (line.scene && line.scene.some(key => c.scene[key])) hits.push(line.w ?? 60);
    if (line.dyn && line.dyn.includes(c.dynGroup)) hits.push(line.w ?? 55);
    return Math.max(0, ...hits);
}
// 5.1.44: what on this person's cards woke the line, in plain words, so a period combo can name what it joins
// ("Easterman's repressed meets the 1960s"). '' when only the when-conditions woke it.
const plainId = id => String(id).replace(/_/g, ' ');
export function wakeBy(line, c, k) {
    const moods = c.moods[k] ?? {}, prefs = c.prefs[k] ?? {};
    const mood = (line.ids ?? []).filter(id => (moods[id] ?? 0) >= 41).sort((a, b) => moods[b] - moods[a])[0];
    if (mood) return { kind: 'trait', id: mood, label: c.label?.(mood) ?? plainId(mood) };
    const turn = (line.turns ?? []).filter(id => (prefs[id] ?? 0) > 40).sort((a, b) => prefs[b] - prefs[a])[0];
    if (turn) return { kind: 'turn', id: turn, label: c.noun?.(turn) ?? plainId(turn) };
    const fam = line.cats ? Object.entries(moods).filter(([id, v]) => v >= 41 && line.cats.includes(MOOD_CAT.get(id))).sort((a, b) => b[1] - a[1])[0]?.[0] : '';
    if (fam) return { kind: 'feeling', id: fam, label: c.label?.(fam) ?? plainId(fam) };
    const w = line.when ?? [];
    if (w.includes('subWish') || w.includes('bedYield')) return { kind: 'bed', id: 'led', label: 'being led in bed' };
    if (w.includes('domWish') || w.includes('bedLead')) return { kind: 'bed', id: 'leading', label: 'leading in bed' };
    return null;
}
// 5.1.44: is the line woken by this very reply (not only by something always true)? Something lit or landed this
// reply, a bed role while this reply is sexual (heatNow: desire just landed or the scene's words are sensual, not
// arousal left over from earlier), or her message bringing its subject in.
const LIVE_WHEN = ['heat', 'bedLead', 'bedYield', 'subWish', 'domWish'];
function liveNow(line, c, k) {
    if ((line.when ?? []).some(w => LIVE_WHEN.includes(w)) && c.heat && c.heatNow) return true;
    if ((line.turns ?? []).some(id => c.lit?.[k]?.has(id))) return true;
    if ((line.ids ?? []).some(id => c.landed?.[k]?.has(id))) return true;
    return false;
}
const hasTriggers = line => ['ids', 'cats', 'turns', 'ties', 'need', 'scene', 'dyn'].some(key => line[key]);
// A small seeded shuffle, so the same reply always gets the same lines (a swipe or re-read shows the same ones)
// while the next reply can bring different ones.
function seededOrder(list, seed) {
    let x = Math.imul((Number(seed) || 0) + 1, 0x9E3779B9) >>> 0;
    const next = () => { x = (x + 0x6D2B79F5) >>> 0; let t = Math.imul(x ^ (x >>> 15), x | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
}
// The text of a line for someone: their gender's own version, or the one for anyone. '' when there is none.
export const periodText = (line, gender) => (gender === 'he' || gender === 'she' ? line[gender] : '') || line.any || '';
const fill = (text, map) => text.replace(/\{(\w+)\}/g, (m, key) => map[key] ?? m);

// c: { era (the Story-tab period id), choice (the Setting tab's { on, place }), n, u (names), g: { n, u } ('he' | 'she' | 'they'), top / bedTop ('n' | 'u' | ''), heat, romance, wed,
//   medicine, sub / dom: { n, u } (has a submissive or dominant streak), scene: { key: true }, moods / prefs / ties /
//   needs / ages / heights: { n, u }, dynGroup (the pair's dynamic group key, '' when none), off: { n, u } (Sets of line ids switched off on their Period tab), cap, seed }.
// Returns every line that applies right now, most important first, with the ones sent this reply marked.
// 5.1.40 (her ask): two kinds of period line. Combos are about something on someone's own cards (a taste, a
// sexuality, a mind, a manner, a vice, their body or age, the two of them): they go as before, the specific flavour.
// World lines are the general 1960s (who has the say, money, the office, dress, neighbours, the police): the cached
// guide already keeps the story set in its time, so these go only when the player's message brings their subject in,
// or now and then (one reply in four), one at a time. "A man's say" led every single note before, as the heaviest line.
export const WORLD_CATS = new Set(['power', 'seen', 'money', 'home', 'dating', 'world', 'name', 'scene', 'crime']);
const LINE_STOP = new Set(['about', 'after', 'again', 'other', 'their', 'there', 'these', 'thing', 'things', 'which', 'while', 'would', 'could', 'should', 'people', 'person', 'still', 'never', 'where', 'every', 'being', 'often', 'usually', 'expected', 'because', 'before', 'around', 'without', 'someone', 'something', 'anyone', 'nobody', 'woman', 'women', 'their', 'whole']);
const wordsCache = new Map();
const lineWords = line => { let w = wordsCache.get(line.id); if (w) return w;
    const t = [line.label, line.sub, line.he, line.she, line.any].filter(Boolean).join(' ').replace(/\{\w+\}/g, ' ').toLowerCase().replace(/[\u2019']s\b/g, '');
    w = [...new Set(t.split(/[^a-z]+/).filter(x => x.length >= 5 && !LINE_STOP.has(x) && !isEveryday(x)).map(rootOf))]; wordsCache.set(line.id, w); return w; };
// 5.1.49: a line is touched when her message names its subject (a telling word of its label: "Divorced", "Gossip",
// "Smoking") or shares two telling words with its text. Everyday words never count (engine/v5/wake.js): "doctor",
// "whether", "behind" and "tired" woke lines about bruises and blamed mothers in a breakfast scene before this.
const LABEL_SUBJECT = new Set(['smoking', 'drinking', 'church', 'guns', 'bars', 'cars', 'beach', 'gambling', 'stealing']);
const rootOf = w => w.replace(/(?:ies|ing|ed|es|s|e)$/, '').slice(0, 7);
const labelCache = new Map();
const labelRoots = line => { let r = labelCache.get(line.id); if (r) return r;
    r = [...new Set(String(line.label ?? '').toLowerCase().replace(/[\u2019']s\b/g, '').split(/[^a-z]+/).filter(x => x.length >= 4 && !LINE_STOP.has(x) && (LABEL_SUBJECT.has(x) || !isEveryday(x))).map(rootOf))]; labelCache.set(line.id, r); return r; };
const touchedBy = (line, said) => { if (!said) return false; const words = said.toLowerCase().split(/[^a-z]+/);
    const roots = new Set(words.filter(x => x.length >= 4).map(rootOf));
    if (labelRoots(line).some(r => roots.has(r))) return true;
    const have = new Set(words.filter(x => x.length >= 5 && !isEveryday(x)).map(rootOf)); return lineWords(line).filter(x => have.has(x)).length >= 2; };
export function periodLines(c) {
    const { sets, place } = settingFor(c.era, c.choice);
    if (!sets.length) return [];
    const found = new Map();
    for (const k of ['n', 'u']) {
        const o = k === 'n' ? 'u' : 'n', gender = c.g[k];
        for (const line of PERIOD) {
            if (!sets.includes(line.era) || (line.place && line.place !== place)) continue;
            const text = periodText(line, gender);
            if (!text || c.off?.[k]?.has(line.id)) continue;
            // 5.1.44 (her ask): lines that read as a licence (no state calls a husband forcing his wife a crime, getting
            // someone committed is easy) never go on their own; only when kept by hand on the Period page.
            if (line.hand && !c.keep?.[k]?.has(line.id)) continue;
            if (line.other && c.g[o] !== line.other) continue;
            if ((line.when ?? []).some(w => !WHEN[w]?.(c, k, o))) continue;
            const score = hasTriggers(line) ? wake(line, c, k) : (line.w ?? 60);
            if (!score) continue;
            const world = WORLD_CATS.has(line.cat) && !line.specific, touched = touchedBy(line, c.said ?? '');
            const item = { id: line.id, who: k, label: line.label, group: line.group ?? '', score: score + (k === 'n' ? 5 : 0) + (touched ? 40 : 0), world, touched,
                ...(c.v5 ? { kept: Boolean(line.hand), live: liveNow(line, c, k), by: wakeBy(line, c, k), cat: line.cat } : {}),
                text: fill(text, { who: c[k], other: c[o], age: c.ages[k] || '' }) };
            // The same line for both of them: keep the one it fits better.
            if (!found.has(line.id) || found.get(line.id).score < item.score) found.set(line.id, item);
        }
    }
    const all = [...found.values()];
    // 5.1.44 Moodweaver 5: the specific lines (a taste, a sexuality, the mind, manners, the body, the two of them) aren't
    // sent here; app/note.js offers the ones this reply wakes to the combo picker, joined to what on the cards woke them.
    // World lines (who has the say, money, neighbours, the police) go only when the scene has other people in it or
    // her message brings their subject in (or about one reply in four while others are around), one at a time; a line kept
    // by hand goes when the reply wakes it or one reply in four, one at a time.
    if (c.v5) {
        let worldSent = 0, keptSent = 0;
        const out = [...all].sort((a, b) => b.score - a.score).map(x => {
            const now = (Number(c.seed) || 0) % 4 === 0;
            if (x.kept) { const ok = keptSent < 1 && (x.touched || x.live || now); if (ok) keptSent++; return { ...x, sent: ok }; }
            if (x.world) { const ok = worldSent < 1 && (x.touched || (Boolean(c.outsiders) && now)); if (ok) worldSent++; return { ...x, sent: ok }; }
            return { ...x, sent: false, combo: x.touched || x.live };
        });
        // 5.1.49 (her choice, per character): "Every reply" also sends one specific line each reply. What this reply woke
        // goes first; otherwise the strongest few take turns by reply number, so it doesn't repeat. It's then no combo.
        if (c.everyReply) {
            const spec = out.filter(x => !x.kept && !x.world);
            // Affair lines only when this reply woke them (her rule: the affair comes up rarely, about 1 reply in 10).
            const woke = spec.filter(x => x.combo), pool = woke.length ? woke : spec.filter(x => x.cat !== 'affairs').slice(0, 12);
            const pick = pool.length ? pool[(Number(c.seed) || 0) % pool.length] : null;
            if (pick) return out.map(x => x === pick ? { ...x, sent: true, combo: false } : x);
        }
        return out;
    }
    const cap = ERA_LINE_CHOICES.includes(Number(c.cap)) ? Number(c.cap) : 3;
    // The strongest line always goes first (power, when someone holds it, is weighted to lead); the rest take
    // turns in bands of 20, shuffled by the reply number, so a long story keeps meeting new sides. One line per group.
    const band = x => Math.floor(x.score / 20);
    // 5.1.40: with the player's message to go by (c.said), what it touches goes first; the rest are drawn by weight with
    // the reply number as the dice, so a heavy line comes up more often without going out every single reply.
    let order;
    if (c.said != null) {
        const r = seededOrder(all.map((_, i) => i), c.seed), key = new Map(all.map((x, i) => [x, ((r.indexOf(i) + 0.5) / all.length) ** (60 / Math.max(10, x.score))]));
        order = [...all].sort((a, b) => (b.touched - a.touched) || key.get(b) - key.get(a));
    } else {
        const lead = [...all].sort((a, b) => b.score - a.score)[0];
        order = lead ? [lead, ...seededOrder(all.filter(x => x !== lead), c.seed).sort((a, b) => band(b) - band(a))] : [];
    }
    const groups = new Set(), worldTurn = c.said == null || (Number(c.seed) || 0) % 4 === 0;
    let sent = 0, worldSent = 0;
    return order.map(x => {
        const worldOk = !x.world || (x.touched && worldSent < 1) || (worldTurn && worldSent < 1);
        const ok = sent < cap && worldOk && !(x.group && groups.has(x.group));
        if (ok) { sent++; if (x.world) worldSent++; if (x.group) groups.add(x.group); }
        return { ...x, sent: ok, ...(x.world && !ok && !x.touched && !worldTurn ? { rests: true } : {}) };
    });
}

// Tie, trait and turn-on ids app/note.js reads to work out who leads, whether doctors are involved, whether it is
// a romance, and whether someone has a submissive or dominant streak.
export const POWER_ROLES = ['has_power_over', 'boss_of', 'captor_of', 'doctor_of', 'guardian_of', 'employs_in_house', 'parent_of', 'teacher_of', 'mentor', 'leads', 'creator_of', 'deals_to'];
export const UNDER_ROLES = ['under_power', 'works_for', 'captive_of', 'patient_of', 'ward_of', 'in_service_to', 'child_of', 'student_of', 'follows', 'creation_of', 'buys_from'];
export const POWER_PAIRS = ['married', 'engaged', 'arranged_marriage', 'marriage_of_convenience', 'power_imbalance', 'age_gap', 'captor_captive', 'gilded_cage', 'spoiled_captive', 'bought_and_paid', 'sugar', 'office_romance', 'held_by_threat'];
export const MEDICINE_ROLES = ['doctor_of', 'patient_of'];
export const MEDICINE_PAIRS = ['scientist_and_subject'];
export const ROMANCE_PAIRS = ['dating', 'engaged', 'married', 'lovers', 'long_term_partners', 'affair', 'secret_relationship', 'friends_with_benefits', 'situationship', 'courting_pair', 'forbidden_love', 'slow_burn', 'mutual_pining', 'obsessive_love', 'love_hate'];
export const SUB_TRAITS = ['soft_sub', 'slave_role', 'living_statue_role', 'human_furniture_role', 'task_focused_sub', 'submissive', 'bottom', 'service_submissive', 'obedient', 'owned', 'doll', 'pet_kitten', 'pet_puppy', 'pet_doe', 'pet_pig', 'pet_cow', 'pet_pony', 'ravished', 'role_reversal_sub', 'rope_bunny'];
export const SUB_TURNS = ['being_humiliated', 'being_dressed', 'masochist', 'crossdressing_play', 'degradation_in_bed', 'spanking_receiving', 'caning_receiving', 'whipping_receiving', 'being_made_dumb', 'being_dehumanised'];
export const DOM_TRAITS = ['pleasure_dom', 'courtly_dom', 'disciplinarian', 'princess_dominance', 'dominant', 'top', 'mistress', 'mommy', 'gentle_dominant', 'owner', 'brat_tamer', 'doll_keeper', 'ravishing', 'role_reversal_dom', 'rigger'];
export const DOM_TURNS = ['sadist', 'humiliating_others', 'degrading', 'spanking_giving', 'caning_giving', 'whipping_giving', 'dumbification', 'dehumanising_others'];
// What else is in play for both of them: something carried (items), a skill at 5 or more, a turn-on above 40, a
// mood, place or fact at clear or above, a tie between them, or something on the Story tab.
export const SCENE = {
    other_one: { story: ['trope_other_one'], turns: ['being_the_other_woman'] },
    found_out: { story: ['trope_found_out'] },
    medicine: { items: 'syringe pills stethoscope scalpel morphine', skills: ['medicine', 'surgery', 'psychiatry'], turns: ['doctors', 'hospital_gowns', 'gurneys', 'straitjackets', 'clinical_voice', 'medplay_giving', 'medplay_receiving'],
        moods: ['sedated', 'hospital_ward', 'hysterical', 'after_shock_treatment', 'on_thorazine', 'truth_serum', 'experimental_drug', 'needle_marks', 'asylum_ward', 'operating_theatre', 'hydrotherapy_room', 'morgue', 'committed', 'enrolled_in_trial', 'nurse', 'hysteria', 'nervous_breakdown', 'neurasthenia', 'sexual_psychopath', 'dementia_praecox', 'frigidity', 'psychiatric_nurse', 'orderly', 'lab_technician', 'lab_coat', 'cold_surgeon'], story: ['asylum_horror'] },
    secrets: { items: 'letter letters photograph photo key keys recorder diary', skills: ['wiretapping', 'stalking', 'blackmail', 'disguise'], turns: ['almost_caught', 'risky_places', 'being_followed', 'polaroids', 'tape_recordings', 'filming_someone', 'being_filmed', 'love_letters'],
        moods: ['fear_of_being_found_out', 'hiding_evidence', 'false_persona', 'keeping_tabs', 'hiding_it_from_family', 'covering_for_them', 'closeted', 'informant', 'kept', 'records_room', 'reputation_at_stake'], ties: ['stalks', 'secret_relationship'] },
    affair: { items: 'ring lipstick', turns: ['taken_people', 'being_the_other_woman', 'being_cheated_on', 'cuckolding', 'wedding_rings'],
        moods: ['forbidden_want', 'jilted', 'betrayed', 'lipstick_smeared'], ties: ['affair', 'secret_relationship'], story: ['trope_affair', 'trope_cheating', 'trope_other_one', 'trope_found_out'] },
    faith: { items: 'rosary bible cross crucifix', turns: ['piety', 'hierophilia', 'sinfulness', 'clergy', 'penance'], moods: ['guilt_sick', 'forsaken', 'righteous', 'guilty_lust'] },
    babies: { turns: ['breeding_giving', 'breeding_receiving', 'pregnant_bellies', 'lactation'] },
    dress: { skills: ['fashion_sense', 'hairdressing', 'sewing'], turns: ['set_hair_pearls', 'stocking_fetish', 'glove_fetish', 'corsetry_fetish', 'lipstick', 'sharp_suits', 'undone_ties', 'waistcoats_braces', 'greased_hair', 'slow_undressing', 'lingerie'], moods: ['well_dressed', 'vain'] },
    pictures: { items: 'camera polaroid film', skills: ['photography'], turns: ['polaroids', 'filming_someone', 'being_filmed', 'exhibitionist', 'voyeur', 'burlesque_attraction', 'posing_someone'] },
    war: { items: 'tags medal', turns: ['scars', 'uniformed_people', 'dog_tags'], moods: ['traumatised', 'scarred'] },
    appearances: { turns: ['social_climbing', 'meticulous_presentation', 'rule_followers', 'preppy_types', 'rich_people'], moods: ['keeps_up_appearances', 'keeps_up_appearances', 'gossipy', 'hiding_it_from_family'], ties: ['neighbours'] },
    suspicion: { skills: ['wiretapping'], turns: ['being_followed', 'detectives'], moods: ['paranoid', 'suspicious', 'false_persona', 'keeping_tabs', 'paranoid_personality', 'persecution_complex', 'persecutory_delusion'], ties: ['suspicious_of'], story: ['cold_war_horror'] },
    guns: { items: 'gun revolver pistol rifle shotgun bullets', skills: ['marksmanship'], turns: ['gun_play', 'hoplophilia', 'gun_oil_smell'] },
    road: { items: 'keys car', skills: ['driving'], turns: ['backseat', 'bikers', 'strangers', 'being_kidnapped'], moods: ['in_a_car'] },
    youth: { skills: ['guitar', 'bass', 'drums', 'dancing'], turns: ['greasers', 'beatniks', 'cheerleaders_jocks', 'rock_stars', 'bad_boy_girl', 'rebelliousness'], moods: ['rebellious'] },
    experiments: { skills: ['hypnosis', 'psychiatry', 'chemistry'], turns: ['being_experimented_on', 'hypnotising', 'being_hypnotised', 'conditioning_kink', 'scientists'], moods: ['experimenter_role', 'experimenter_role', 'lab_subject'], ties: ['scientist_and_subject'], story: ['unethical_experiments', 'experiment', 'subject_and_scientist'] },
    bars: { moods: ['bar_club', 'party_scene_regular', 'club_bathroom'], skills: ['bartending'] },
    rooms: { moods: ['hotel_room', 'cheap_motel'] },
    diner: { moods: ['late_night_diner'] },
    office: { moods: ['at_work', 'corporate_office', 'corporate_suit', 'devoted_secretary'], ties: ['coworkers', 'office_romance'] },
    mourning: { moods: ['funeral', 'graveside', 'emptied_home', 'grieving', 'bereaved'] },
    nowhere: { moods: ['isolated', 'snowed_in', 'abandoned'] },
    dining: { moods: ['fancy_restaurant'] },
    public: { moods: ['public'] },
    police: { moods: ['interrogation_room', 'suspected', 'wanted', 'corrupt_cop'], ties: ['shared_alibi'] },
    night: { moods: ['late_night', 'rooftop_night', 'night_owl'] },
    beach: { moods: ['beach'] },
};
export const touchedFor = (line, said) => touchedBy(line, said);
