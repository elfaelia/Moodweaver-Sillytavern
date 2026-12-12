// Skills: a level out of 10 per person, for the skills picked for them (data/catalogue/skills.js).
// Everyone's skills go as one short names-and-levels line. A skill's full description, the rule on how attempts go
// and any combo line only go when the scene calls for it: its words come up in the player's latest message or the
// last reply, the hidden line says someone used it last reply, or what's happening fits it (its `when` tokens:
// feelings, Mind settings, the dynamic, facts). Its level decides how attempts go. Picked skills also grow slowly with use and slip after long disuse, at their own
// pace; a pinned one stays where it is. Pure functions; app/ does the reading.
import { weightedMind } from './skill-links.js';
import { SKILL_COMBOS, SKILL_GROUPS, SKILL_MERGED } from '../data/catalogue/skills.js';
import { FEEL_COLOURS, GROUP_KEYS, TRAIT_COLOURS, TRAIT_KINDS } from '../data/catalogue/skill-colours.js';
import { BY_ID, sectionOf } from '../data/catalogue.js';
import { pronounize } from './pronouns.js';
import { pt, sceneHas, samePerson, keyName } from './util.js';

const norm = s => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\u2019\u2018]/g, "'");
export { SKILL_GROUPS };
export const SKILL_BY_ID = Object.fromEntries(SKILL_GROUPS.flatMap(g => g.rows.map(r => [r.id, { ...r, prompt: r.prompt || r.label.toLowerCase(), group: g.name, color: g.color }])));

// 1\u201310, worded so the number and the word agree; the rule line in the note says what a level does. Below zero
// (-1 to -10, the same reach as the good side) someone is actively bad at it: a hopeless liar, a cook whose food
// tastes wrong.
const SKILL_LEVELS = [[10, 'master'], [9, 'expert'], [7, 'skilled'], [5, 'competent'], [3, 'amateur'], [1, 'novice'], [-2, 'shaky'], [-4, 'poor'], [-6, 'bad'], [-8, 'terrible'], [-10, 'hopeless']];
export const skillWord = v => v === 0 ? 'off' : SKILL_LEVELS.find(([min]) => v >= min)?.[1] ?? 'hopeless';
export const SKILL_MIN = -10;
// Before 1.76 the bad side went to \u22125. Saved levels from then are doubled once, so each keeps its word
// (\u22125 hopeless becomes \u221210 hopeless); state.skillScale = 2 marks a state as already on the even scale.
export const SKILL_SCALE = 2;
export const widenSkills = (obj, scale) => scale === SKILL_SCALE ? obj : Object.fromEntries(Object.entries(obj && typeof obj === 'object' ? obj : {}).map(([id, v]) => [id, Number(v) < 0 ? Number(v) * 2 : v]));
const level = v => Math.max(SKILL_MIN, Math.min(10, Math.round(Number(v) || 0)));
const known = id => SKILL_BY_ID[id] ? id : SKILL_BY_ID[SKILL_MERGED[id]] ? SKILL_MERGED[id] : '';
// Levels by id. Skills from older versions move to the one that replaced them; the higher level wins.
export function cleanSkills(obj = {}) {
    const out = {};
    for (const [id, v] of Object.entries(obj && typeof obj === 'object' ? obj : {})) { const to = known(id); if (to && level(v) !== 0) out[to] = out[to] === undefined ? level(v) : Math.max(out[to], level(v)); }
    return out;
}
// 5.1.26: the level set by hand for each skill. Skills grow above it with use and can rust back down to it, never
// below: rust only takes back what practice gave.
export const cleanFloors = obj => Object.fromEntries(Object.entries(obj && typeof obj === 'object' ? obj : {}).filter(([id, v]) => known(id) && Number.isFinite(Number(v))).map(([id, v]) => [known(id), level(v)]));
export const cleanPins = obj => Object.fromEntries(Object.entries(obj && typeof obj === 'object' ? obj : {}).filter(([id, v]) => v && known(id)).map(([id]) => [known(id), true]));
// Progress per skill: [uses toward the next level, replies since it was last used].
export const cleanXp = obj => Object.fromEntries(Object.entries(obj && typeof obj === 'object' ? obj : {}).filter(([id, v]) => SKILL_BY_ID[id] && Array.isArray(v))
    .map(([id, [uses, idle]]) => [id, [Math.max(0, Math.round(Number(uses) || 0)), Math.max(0, Math.round(Number(idle) || 0))]]));

// How fast picked skills change by themselves. per: uses needed per level (times the current level, so
// 4 \u2192 5 takes four times as long as 1 \u2192 2). rust: replies without using it before it slips a level.
export const SKILL_PACE = {
    off: { label: 'Off: only by hand' },
    slow: { label: 'Slow', per: 8, rust: 150 },
    steady: { label: 'Steady', per: 4, rust: 100 },
    quick: { label: 'Quick', per: 2, rust: 50 },
};
export const cleanSkillPace = v => SKILL_PACE[v] ? v : 'slow';

// Words \u2192 patterns. "a|b c|stem*": whole words, spaces match any gap, '*' allows any ending.
const patterns = new Map();
const escapeRe = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const termsOf = words => [...new Set(norm(words).split(/[|,;]/).map(w => w.trim()).filter(w => w.length > 1))];
const termRe = w => new RegExp(`(?:^|[^a-z'])(?:${escapeRe(w.replace(/\*$/, '')).replace(/\s+/g, "[\\s-]+") + (w.endsWith('*') ? "[a-z']*" : '')})(?![a-z])`, 'i');
function patternFor(words) {
    if (patterns.has(words)) return patterns.get(words);
    const parts = termsOf(words);
    const re = parts.length ? new RegExp(parts.map(w => termRe(w).source).join('|'), 'i') : null;
    patterns.set(words, re); return re;
}
const calledFor = (words, scene) => Boolean(patternFor(words)?.test(scene));
// How strongly a passage calls for a skill. Each of its words that turns up counts once: a phrase 3, a word of four
// letters or more 2, a shorter one 1, divided by how many skills share that word, and a quarter for everyday words
// (COMMON). A skill is called for at 1 or more, so one telling word ("anatomy", "kiss") is enough while everyday
// ones ("body", "hand", "please") only count together. The strongest call comes first.
const COMMON = new Set([
    // questions and small words
    'how', 'why', 'what', 'who', 'where', 'please', "don't", 'sorry', 'after', 'again', 'under', 'good', 'help', 'unless', 'let me', 'let him', 'let her', 'tell me', 'trust me', 'are you okay', 'told you', 'get out', 'way out', 'let go', 'take her', 'take him',
    // the body, looks and feelings that turn up in any scene
    'body', 'blood', 'hands', 'fingers', 'lips', 'mouth', 'tongue', 'neck', 'breath', 'breath*', 'jaw', 'hair', 'nails', 'her eyes', 'his eyes', 'her face', 'his face', 'her hands', 'his hands', 'heart', 'pulse', 'bone*', 'flesh',
    'stomach', 'lungs', 'vein*', 'pupils', 'adrenaline', 'muscle*', 'pale', 'faint*', 'tired', 'hungry', 'sick', 'cold', 'hot', 'hurt', 'pain', 'tremb*', 'naked', 'closer', 'desire', 'want you',
    'nervous', 'tense', 'upset', 'scared', 'afraid', 'angry', 'cry', 'crying', 'tears', 'mood', 'anxious', 'defensive', 'ashamed', 'jealous', 'lonely', 'feel*', 'think*', 'smile*', 'grin*', 'laugh*', 'sweet', 'smooth', 'funny', 'clever', 'dry',
    'calm', 'blank', 'strong', 'heavy', 'confident', 'presence', 'hope', 'lost', 'quiet*', 'silent*', 'shadow*', 'routine', 'rest',
    // everyday verbs
    'look*', 'watch*', 'read*', 'write*', 'act*', 'play*', 'move*', 'run', 'run*', 'lift*', 'pin*', 'pick*', 'call*', 'listen*', 'follow', 'follow*', 'wait*', 'hide*', 'hiding', 'hidden', 'grab*', 'grip*', 'drag*', 'throw*', 'last*', 'longer',
    'catch', 'catch*', 'touch*', 'show* her', 'show* him', 'explain*', 'learn*', 'pretend*', 'struggl*', 'hit', 'hit*', 'swing*', 'beat*', 'fix*', 'mix*', 'pour*', 'save*', 'grow*', 'feed*', 'tuck*', 'look after', 'take care',
    'switch*', 'appear*', 'vanish*', 'swap*', 'lock*', 'check*', 'expose*', 'escape*', 'leap*', 'jump*', 'climb*', 'whisper*', 'admit*', 'question*', 'order*', 'command*', 'lead*', 'serve*', 'cut', 'speed*', 'count*', 'figure* out',
    'plan*', 'realis*', 'realiz*', 'look* up', 'look* into', 'chat*', 'date*', 'call on',
    // everyday things and people
    'water', 'old', 'war', 'door', 'window', 'wall', 'wall*', 'key*', 'keys', 'phone', 'line', 'record*', 'records', 'tape*', 'money', 'cash', 'pay', 'deal', 'deal*', 'offer*', 'price', 'price*', 'trade', 'words', 'voice', 'music',
    'beat', 'rhythm', 'mark', 'role', 'stage', 'show', 'file*', 'files', 'note*', 'notes', 'letter*', 'letters', 'page*', 'book*', 'books', 'drink', 'drink*', 'glass', 'bar', 'bottle', 'ice', 'food', 'dinner', 'breakfast', 'kitchen',
    'car', 'road', 'wheel', 'board', 'tie', 'tie*', 'tied', 'dress', 'coat', 'hat', 'shirt', 'suit', 'skirt', 'heels', 'clothes', 'wearing', 'mirror', 'mask', 'gas', 'lie', 'lies', 'lying', 'truth', 'honest', 'secret*', 'fire',
    'woods', 'snow', 'lake', 'river', 'sea', 'pool', 'bath', 'animal*', 'pet*', 'cat*', 'dog*', 'bird*', 'sit', 'stay', 'blanket', 'son', 'baby', 'mother', 'father', 'child*', 'kid*', 'children', 'men', 'man', 'team', 'staff', 'crew',
    'orders', 'wife', 'husband', 'lady', 'sir', 'proper', 'guest*', 'guests', 'host*', 'partner', 'party', 'weather', 'crowd', 'meeting', 'court', 'audience', 'van', 'trunk', 'basement', 'closet', 'bed', 'in bed', 'bedroom', 'sex',
    'police', 'evidence', 'papers', 'documents', 'envelope', 'cards', 'chips', 'dose', 'pills', 'drug*', 'lab', 'solution', 'formula', 'force', 'weight', 'pressure', 'current', 'machine*', 'doctor', 'patient*', 'ward', 'brain',
    'memory', 'shock', 'data', 'result*', 'subject*', 'test*', 'session*', 'treatment', 'therapy', 'dead', 'body', 'blade', 'shot', 'bow', 'tools', 'tool*', 'broken', 'television', 'tv', 'radio', 'film', 'picture*', 'photo*',
    'story', 'journal', 'keyboard', 'keys', 'organ', 'needle', 'stove', 'oven', 'flower*', 'flowers', 'tea', 'leaf', 'leaves', 'church', 'god', 'lord', 'heaven', 'hell', 'holy', 'number*', 'library', 'newspaper*', 'century',
    'accent', 'language', 'favour*', 'favor*', 'score', 'supply', 'border', 'costume', 'glasses', 'alibi', 'cigarette*', 'gloves', 'lawn', 'apron', 'sweetheart', 'kiss', 'chef', 'menu', 'dish', 'single', 'amp', 'stencil',
    'scarf', 'sweater', 'jumper', 'shopping', 'cheap', 'weed', 'bridge', 'rules', 'allowed', 'permission', 'schedule', 'my house', 'experienced', 'dirty', 'desire', 'complex', 'denial', 'drowsy', 'catch', 'trail', 'prey', 'rod',
    'heel', 'fetch', 'litter', 'birth', 'vet', 'cage*', 'bait', 'shelter', 'electric*', 'cell*', 'organ*', 'market', 'shares', 'director', 'department', 'facility', 'carbon', 'motor', 'single', 'twist', 'beer', 'wine', 'drunk',
    'joint*', 'tobacco', 'magic', 'coin*', 'safe', 'dial', 'combination*', 'con', 'leverage', 'fake*', 'wallet*', 'purse*', 'pocket*', 'mail', 'address', 'online', 'profile', 'rob', 'steal*', 'swipe*', 'card*', 'trick*']);
const DF = new Map();
for (const s of Object.values(SKILL_BY_ID)) for (const t of termsOf(s.words)) DF.set(t, (DF.get(t) ?? 0) + 1);
const weighed = new Map();
function termsFor(words) {
    if (weighed.has(words)) return weighed.get(words);
    const list = termsOf(words).map(t => ({ re: termRe(t), w: (t.includes(' ') ? 3 : t.replace(/\*$/, '').length >= 4 ? 2 : 1) / (DF.get(t) ?? 1) * (COMMON.has(t) ? 0.25 : 1) }));
    weighed.set(words, list); return list;
}
export function callStrength(words, scene) {
    if (!scene) return 0;
    return termsFor(words).reduce((sum, t) => sum + (t.re.test(scene) ? t.w : 0), 0);
}
// 2.3.3: which of a skill's words the scene used, for the skill sheet's "Why it's lit".
export function wordsHit(words, scene) {
    if (!scene) return [];
    return termsOf(words).filter(t => termRe(t).test(scene)).map(t => t.replace(/\*$/, '')).slice(0, 4);
}
const CALLED = 1;
// 2.0.31: the hidden line names whose skill it was ("Ellie: manipulation, lying; Kenny: driving"). This picks one
// person's: entries under their name, and (unless strict) unnamed ones, which count for everyone as before.
// An unnamed entry after a named one belongs to that same person.
export function usedBy(list = [], name = '', strict = false) {
    const first = keyName(name ?? ''), out = [];
    let owner = '';
    for (const raw of list ?? []) {
        const m = /^\s*([^:]{1,40}):\s*(.+)$/.exec(String(raw ?? ''));
        if (m) owner = m[1].trim().toLowerCase();
        const skill = (m ? m[2] : String(raw ?? '')).trim(); if (!skill) continue;
        if (owner ? Boolean(first) && (keyName(owner) === first || samePerson(owner, name)) : !strict) out.push(skill);
    }
    return out.join(', ');
}
// The hidden line names skills by label, so labels count there as well as the skill's words.
const named = (s, used) => calledFor(`${s.label}|${s.prompt}`, used) || callStrength(s.words, used) >= CALLED;
// Everything this person has, strongest first.
export function skillsOf(state) {
    if (!state) return [];
    const set = cleanSkills(state.skills), pins = cleanPins(state.skillPins);
    return Object.entries(set).map(([id, v]) => { const s = SKILL_BY_ID[id]; return { id, label: s.label, prompt: s.prompt, cue: s.cue, words: s.words, needs: s.needs ?? '', when: s.when ?? '', bad: s.bad ?? '', level: v, pinned: Boolean(pins[id]) }; })
        .sort((a, b) => b.level - a.level);
}
// Which of them the scene calls for. scene: the player's latest message and the last reply(s).
// used: what the hidden line says was used last reply. context: a Set of what's happening (app/note.js
// skillContext), matched against each skill's `when` tokens. At most `cap` (and three from context): used first, then words, then context,
// the highest level first within each.
const RANK = { used: 0, scene: 1, context: 2 };
// 5.1.55 (her report: Easterman kept conditioning Lamb in a soft bedroom scene, "Skills the scene calls on:
// conditioning"): skills for working on another person (conditioning, manipulation, control and the like) light only
// when the scene itself calls for them, never from the dynamic, power or role around them, and never just because the
// last reply used them, which fed itself (the note said he conditions her, he did, the report said so, the note again).
// Her follow-up: harder conditioning when it's needed. When she has truly defied him (engine/v5/twosides.js), the
// context lights them again.
export const COERCIVE = new Set(['manipulation', 'gaslighting', 'hypnosis', 'conditioning', 'brainwashing', 'intimidation', 'interrogation', 'mental_torture',
    'isolating', 'love_bombing', 'guilt_tripping', 'jealousy_games', 'silent_treatment', 'playing_victim', 'hot_and_cold', 'terrorising', 'control',
    'disciplining', 'degradation', 'experimentation', 'drugging', 'captivity', 'blackmail', 'torture']);
export function litSkills(state, scene = '', used = '', cap = 5, context = null) {
    const s = norm(scene), u = norm(used), fits = x => Boolean(context?.size) && ((GROUP_OF[x.id] !== 'bed' && x.id !== 'seduction') || context.has('heat')) ? x.when.split(/\s+/).filter(t => t && context.has(t)).length : 0;
    return skillsOf(state).map(x => { const pull = callStrength(x.words, s); return { ...x, pull, why: x.needs && !calledFor(x.needs, s) ? '' : u && named(x, u) && !COERCIVE.has(x.id) ? 'used' : pull >= CALLED ? 'scene' : fits(x) && (!COERCIVE.has(x.id) || context?.has('defied')) ? 'context' : '', fit: fits(x), hits: pull >= CALLED ? wordsHit(x.words, s) : x.when.split(/\s+/).filter(t => t && context?.has(t)) }; })
        // Within the scene's calls, the strongest call first; then how far from untrained (a hopeless \u22128 is as
        // worth sending as an expert 8), so a skill they are bad at isn't always the one left out.
        .filter(x => x.why).sort((a, b) => RANK[a.why] - RANK[b.why] || (a.why === 'scene' ? b.pull - a.pull : 0) || (a.why === 'context' ? b.fit - a.fit : 0) || Math.abs(b.level) - Math.abs(a.level))
        // 2.3.1: at most two from context alone (was three), the ones the moment fits most ways first, so a skill
        // isn't shown as in play just because a dynamic or a feeling is around.
        .filter((x, i, all) => x.why !== 'context' || all.slice(0, i).filter(y => y.why === 'context').length < 2).slice(0, cap);
}
// One message's worth of practice for one person: picked skills its words (or the hidden line) touch get a
// use, the rest a reply of disuse. Changes state in place and returns what to put back on a swipe:
// { xp: the progress before, levels: { id: [before, after] } }, or null when the pace is off.
export function growSkills(state, text = '', used = '') {
    const pace = SKILL_PACE[cleanSkillPace(state?.skillPace)], set = cleanSkills(state?.skills);
    if (!pace.per || !Object.keys(set).length) return null;
    const s = norm(text), u = norm(used), pins = cleanPins(state.skillPins), xp = cleanXp(state.skillXp), levels = {}, floor = cleanFloors(state.skillFloor);
    // A skill with no hand-set level yet (set before 5.1.26, or added by a fact) takes where it stands now.
    for (const [id, lv] of Object.entries(set)) if (floor[id] === undefined) floor[id] = lv;
    state.skillFloor = floor;
    const before = structuredClone(xp);
    for (const [id, lv] of Object.entries(set)) {
        if (pins[id]) continue;
        const sk = SKILL_BY_ID[id], [uses, idle] = xp[id] ?? [0, 0];
        // A skill that needs something in the scene (2.0.38: listeners for public speaking) isn't practised without it.
        if ((!sk.needs || calledFor(sk.needs, s)) && (callStrength(sk.words, s) >= CALLED || (u && named(sk, u)))) {
            // Practice: a bad skill climbs out of the hole three times slower, and from -1 straight to novice.
            const next = uses + 1, up = lv < 10 && next >= pace.per * (lv < 0 ? Math.ceil(1.5 * -lv) : lv);
            xp[id] = [up ? 0 : next, 0];
            if (up) levels[id] = [lv, lv === -1 ? 1 : lv + 1];
        } else {
            const down = lv > 1 && lv - 1 >= floor[id] && idle + 1 >= pace.rust;
            xp[id] = [down ? 0 : uses, down ? 0 : idle + 1];
            if (down) levels[id] = [lv, lv - 1];
        }
    }
    state.skillXp = xp;
    state.skills = { ...set, ...Object.fromEntries(Object.entries(levels).map(([id, [, after]]) => [id, after])) };
    return { xp: before, levels };
}
// Puts back what growSkills did, leaving alone any level you've since changed by hand.
export function ungrowSkills(state, rec) {
    if (!rec) return;
    state.skillXp = structuredClone(rec.xp);
    const set = cleanSkills(state.skills);
    for (const [id, [before, after]] of Object.entries(rec.levels ?? {})) if (set[id] === after) set[id] = before;
    state.skills = set;
}
// How far a skill is toward its next level, for the panel: [uses so far, uses needed], or null.
export function skillProgress(state, id) {
    const pace = SKILL_PACE[cleanSkillPace(state?.skillPace)], lv = cleanSkills(state?.skills)[id];
    if (!pace.per || !lv || lv >= 10 || cleanPins(state?.skillPins)[id]) return null;
    return [cleanXp(state.skillXp)[id]?.[0] ?? 0, pace.per * (lv < 0 ? Math.ceil(1.5 * -lv) : lv)];
}
// people: [{ name, all: skillsOf(...), lit: litSkills(...) }]. Only what's lit is sent:
// each skill's description, one combo line, and the rule.
// 5.1.51: combo and colour lines only for a skill the moment calls on or the story used, not one lit by context alone
// (a psychiatrist's skills stay lit from his Mind settings, and "intolerant of error" then coloured a gift scene).
const inPlay = p => (p.lit ?? []).filter(x => x.why !== 'context');
function comboOf(p, other, seed) {
    const ids = new Set(inPlay(p).map(x => x.id)), hits = SKILL_COMBOS.filter(([a, b]) => ids.has(a) && ids.has(b));
    if (!hits.length) return '';
    const text = hits[Math.abs(seed) % hits.length][2].replaceAll('{n}', p.name).replaceAll('{u}', other);
    return pronounize(text[0].toUpperCase() + text.slice(1), p.name, other);
}
// 5: every pair of one person's lit skills that has a combo, as combo candidates (engine/v5/combos.js picks).
export function skillPairs5(people = [], other = '') {
    // 5.1.4 (her yes, Dec 8): one half lit by the scene is enough when the person has the other at a real level (2+),
    // so a pair can come up without the scene naming both.
    return people.flatMap(p => { const ids = new Set((p.lit ?? []).map(x => x.id)), has = new Set((p.all ?? []).filter(x => x.level >= 2).map(x => x.id)), them = people.find(q => q !== p)?.name ?? other;
        return SKILL_COMBOS.filter(([a, b]) => (ids.has(a) && (ids.has(b) || has.has(b))) || (ids.has(b) && has.has(a))).map(([a, b, t]) => ({ key: `skill:${p.name}:${a}:${b}`, kind: 'Skill combo', who: p.name, uses: [`${p.name}:${a}`, `${p.name}:${b}`],
            text: pronounize(t.replaceAll('{n}', p.name).replaceAll('{u}', them), p.name, them) })); });
}
// 2.0.45: a strong feeling (clear or more) or a defining trait (core, or clear or more) bends how a lit skill comes out.
const GROUP_OF = Object.fromEntries(SKILL_GROUPS.flatMap((g, i) => g.rows.map(r => [r.id, GROUP_KEYS[i]])));
const TRAIT_KIND_OF = Object.fromEntries(Object.entries(TRAIT_KINDS).flatMap(([kind, ids]) => ids.map(id => [id, kind])));
const shortLabel = m => m.label.split('/')[0].replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase();
function colourOf(p, seed) {
    const moods = p.moods ?? {}, core = new Set(p.core ?? []), out = [];
    const feelings = Object.entries(moods).filter(([id, v]) => v >= 61 && BY_ID[id]?.kind === 'mood' && sectionOf(BY_ID[id]) === 'mood').sort((a, b) => b[1] - a[1]);
    const traits = Object.entries(moods).filter(([id, v]) => TRAIT_KIND_OF[id] && (v >= 61 || core.has(id))).sort((a, b) => Number(core.has(b[0])) - Number(core.has(a[0])) || b[1] - a[1]);
    for (const x of inPlay(p).filter(k => k.level > 0)) {
        const g = GROUP_OF[x.id]; if (!g) continue;
        const f = feelings.find(([id]) => FEEL_COLOURS[g]?.[BY_ID[id].category]);
        if (f) out.push(`${x.prompt} while ${shortLabel(BY_ID[f[0]])}: ${FEEL_COLOURS[g][BY_ID[f[0]].category]}`);
        // 2.3.1: among the traits that colour this skill, the strongest three take turns.
        const ts = traits.filter(([id]) => TRAIT_COLOURS[g]?.[TRAIT_KIND_OF[id]]), t = ts[(seed >>> 0) % Math.min(3, ts.length || 1)];
        if (t) out.push(`${x.prompt}, being ${shortLabel(BY_ID[t[0]])}: ${TRAIT_COLOURS[g][TRAIT_KIND_OF[t[0]]]}`);
    }
    // A feeling outranks a trait (it's what's new this reply); among several, the reply number picks.
    const feel = out.filter(l => / while /.test(l.split(':')[0])), pool = feel.length ? feel : out;
    return pool.length ? pool[Math.floor(Math.abs(seed) / 2) % pool.length] : '';
}
// 2.0 brief: each person's skills go inside that person's paragraph (by name), as what they're good or bad at, with
// no numbers; the scale and the rules sit once in the cached guide (SKILL_RULE). Only skills the scene calls on go.
export const SKILL_RULE = 'Skills run from hopeless through novice and competent to master and decide how attempts go, the player\u2019s character\u2019s included: nobody does better than their skill because the scene needs it, and someone good at something reaches for it unasked. Below novice they\u2019re genuinely bad at it, and how it goes wrong is yours to invent each time, fitting who they are. A miss comes from what someone lacks and their body as it is, never from strength or skill they don\u2019t have, and it\u2019s sized to what they were doing. For the player\u2019s character, a roll only covers what the player\u2019s message leaves open: what it already shows happening stands as written. Skills belong only to the people listed. Each dice result belongs to the person it names and plays out as theirs: one person\u2019s slip stays their own, never turned into the other person\u2019s mistake. Anyone else is as able as their size, strength, age, work and history make them: a strong or seasoned opponent resists, counters and can win, and a fight costs even the winner.';
export function skillLines(people = [], u = 'the player\u2019s character', seed = 0, n = '', combos = true) {
    const by = {};
    people.filter(p => p.lit?.length).forEach((p, i) => {
        const good = p.lit.filter(x => x.level > 0), bad = p.lit.filter(x => x.level < 0), out = [];
        // 3.6.8: a skill whose name already carries its description in brackets isn't described twice.
        const said = x => /\(/.test(x.prompt) ? `${pt(x.prompt)}, ${skillWord(x.level)}` : `${pt(x.prompt)}, ${skillWord(x.level)} (${pt(x.cue)})`;
        // 5.1.55: a skill lit only by what's around them (the dynamic, a role, a mood) is to hand, not called on; said
        // as "called on" it read as something to do this reply.
        const called = good.filter(x => x.why !== 'context'), near = good.filter(x => x.why === 'context');
        if (called.length) out.push(`Skills the scene calls on: ${called.map(said).join('; ')}.`);
        if (near.length) out.push(`Skills to hand, if the moment ever calls for them: ${near.map(said).join('; ')}.`);
        if (bad.length) out.push(`Bad at: ${bad.map(said).join('; ')}.`);
        // One extra line at most: how a feeling or trait colours a skill, or two skills together, taking turns.
        const combo = combos ? comboOf(p, p.name === u ? (n || u) : u, seed + i) : '', colour = colourOf(p, seed + i);
        const extra = combo && colour ? (Math.floor(seed / 2) % 2 ? combo : colour) : combo || colour;
        if (extra) out.push(`${pt(extra[0].toUpperCase() + extra.slice(1))}.`);
        by[p.name] = out;
    });
    return by;
}

// Someone good at reading minds (Psychology or Psychiatry at 6+, while lit) sees what drives the other person
// underneath: their Mind settings. Only when the scene touches one of those settings' words, or now and then
// (about one reply in three) when it doesn't, so it stays a moment of insight rather than a running commentary.
// What they do with it is left to who they are: a caring person may soothe it, a cruel or controlling one feed it.
// people: [{ name, lit, mind: [{ label, side, words, v }] }] (mind = their settings at 21+).
const READERS = ['psychology', 'psychiatry'];
// Labels lower-cased mid-sentence, except names and initials (Stockholm, Oedipus, PTSD).
const NAMED = /^(Stockholm|Lima|Oedipus|Electra|Peter|Napoleon|Messiah|Medea|Madonna|Nightingale|Cinderella|Cassandra|Capgras|Cotard|Tourette|God\b|[A-Z]{2,})/;
const midLabel = l => NAMED.test(l) ? l : l.charAt(0).toLowerCase() + l.slice(1);
// 2.3.1: what a Mind setting looks like from outside, so a reader picks it up from behaviour in the scene and not only
// from the setting's own few words. Keyed by part of the id, so related settings share them.
const MIND_SIGNS = [
    [/oral/, 'chews chewing nibbl* suck* bites_her_lip bites_his_lip chewing_her_lip nail* gum straw lollipop smok* cigarette'],
    [/autis|asperg/, 'stim* rocking fidget* humming literal* eye_contact overwhelm* texture* routine* flapp* script* too_loud too_bright'],
    [/adhd|attention/, 'fidget* restless* interrupt* forgot* tangent* distract* bounc* tapp* jitter*'],
    [/anx|panic|phobi|worr|nerv/, 'fidget* trembl* shaking pacing paces sweat* nail* worr* panic* jitter* flinch* nervous* restless* swallows_hard'],
    [/ocd|obsess|anal_ret/, 'straighten* tidy* tidi* counting checks_again wash* align* again_and_again exactly'],
    [/sensory/, 'texture* too_loud too_bright fabric* scratchy noise* overwhelm*'],
    [/attach|abandon|limerence|borderline/, 'cling* reassur* don\u2019t_leave dont_leave texted waited_up jealous* need_you'],
    [/dissoc|deperson|ptsd|trauma|shell|hypervig/, 'flinch* startl* zone* blank_stare far_away jumps freeze* froze*'],
    [/narciss|histrion|grandios/, 'mirror* attention* compliment* praise* admir* sulk* show_off look_at_me'],
];
// 5.1.49: a phrase is written with _ for its spaces (look_at_me); before this every phrase was split into its words, so
// "look at me" woke on "at" and "far away" on "away" in almost any scene.
const signWords = id => MIND_SIGNS.filter(([re]) => re.test(id)).flatMap(([, w]) => w.split(' ')).map(w => w.replace(/_/g, '\\s+'));
const signHas = (id, scene) => Boolean(scene) && signWords(id).some(w => new RegExp(`(^|[^a-z])${w.endsWith('*') ? `${w.slice(0, -1)}[a-z]*` : w}($|[^a-z])`, 'i').test(scene));
// Strong worried or frightened feelings count as readable too (anxiety shows), when the scene shows the signs.
const feltAsMind = o => Object.entries(o.moods ?? {}).filter(([id, v]) => v >= 41 && BY_ID[id]?.category === 'scared' && sectionOf(BY_ID[id]) === 'mood')
    .map(([id, v]) => ({ id: `anx_${id}`, label: BY_ID[id].label.split('/')[0].trim().toLowerCase(), words: BY_ID[id].words ?? [], v }));
export function insightLines(people = [], scene = '', seed = 0) {
    const by = {};
    people.forEach((p, i) => {
        // 2.3.1: a picked reader skill counts whenever the other person shows something, lit or not, and from level 3
        // (a hunch) rather than 6.
        const best = list => (list ?? []).filter(x => READERS.includes(x.id) && x.level >= 3).sort((a, b) => b.level - a.level)[0];
        const litReader = best(p.lit), anyReader = best(p.all);
        if (!anyReader) return;
        people.filter(o => o !== p && (o.mind?.length || feltAsMind(o).length)).forEach((o, j) => {
            const pool0 = [...(o.mind ?? []), ...feltAsMind(o)];
            const touched = pool0.filter(m => sceneHas(m, scene) || signHas(m.id, scene)), now = (seed + i * 3 + j) % 3 === 0;
            const reader = touched.length ? anyReader : litReader; if (!reader) return;
            // 2.3.1: weighted, so lighter settings and ones that touch what the reader is into come up too.
            const pool = touched.length ? touched : now ? (o.mind ?? []) : [], first = pool.length ? weightedMind(pool, p, seed + i) : null;
            const seen = first ? [first, ...(reader.level >= 9 ? pool.filter(m => m !== first).sort((a, b) => b.v - a.v).slice(0, 1) : [])] : [];
            if (!seen.length) return;
            const what = seen.map(m => `${midLabel(m.label)}${m.side ? ` (${m.side === 'light' ? 'healthy side' : 'unhealthy side'})` : ''}`).join(' and ');
            (by[p.name] ??= []).push(`${pt(p.name)} ${reader.level >= 6 ? 'reads' : 'has a hunch about'} what's behind what ${pt(o.name)} is doing right now: ${pt(what)}${reader.level >= 9 ? ', and roughly where it comes from' : ''}. It needn't be said aloud, and what ${pt(p.name)} does with it follows ${pt(p.name)}'s own nature; understanding a wound isn't the same as wanting it healed.`);
        });
    });
    return by;
}

// 5.1.44: the reading of a Mind as a meeting for the rebuilt combos (engine/v5/meet.js): only when that part of the
// other person's Mind shows in the scene (no random one-in-three any more), said as what the reader sees, never what
// they do with it. touchedMind(o, scene) is exported for the skill meetings too.
export const touchedMind = (o, scene) => [...(o.mind ?? []), ...feltAsMind(o)].filter(m => sceneHas(m, scene) || signHas(m.id, scene));
export function insightMeetings(people = [], scene = '', seed = 0) {
    const out = [];
    people.forEach((p, i) => {
        const reader = (p.all ?? []).filter(x => READERS.includes(x.id) && x.level >= 3).sort((a, b) => b.level - a.level)[0];
        if (!reader) return;
        people.filter(o => o !== p).forEach(o => {
            const shown = touchedMind(o, scene); if (!shown.length) return;
            const m = weightedMind(shown, p, seed + i), what = `${midLabel(m.label)}${m.side ? ` (${m.side === 'light' ? 'healthy side' : 'unhealthy side'})` : ''}`;
            out.push({ key: `read|${p.name}|${o.name}|${m.id ?? m.label}`, kind: 'insight',
                text: `${pt(p.name)}'s ${reader.id} (${skillWord(reader.level)}) and what shows in ${pt(o.name)} right now: ${p.name} ${reader.level >= 6 ? 'reads' : 'has a hunch about'} the ${pt(what)} behind it${reader.level >= 9 ? ', and roughly where it comes from' : ''}`,
                themes: ['mind'], halves: [{ id: `skill:${p.name}:${reader.id}`, label: reader.id }, { id: `mind:${o.name}:${m.id ?? m.label}`, label: String(m.label) }], why: `${o.name}'s ${midLabel(m.label)} shows in the scene` });
        });
    });
    return out;
}

// 5.1.58 (her pick: Claude's reading leads): everyone's skills in the cached guide, so the spare dice work for anything
// someone reaches for, not only what a word list picked out. Skills for working on someone (COERCIVE) stay out: they come
// only when the moment or true defiance calls them (5.1.55). people: [{ name, st }].
export function skillListLine(people = []) {
    const each = people.map(p => { const list = skillsOf(p.st).filter(x => x.level !== 0 && !COERCIVE.has(x.id)).sort((a, b) => b.level - a.level)
        .map(x => `${String(x.prompt ?? x.id).replace(/\s*\(.*$/, '').replace(/_/g, ' ')} ${skillWord(x.level)} (${x.level > 0 ? '+' : '-'}${Math.abs(x.level)})`);
        return list.length ? `${p.name}: ${list.join(', ')}` : ''; }).filter(Boolean);
    return each.length ? `What each person is good and bad at (die plus the level, for anything they try): ${each.join('. ')}.` : '';
}
