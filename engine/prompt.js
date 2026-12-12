// The hidden note sent to the model with each reply: every active setting in words, at its strength.
import { SENSUAL_SCENE } from './v5/bed.js';
import { cleanVoice, pickVoice, voiceText } from './voice.js';
import { houseStyleLines, draftCheck, folksyFix } from './house-style.js';
import { profileLines5, HOBBY_RULE5 } from './v5/profile.js';
import { faceLines5 } from './v5/faces.js';
import { SPEECH5, LADDER5, SKILL_USE5, COMBO_RULE5, proseExamples, voiceSet, voiceNote5 } from './v5/craft.js';
import { BY_ID, CATEGORIES, MERGED_PROMPT_CUES, ON_PAGE, PROMPT_NAME, SCALED_MOOD_CUES, STYLE_CATEGORIES, analysed, isAuthor, lowerLabel, sectionOf } from '../data/catalogue.js';
import { activeMoods, cleanTargets, knowledgeEntry } from './state.js';
import { TIERS, tierOf } from './strength.js';
import { callName, escapeHtml, pt, sceneHas, shortName } from './util.js';
import { ERA_LOCALE, LOCALE_RULES, LOCALE_SPEAKERS, toAmerican } from './locale.js';
import { patternLines } from './patterns.js';
import { WILDCARDS } from '../data/catalogue/story.js';
import { DIAL_WILD, dialParagraph, stepOf, talkLine, timeLine } from './dials.js';
import { paceLine } from './pacing.js';
import { SKILL_RULE } from './skills.js';
import { activePersonalities, activePersonality, personalityCue } from './personality.js';
import { pronounize } from './pronouns.js';
import { TWO_ROLE_SHARED, activeSharedTags, compareText, relationshipKey, relationshipSets, relationshipText } from './relationships.js';
import { TURN_BY_ID, cleanAge, compareProfiles, familyText, favText, isAdult, petNames, profileText, sayings } from './turns.js';
import { DANGER_SCENE, cyclePick, invLine, invSent } from './inventory.js';
import { EXPLICIT_WORDS, PUBLIC_FACTS, publicScene } from './scene-words.js';

function directedCue(id, value, state, people) {
    if (!['comparing_people', 'hates_user', 'hates_char', 'hates_other'].includes(id)) return null;
    const { focus = 'the main character', player = 'the player\u2019s character', subject = focus } = people;
    const targets = cleanTargets(state?.targets);
    const name = text => escapeHtml(text.replaceAll('{{char}}', focus).replaceAll('{{user}}', player));
    if (id === 'comparing_people') {
        const first = targets.compareA ? name(targets.compareA) : 'another person in the scene';
        const second = targets.compareB ? name(targets.compareB) : name(player);
        return `compares ${first} with ${second}; their differences shape attention, judgments and treatment, using what ${name(subject)} could know`;
    }
    let target = id === 'hates_user' ? player : id === 'hates_char' ? focus : targets.hate;
    if (id === 'hates_other') {
        const resolved = target.replaceAll('{{char}}', focus).replaceAll('{{user}}', player).toLowerCase();
        if ([player, focus, subject].some(n => n.toLowerCase() === resolved)) target = '';
    }
    const towards = target ? name(target) : `one supporting character actually in the scene, never ${name(player)} or ${name(focus)}`;
    const verb = value === 100 ? 'consumed by hatred for' : value >= 81 ? 'loathes' : value >= 41 ? 'hates' : value >= 11 ? 'dislikes' : 'feels slight hostility toward';
    return `${verb} ${towards}; this shapes how they read and treat that person`;
}
// 'all' sends the default "how it shows" plus your own; 'mine' only your own; 'off' neither.
let SHOWS = 'all';
// Traits in focus (\u2699 Settings \u203a What is sent \u203a Traits): a few traits go in full each reply (the ones the scene
// names first, then the rest in turn, stronger ones more often) and the others go as one line of names, so traits
// stay part of who someone is without crowding out this reply's feelings and dynamic. Off sends every trait in full.
let TRAITS = { focus: true, scene: '', seed: 0 };
// The carried-things gate for this note (2.0.30): the scene, whether it is dangerous, and the reminder reply.
// 3.13.1 (her ask): everyday things on them get the quiet reminder about once every fifteen replies (was three).
let INV = { scene: '', danger: false, refresh: false };
// How turn-ons are sent (Settings \u203a What is sent \u203a Turn-ons), the same for everyone (character, player, cast):
// mode 'fit': in an intimate scene, when the scene's words touch one, when the other person shows one, when it lit last
// reply, and every `every` replies a random two as a reminder; 'heat': only in an intimate scene; 'all': every reply.
// strong: only turn-ons and turn-offs at 60 and up (the third and fourth moon) are ever sent.
let TURNS = { mode: 'fit', strong: false, every: 6, nudge: 2, seed: 0, turn: 1, intimate: false, scene: '' };
export const TURN_HEAT_MIN = 60;
const TRAIT_FOCUS = 3;
const isTrait = m => sectionOf(m) === 'trait' && !isAuthor(m);
// How deep a trait runs, in words that don't say how much of the reply it fills (feelings and the dynamic decide that).
const depthWord = v => v >= 81 ? 'deeply' : v >= 61 ? 'very' : v >= 41 ? 'clearly' : v >= 21 ? 'somewhat' : 'a touch';
const reEsc = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The scene touches a trait when it uses one of the trait's words or the first word of its name ("jealous").
const traitTouched = (m, scene) => { if (!scene) return false; if (sceneHas(m, scene)) return true;
    const head = lowerLabel(m.label).split(/[\s(/,:]+/)[0]; return head.length >= 5 && new RegExp(`(^|[^a-z])${reEsc(head.slice(0, Math.max(5, head.length - 2)))}[a-z]*`, 'i').test(scene); };
function traitFocus(state, traits) {
    if (!TRAITS.focus || traits.length <= TRAIT_FOCUS) return { focus: new Set(traits), back: [] };
    const touched = traits.filter(m => traitTouched(m, TRAITS.scene)).sort((a, b) => state.moods[b.id] - state.moods[a.id]);
    // The rest take turns: each reply shuffles them by the reply number, with a head start for deeper ones.
    const turn = m => state.moods[m.id] + ((TRAITS.seed * 97 + [...m.id].reduce((h, c) => h * 31 + c.charCodeAt(0), 7)) % 61);
    const rest = traits.filter(m => !touched.includes(m)).sort((a, b) => turn(b) - turn(a));
    const focus = new Set([...touched, ...rest].slice(0, TRAIT_FOCUS));
    return { focus, back: traits.filter(m => !focus.has(m)).sort((a, b) => state.moods[b.id] - state.moods[a.id]) };
}
const moodName = (m, other, value = 0, state = null, people = {}) => {
    const directed = directedCue(m.id, value, state, people);
    if (directed) return directed;
    const scaled = SCALED_MOOD_CUES[m.id]?.find(([min]) => value >= min)?.[1];
    // Feelings always say how they show, so a different blend writes a different reply.
    const own = analysed(m) && SHOWS !== 'off' ? state?.shows?.[m.id] : '';
    if (((ON_PAGE[m.id] && SHOWS === 'all') || own) && analysed(m)) {
        if (scaled && scaled.length > 70 && !own) return scaled;
        // A renamed label (masking, lying and so on) keeps its clarifying name; "label: description" keeps the label.
        const renamed = PROMPT_NAME[m.id] ? PROMPT_NAME[m.id].split(':')[0] : null;
        const name = scaled ?? (MERGED_PROMPT_CUES[m.id] && MERGED_PROMPT_CUES[m.id].length < 30 ? MERGED_PROMPT_CUES[m.id] : null) ?? renamed ?? lowerLabel(m.label);
        return own ? `${name.split(':')[0]}: ${pt(own)}` : `${name}: ${ON_PAGE[m.id]}`;
    }
    if (scaled) return scaled;
    if (MERGED_PROMPT_CUES[m.id]) return MERGED_PROMPT_CUES[m.id];
    // Mind settings always say how they work, with the way they lean when it's set.
    // Two-sided ones (complexes and a few more) say what it is, then play only the side the player chose.
    if (sectionOf(m) === 'psyche') { const name = m.label.replace(/ \(Jung\)$/, '');
        if (!(m.light && m.dark)) return `${name}: ${m.cue}`;
        const side = state?.psyLean?.[m.id] === 'light' ? 'light' : 'dark';
        return `${name}, ${side === 'light' ? 'healthy' : 'unhealthy'} side: ${m.cue} Here it shows like this: ${m[side]}`; }
    // An author at clear or above gets the full brief of how they write, so the voice is unmistakable; fainter ones the short cue.
    // One set for narration or dialogue only sends just that part of the brief, marked, so nothing else leaks over.
    if (isAuthor(m)) { const role = state?.authorRole?.[m.id];
        return `${m.label}${role ? `, ${role} only` : ''}: ${m.style ? briefFor(m.style, role) : m.cue}`; }
    if (m.category === 'era') return `${m.label}${state?.targets?.year ? `, exactly ${pt(state.targets.year)}` : ''}: ${m.cue}`;
    // Lower-case the label for mid-sentence reading, but keep acronyms like AI.
    if (['writing', 'craft'].includes(m.category) && m.id.startsWith('prose_')) return `${m.label.replace(/\b([A-Z])(?=[a-z])/g, c => c.toLowerCase())}: ${m.cue}`;
    if (m.category === 'fighting') return m.cue;
    if (m.kind === 'story' && !PROMPT_NAME[m.id] && m.cue.toLowerCase() !== m.label.toLowerCase()) return `${m.label.toLowerCase()}: ${m.cue}`;
    if (!PROMPT_NAME[m.id] && m.category !== 'attraction' && value >= 61 && m.cue && m.cue.toLowerCase() !== m.label.toLowerCase())
        return (m.cue.toLowerCase().startsWith(m.label.toLowerCase()) ? m.cue : `${m.label.toLowerCase()}: ${m.cue}`).replaceAll('{other}', other);
    return (PROMPT_NAME[m.id] ?? (m.category === 'attraction' ? m.cue : m.label.toLowerCase())).replaceAll('{other}', other);
};
// 5.1.15: a narration-only author's style stays outside the quotes (her: Nabokov narrating Easterman, whose talk is plain).
const narratorOnly = (styles, story) => { const names = styles.filter(m => isAuthor(m) && story?.authorRole?.[m.id] === 'narration').map(m => m.label.replace(/ \(.*\)$/, ''));
    return names.length ? ` ${names.join(' and ')} ${names.length > 1 ? 'write' : 'writes'} only the narration: what people say aloud never takes on its style.` : ''; };
// An author's style is "Narration: \u2026 Dialogue: \u2026" (2.0, from research of each author's books): a role keeps only its part.
function briefFor(style, role) {
    const narr = style.match(/Narration: (.*?)(?= Dialogue: |$)/)?.[1] ?? style, talk = style.match(/Dialogue: (.*)$/)?.[1] ?? '';
    return role === 'dialogue' ? talk || narr : role === 'narration' ? narr : `${narr}${talk ? ` Speech: ${talk}` : ''}`;
}
export const CATEGORY_NAME = { ...Object.fromEntries(CATEGORIES.map(([id, name]) => [id, name])), sims: 'Habits & quirks' };
// The note calls these what they are, not where they came from.

const ORDER = Object.fromEntries(CATEGORIES.map(([id], i) => [id, i]));
const COMPARISONS = new Set(['taller', 'shorter', 'bigger', 'smaller', 'stronger', 'smarter', 'older', 'younger']);
const DARK_ACTION_IDS = new Set([
    'bloodthirsty', 'toying', 'breaking_them', 'isolating', 'cold_blooded', 'cult_leader', 'black_widow', 'mob_boss', 'cleaner', 'seeing_red', 'predatory_patience', 'humiliated_rage', 'protective_rage',
    'violent', 'tranquil_fury', 'murderous', 'remorseless', 'sadistic_glee', 'dehumanising', 'calculating_cruelty',
    'terrorising', 'coercive', 'whatever_it_takes', 'ruthless', 'cruel', 'abusive', 'predatory', 'psychopathic',
    'sociopathic', 'malignant_narcissism', 'sadistic_personality', 'homicidal_fixation', 'moral_disengagement',
    'serial_killer', 'torturer', 'kidnapper', 'drugger', 'hitman', 'captor', 'vigilante_killer', 'stalker',
    'axe_crazy', 'soft_spoken_sadist', 'pragmatic_villain', 'yandere', 'killed_will_again',
    'yuppie_killer', 'romantic_stalker', 'vampire_lord', 'testing_limits',
    'pragmatic_villain', 'charming_predator', 'isolator', 'patient_breaker', 'brainwasher', 'institutional_abuser', 'enforcer', 'debt_collector', 'turf_minded', 'fixated',
]);
const DARK_STORY_IDS = new Set([
    'gaslit_reality', 'hunted_for_sport', 'ritual_sacrifice', 'slow_poisoning', 'body_disposal', 'trapped_with_killer', 'brutal_executions', 'killer_among_them', 'dangerous_love_interest',
    'dark_romance', 'horror', 'psychological_horror', 'psychosexual_horror', 'body_horror', 'erotic_horror',
    'slasher', 'extreme_horror', 'splatter_horror', 'offensive', 'gore', 'guro', 'dead_dove', 'murder_plot',
    'serial_killer_hunt', 'killer_pov', 'stalking_horror', 'abduction_plot', 'captivity_horror', 'torture_horror',
    'home_invasion', 'rising_body_count', 'no_one_safe', 'psychological_torment', 'escalating_violence',
    'bad_ending', 'villain_wins', 'lethal_combat', 'gory_combat', 'gritty_combat', 'sudden_violence',
    'unethical_experiments', 'reconditioning', 'medical_crisis', 'impossible_choice', 'addiction_spiral', 'killing_spree',
    'drug_world_violence', 'adult_abduction', 'brainwashing', 'institutional_torture', 'obsession_spiral', 'turf_war', 'dealing_life', 'deaths_that_dont_stick', 'relapse', 'slow_death', 'loss_of_a_main', 'follow_through', 'no_fade_out', 'no_rescues', 'death_on_the_table', 'full_strength',
]);
// Story settings that get their own paragraph instead of a line in the list.
// The story dial, Calm to Chaos: Steady says nothing, so the default costs no tokens.
// One wildcard for this reply, or '': the seed (reply number) decides both whether and which.
export const wildcardNow = (storyState, seed = 0) => storyState?.enabled ? wildcardOf(DIAL_WILD[stepOf(storyState, 'turns')], seed) : '';
function wildcardOf(strength = 0, seed = 0) {
    const h = Math.imul((Number(seed) || 0) + 11, 0x9E3779B9) >>> 0;
    return h % 100 < strength ? WILDCARDS[(h >>> 8) % WILDCARDS.length] : '';
}
// Prompt-safe text. Only angle brackets could break the note's tags, so apostrophes stay readable ("he's", not "he&#39;s").
// Inside name="\u2026" a straight quote would end the name early, so it's swapped for a curly one.
const pa = v => pt(v).replace(/"/g, '\u201d');
const tierWord = v => tierOf(v).name.toLowerCase();
// The strength key in the note, shorter than the panel's wording but saying the same thing.
const TIER_NOTE = { maximum: 'full force in nearly every line', overwhelming: 'dominates voice and action', intense: 'in most of what they say and do',
    strong: 'once or twice, and decides a choice', clear: 'once in the reply, shaping one thing they say or do', mild: 'a small touch, at most once in a reply', subtle: 'one small tell at most, only with a reason', faint: 'mostly unseen' };
// Strongest sections first, then strongest entries inside each; stable catalogue order breaks ties.
// 2.0: one line per strength inside each group ("clear: caught out; possessive"), so the list reads as a blend, and
// facts of every kind share one group. Only strong feelings, the top two and ones the player described carry their
// "how it shows" words; the rest go by name, which is plenty for a tint.
const groupOf = m => isAuthor(m) ? 'authors' : m.kind === 'state' && sectionOf(m) === 'state' ? 'facts' : m.category;
const GROUP_NAME = { authors: 'Authors', facts: 'Facts' };
// 2.0 brief: "name (how it shows)" reads as prose; the old "name: how it shows" read as a form. Two brackets in a
// row ("(stands close) (toward Ellie only)") become one.
const bracket = t => { const at = t.indexOf(': '); return at <= 0 ? t : /\b(is|are|was|as|of|for)$/.test(t.slice(0, at)) ? `${t.slice(0, at)} ${t.slice(at + 2)}` : `${t.slice(0, at)} (${t.slice(at + 2)})`; };
// [[tier, text], ...] as sentences grouped by strength: "Strong: a; b. Clear: c."
const tierSentences = rows => { const out = []; for (const [w, t] of rows) { const last = out[out.length - 1]; if (last?.[0] === w) last[1].push(t); else out.push([w, [t]]); }
    return out.map(([w, items]) => `${w[0].toUpperCase()}${w.slice(1)}: ${items.join('; ')}.`).join(' '); };
const sentence = t => { const x = String(t).trim(); return x ? `${x[0].toUpperCase()}${x.slice(1)}${/[.!?\u201d"]$/.test(x) ? '' : '.'}` : ''; };
const joinNote = (base, extra) => extra.startsWith(' (') && base.endsWith(')') ? `${base.slice(0, -1)}; ${extra.slice(2)}` : base + extra;
function listLines(state, list, other, people = {}, lit = null, afterFeelings = []) {
    const val = m => state.moods[m.id], word = m => isTrait(m) ? depthWord(val(m)) : tierWord(val(m));
    const nameOf = m => (PROMPT_NAME[m.id] ?? lowerLabel(m.label)).split(':')[0].replaceAll('{other}', other);
    const quiet = m => SCALED_MOOD_CUES[m.id]?.find(([min]) => val(m) >= min)?.[1] ?? MERGED_PROMPT_CUES[m.id] ?? nameOf(m);
    const feelings = list.filter(m => analysed(m) && m.kind === 'mood').sort((a, b) => val(b) - val(a) || ORDER[a.category] - ORDER[b.category]);
    // 3.4.0: only the top two feelings (and any with your own "how it shows") carry a bracket; the rest go by name and strength.
    // 3.13.6 (her ask): a feeling under Clear never gets the how-it-shows words, even when it leads, so a faint jealousy
    // isn't written out three times in one reply.
    const told = new Set(feelings.filter((m, i) => SHOWS !== 'off' && ((i < 2 && val(m) >= 41) || state.shows?.[m.id])));
    const item = m => joinNote(`${analysed(m) && m.kind === 'mood' && !told.has(m) ? quiet(m) : bracket(moodName(m, other, val(m), state, people))}`, `${causeOf(state, m.id, m, other)}${lit?.traits?.has(m.id) && !TURNS.v5 ? ' (lit last reply)' : ''}`);
    const byTier = rows => { const out = []; for (const m of rows) { const w = word(m), last = out[out.length - 1];
        if (last?.[0] === w) last[1].push(item(m)); else out.push([w, [item(m)]]); } return out; };
    // One line per group, strongest first, as sentences rather than a bulleted form.
    const cap = w => w[0].toUpperCase() + w.slice(1);
    const line = (head, tiers) => `${head}: ${tiers.map(([w, items]) => `${cap(w)}: ${items.join('; ')}.`).join(' ')}`;
    const traitPick = traitFocus(state, list.filter(m => !feelings.includes(m) && isTrait(m)));
    const rest = list.filter(m => !feelings.includes(m) && !traitPick.back.includes(m)), peak = Object.create(null);
    for (const m of rest) peak[groupOf(m)] = Math.max(peak[groupOf(m)] ?? 0, val(m));
    const groups = Object.keys(peak).sort((a, b) => peak[b] - peak[a] || (ORDER[a] ?? 99) - (ORDER[b] ?? 99));
    // When several feelings lead together, say so first, so Opus writes one fused state instead of taking turns.
    const top = feelings[0] ? val(feelings[0]) : 0, fused = feelings.filter(m => val(m) >= 41 && top - val(m) <= 20).slice(0, 4);
    return [...(WOVEN ? wovenFeelings(feelings, fused, val, word, item) : [...(fused.length > 1 ? [`${cap(fused.map(nameOf).join(' and '))} lead together, as one state.`] : []),
        ...(feelings.length ? [line('Feelings', byTier(feelings))] : [])]), ...afterFeelings,
        ...groups.map(g => line(GROUP_NAME[g] ?? CATEGORY_NAME[g], byTier(rest.filter(m => groupOf(m) === g).sort((a, b) => val(b) - val(a))))),
        ...(traitPick.back.length && !SCENE_AWARE ? [`In the background: ${traitPick.back.map(m => pt(lowerLabel(m.label))).join(', ')}.`] : [])];
}
// 3.0: feelings as one woven blend instead of a list: the strongest lead (fused when close), the middle ones edge
// them, and the faint ones sit underneath. Each keeps its strength word from the key. Off in Settings, the old list.
let WOVEN = true, BLEND_ON = true, ACT = { mode: '' }, ACT_OF = null, FACE5 = null;
function wovenFeelings(feelings, fused, val, word, item) {
    if (!feelings.length) return [];
    const lead = fused.length > 1 ? fused : [feelings[0]], rest = feelings.filter(m => !lead.includes(m));
    const edge = rest.filter(m => val(m) >= 21), under = rest.filter(m => val(m) < 21);
    const say = m => `${word(m)} ${item(m)}`, and = xs => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0];
    const head = lead.length > 1 ? `${and(lead.map(say))}, as one state` : say(lead[0]);
    return [`Feelings, as one state: ${head}${edge.length ? `; edged with ${and(edge.map(say))}` : ''}${under.length ? `; and under it, ${and(under.map(say))}` : ''}.${val(lead[0]) < 41 ? ' All of it is light: it colours the reply now and then without driving it.' : ''}`];
}
// Core traits: up to three, picked on the Traits tab, always true whatever the mood.
const coreOf = st => (st?.core ?? []).map(id => BY_ID[id]).filter(m => m && (st.moods?.[m.id] ?? 0) > 0);
// Starred beliefs: up to three views or alignments, picked with \u2726, always sent as what this person acts on first.
const beliefsOf = st => (st?.beliefs ?? []).map(id => BY_ID[id]).filter(m => m && (st.moods?.[m.id] ?? 0) > 0);
// Eye colour (2.0.32): only when eyes are in focus (a gaze held, eye contact, a colour named), or the occasional reminder.
const EYE_SCENE = /\b(eye colou?r|eyes? (?:are|were|look|looked|go|went|turn|turned|darken\w*|glint\w*|gleam\w*|shine|shone|flash\w*)|(?:blue|green|brown|hazel|grey|gray|amber|dark|pale|light|black|violet|golden) eyes|(?:into|meets?|met|meeting|holds?|held|holding|locks?|locked|searches|searched|catches|caught) (?:his|her|their|my|your|those) (?:eyes|gaze)|eye contact|irises|iris|pupils?|stares? into|staring into|gazes? into|gazing into|looks? deep into)\b/i;
const eyeLine = (st, scene, all) => { const e = String(st?.eyes ?? '').trim(); return e && (all || EYE_SCENE.test(scene)) ? [`Eye colour: ${pt(e)}.`] : []; };
const famLine = (st, scene) => { const t = familyText(st, scene); return t ? [`Family the scene just mentioned: ${pt(t).replace(/\.?$/, '.')}`] : []; };
const favLine = (st, scene, all) => { const t = favText(st, scene, all); return t ? [ROT.tastes + `Tastes (for choices and small talk, never listed): ${pt(t)}.`] : []; };
// Pet names and sayings, sent every reply as part of who someone is. For the character they are what to use instead of
// made-up endearments and stock lines; for the player's character, what the character should recognise and answer.
const q = list => list.map(x => `"${pt(x)}"`).join(', ');
function voiceLines(st, who, other, player = false) {
    const pets = petNames(st), says = sayings(st), out = [];
    // 5 (prompt health finding 7): code decides which replies may carry a catchphrase (about one in three, one phrase,
    // turning through them), and pet names are what someone is called when a pet name is used, not one per line.
    if (V5NOW && !player) {
        if (pets.length) out.push(`What ${who} calls ${other} when ${who} uses a pet name: ${q(pets)}. Those are for ${other} alone; anyone else gets their name, or what ${who} would really call them.`);
        const k = REPLY_NOW % 3 === 1 && says.length ? says[Math.floor(REPLY_NOW / 3) % says.length] : '';
        if (k) out.push(`One thing ${who} really says, if it fits this moment: ${q([k])}`);
        return out;
    }
    if (pets.length) out.push(player ? `Pet names ${who} uses for ${other}: ${q(pets)}`
        : `${who}'s only endearments for ${other}, picked to suit the moment: ${q(pets)}. They belong to ${other} alone: anyone else ${who} speaks to or about gets their name, or whatever ${who} would really call that person, and none of these.`);
    if (says.length) out.push(player ? `${who}'s own phrases, which ${other} knows: ${q(says)}`
        : `Things ${who} really says (at most one a reply, and not every reply): ${q(says)}`);
    return out;
}
// 2.0.57: the act (Traits \u203a Shows). What they show the world on purpose, against the real traits listed with them.
const MASK_HOLD = [[30, 'The act is thin: small tells leak through often, and it drops when they are tired, cornered or crossed.'],
    [70, 'The act holds, even alone with someone close, and slips only under real stress, anger or drink. A slip is a glimpse, a look or a half-second too long, never a confession, and then the act is back.'],
    [101, 'The act is close to airtight: only real pressure cracks it, briefly, before it goes back up.']];
function maskLines(st, who, observer = '') {
    const ids = (st?.mask?.ids ?? []).map(id => BY_ID[id]).filter(Boolean);
    if (!ids.length) return [];
    const hold = MASK_HOLD.find(([max]) => (st.mask.hold ?? 60) < max)[1];
    const act = st === ACT_OF ? ACT : { mode: '' }, shows = ids.map(m => lowerLabel(m.label).replace(/ \(.*\)$/, ''));
    const fl = act.feel ? lowerLabel(BY_ID[act.feel]?.label ?? '') : '', angry = BY_ID[act.feel]?.category === 'angry';
    const cause = act.feel ? `${fl} has got too strong to hide` : 'the stress has got too much';
    // 3.13.10: off-stage, the off-stage line in the note says it; the act's own lines stay out.
    if (act.mode === 'off') return [];
    // 3.10.0: past her lines the act breaks. Dropped: the real person and the feeling run the moment.
    if (act.mode === 'drop') return [`The act ${who} usually keeps up (${shows.join(', ')}) is gone right now: ${cause}, and ${who} can't hold the surface. The real traits underneath, the hardest sides included, run this moment, and the feeling comes out in full in what ${who} says and does${angry ? `: anger like this comes out as an outburst, sudden and out of proportion, shouting, breaking something or lashing out, the way ${who} would` : act.feel ? `: it breaks through openly, in ${who}'s voice, face and choices` : `: ${who} snaps, in ${who}'s own way`}. It comes back later, over a reply or two, and what got out stays said and seen. ${observer ? `${observer} sees it.` : 'Anyone there sees it.'}`];
    // Balanced (her ask): the act is the surface others see; the real traits stay fully alive in thoughts, narration
    // (first person especially) and private moments, so the person is never flattened into the mask.
    return [`The act: on purpose, ${who} shows the world ${ids.map(m => `${lowerLabel(m.label)}${m.cue && m.cue.toLowerCase() !== lowerLabel(m.label).toLowerCase() ? ` (${pt(m.cue)})` : ''}`).join('; ')}. This surface is plain to see in ${who}'s manner, words and gestures whenever ${who} deals with someone, every reply; the rules about traits showing once or sideways are for the real traits underneath. The traits listed here are who ${who} really is, and they drive what ${who} wants and does; the act covers what others see and hear. ${observer ? '' : `Inside, ${who} is the real self in full: ${who}'s thoughts, private moments and any narration from ${who}'s point of view run on the real traits and Mind settings, as what ${who} notices, assumes and quietly decides, never as ${who} spelling out what ${who} is. Out loud the act holds: what ${who} says sounds like the act, and the real self only steers the aim behind it. When the real self wants something the act would never say, the act gets it in its own way: a humble act takes credit by waving it off so the other person supplies it, a warm act controls through care and favours, a polite act punishes with distance. ${who} never says the real want out loud. The gap between the two belongs on the page. `}${act.mode === 'crack' ? `Right now the act is cracking, because ${cause}: it thins this reply. ${who} still tries to keep it up, but tone and tells get through, the harder traits underneath leak into what ${who} says and does, and the feeling shows strongly; someone who knows ${who} would notice.` : act.mode === 'back' ? `The act broke a moment ago and is coming back: it is patchy for now, ${who} is rebuilding the surface, and what got out still sits between them.` : hold} ${observer ? `${observer} takes the act at face value unless ${observer} has seen through it.` : 'People take the act at face value unless they have seen through it.'}`];
}
// 3.9.0 the blend (her ask: traits, the act and Mind should all dent each other, without averaging into nothing).
// From the research: one ranked picture per person. The Mind setting is what they're after (the motive), the real
// traits are how they go after it (the form), the act is how it looks from outside (the arena it plays out in), and
// feelings are today's weather. Conflicts resolve by rank, never by averaging. Labels stay out (the model echoes
// them); each personality kind brings what it's after, one if-then, and which way pressure pushes it.
// {n} is the person's name. press: cold (smoother and colder), quiet (pulls in), hot (gets louder; no line).
const BLEND = {
    narcissistic: ['admiration and the upper hand', 'when credit, attention or image is at stake, {n} turns more gracious on the surface and settles it later with a small correction nobody could call petty', 'cold'],
    high_functioning_narcissist: ['admiration, standing and the upper hand, all of it looking effortless', 'when admiration is on offer, {n} lets it come and seems modest about it; when someone threatens {n}\u2019s standing or image, {n} gets more gracious and more distant, and evens it later in a way nobody could call petty', 'cold'],
    covert_narcissist: ['to be recognised as special without having to ask', 'when slighted, {n} goes quieter and cooler, and the hurt comes back later as a dig or a kindness held back', 'quiet'],
    grandiose_narcissist: ['to be the biggest presence in the room', 'when challenged, {n} talks over it, tops it or laughs it off', 'hot'],
    malignant_narcissism: ['dominance and scores settled', 'when crossed, {n} stays pleasant and plans a calm, measured payback', 'cold'],
    communal_narcissist: ['to be seen as the most giving, decent person around', 'when a kindness goes unthanked, {n} helps more visibly and keeps quiet count of what\u2019s owed', 'cold'],
    vulnerable_narcissist: ['reassurance that {n} matters', 'when overlooked, {n} withdraws and quietly files it as proof of being wronged', 'quiet'],
    histrionic: ['to be noticed and felt', 'when attention drifts, {n} raises the temperature', 'hot'],
    psychopathic: ['whatever is useful right now', 'when caught out, {n} shrugs, reframes and moves on', 'cold'],
    sociopathic: ['what {n}\u2019s own people are owed', 'when crossed, {n} hits back fast and feels in the right', 'hot'],
    sadistic_personality: ['control and someone else\u2019s discomfort', 'when someone shows a soft spot, {n} presses on it', 'cold'],
    borderline: ['to be held close and never left', 'when closeness wobbles, {n} swings between holding on and pushing away', 'hot'],
    paranoid_personality: ['never to be used or fooled', 'when kindness comes without a reason, {n} looks for the angle', 'cold'],
    schizoid: ['to be left to {n}\u2019s own company', 'when pulled close, {n} goes flat and polite and finds a way out', 'quiet'],
    avoidant_personality: ['to belong without risking rejection', 'when judged, {n} pulls back before anyone else can', 'quiet'],
    dependent_personality: ['someone else to decide, and to stay', 'when left to choose, {n} hands the choice back', 'quiet'],
    obsessive_personality: ['everything right and in order', 'when things slip out of order, {n} tightens the rules', 'cold'],
    passive_aggressive_personality: ['{n}\u2019s own way without an open fight', 'when told what to do, {n} agrees and then doesn\u2019t, or does it badly', 'cold'],
    // 5.1.8: the other Mind rows that work as a motive, so the lead line isn't empty when no personality disorder is set.
    god_complexed: ['the final say, taken as a given', 'when someone questions a decision, {n} explains it once, kindly, and carries on as planned', 'cold'],
    victim_complex: ['proof that it was done to {n}', 'when something goes wrong, {n} looks first for who caused it', 'quiet'],
    nice_guy_complex: ['love and loyalty earned by being good', 'when a kindness gets nothing back, {n} keeps score and stays pleasant', 'quiet'],
    martyr_complex: ['for the cost {n} carries to be seen', 'when offered help, {n} turns it down and makes sure the effort shows', 'quiet'],
    saviour_complex: ['to be needed', 'when someone is in trouble, {n} steps in before being asked', ''],
    hero_complex: ['to be the one who saves the day', 'when there is a crisis, {n} takes charge of it', 'hot'],
    inferiority_complex: ['to measure up', 'when compared with someone, {n} hears a slight and works harder or bristles', 'quiet'],
    superiority_complex: ['to stay above the people around {n}', 'when someone else knows better, {n} corrects a small detail and keeps the last word', 'cold'],
    persecution_complex: ['never to be caught out by the people working against {n}', 'when a look, delay or silence is unclear, {n} reads it as deliberate', 'cold'],
    madonna_whore_complex: ['someone to respect and someone to want, kept apart', 'when respect for someone grows, {n}\u2019s desire for them cools', ''],
    don_juan_complex: ['the next conquest', 'once someone is won, {n}\u2019s interest drops and looks elsewhere', ''],
    icarus_complex: ['more, higher, whatever the risk', 'when warned, {n} raises the stakes', 'hot'],
    impostor_feelings: ['not to be found out', 'when praised, {n} gives the credit away and prepares harder', 'quiet'],
    stockholm_syndrome: ['to keep the one who holds {n} calm and close', 'when that person\u2019s mood shifts, {n} notices first and smooths it over', 'quiet'],
    lima_syndrome: ['to keep the person {n} holds, and to have them not suffer', 'when they are hurting, {n} eases the conditions a little', ''],
    ophelia_complex: ['one man\u2019s approval', 'when he turns away, {n} reshapes {n}self to win him back', 'quiet'],
    medea_complex: ['the one who left to pay for it', 'when betrayed, {n} looks for what will hurt them most', 'cold'],
    anxious_attachment: ['to be sure {n} won\u2019t be left', 'when someone close goes cool or quiet, {n} reaches for them and needs it answered', 'hot'],
    avoidant_attachment: ['closeness that never costs {n} freedom', 'when someone gets too close, {n} finds a reason to step back', 'quiet'],
    fearful_avoidant: ['closeness, and safety from it', 'when someone gets close, {n} pulls them in and then pushes them off', 'hot'],
    abandonment_dread: ['never to be left again', 'when someone leaves the room or goes quiet, {n} reads it as the start of losing them', 'hot'],
    limerence: ['a sign that the feeling is returned', 'when that person is warm or cool, {n} reads it for meaning and replays it', 'quiet'],
    erotomania: ['the love {n} is sure is already there', 'when that person is cool, {n} reads it as a hidden sign of love', ''],
    traumatised: ['to be safe', 'when something echoes what happened, {n} reacts before thinking', 'quiet'],
    ptsd: ['never to be caught off guard again', 'when something echoes what happened, {n} reacts before thinking', 'quiet'],
    complex_ptsd: ['safety from people who might hurt {n}', 'when someone close turns sharp, {n} goes still, pleases or gets out', 'quiet'],
    hypervigilant: ['to see danger first', 'when a room changes, {n} notices before anyone else and keeps track of the exits', 'cold'],
    fawns: ['to keep the dangerous person pleased', 'when someone gets angry, {n} agrees and gives way', 'quiet'],
    learned_helplessness: ['to get through it, since nothing changes it', 'when a way out appears, {n} doesn\u2019t try it', 'quiet'],
    brainwashed: ['to do it right by the rules {n} was given', 'when someone questions those rules, {n} answers with the lines {n} was taught', 'quiet'],
    ocd: ['certainty that nothing bad will follow', 'when something is out of place, {n} has to put it right', 'cold'],
    depressed: ['to get through the day', 'when asked to want something, {n} finds it hard to care', 'quiet'],
    general_anxiety: ['to be ready for what might go wrong', 'when plans are vague, {n} fills the gap with worst cases', 'quiet'],
    social_anxiety: ['not to be judged', 'when watched, {n} hangs back and replays it afterwards', 'quiet'],
    bipolar: ['to keep up with whichever mood is running', 'when the mood is high, {n} moves fast and big; when low, {n} withdraws', 'hot'],
    explosive_rage: ['for the anger to go somewhere', 'when pushed past a point, {n} blows up and regrets it later', 'hot'],
    gambling_compulsion: ['the next win', 'when there is a chance to bet, {n} takes it', 'hot'],
    sex_compulsion: ['relief through sex', 'when strained, {n} looks for sex', 'hot'],
    autistic: ['things to make sense and stay predictable', 'when plans change or a room gets loud, {n} needs a way out or a routine to hold on to', 'quiet'],
    adhd: ['something gripping', 'when something bores {n}, attention slides to whatever is more interesting', ''],
    demand_avoidant: ['to stay in charge of {n}\u2019s own choices', 'when told to do something, {n} resists, even something {n} wanted to do', ''],
    alexithymic: ['to get on with things without naming feelings', 'when asked how {n} feels, {n} answers with facts', 'cold'],
    idealise_devalue: ['someone perfect', 'when someone disappoints {n}, they drop from perfect to worthless', 'hot'],
    identifies_with_aggressor: ['to be on the side of the one with power', 'when someone is harsh, {n} takes their side and copies them', 'cold'],
    the_shadow: ['nothing of {n}\u2019s own dark side to be seen', 'when someone shows what {n} hides in {n}self, {n} condemns it in them', 'cold'],
    persona_bound: ['for the role to be enough', 'when the role slips, {n} gets uneasy and puts it back on', 'cold'],
    false_self: ['to be what is wanted', 'when asked what {n} really wants, {n} doesn\u2019t know', 'quiet'],
    moves_toward: ['to be loved and needed', 'when there is conflict, {n} gives in to keep people close', 'quiet'],
    moves_against: ['to win and stay on top', 'when someone pushes, {n} pushes back harder', 'hot'],
    moves_away: ['to need no one', 'when someone gets close, {n} keeps to {n}self', 'quiet'],
    superego_ridden: ['to do right by {n}\u2019s own strict rules', 'when {n} or someone else falls short, {n} judges hard', 'cold'],
    id_driven: ['what {n} wants, now', 'when something tempts {n}, {n} goes after it', 'hot'],
    repeats_old_hurt: ['to get the old hurt right this time', 'when someone resembles the one who hurt {n}, {n} is drawn to them', ''],
    mirror_hunger: ['to be admired and reflected back', 'when attention moves to someone else, {n} works to get it back', ''],
    character_armour: ['never to be caught soft', 'when touched by something, {n} stiffens', 'cold'],
};
// How much the Mind setting drives, next to the traits, by its strength (her 40-50%: one strand, not the whole person).
const BLEND_SHARE = [[41, 'faintly, as small habits under {t}'], [61, 'as one strand among the rest: it sets the aim, and {t} decide the manner'],
    [81, 'strongly: it leads, and {t} shape how'], [101, 'above all else: {t} are its tools']];
// 5.1.9: the same line, for the Mind page, so she can see what Claude is told about how his mind fits together.
export const mindLineFor = (st, n, v5 = false, on = true) => (on && st ? blendLines(st, n, live(st).filter(m => m.kind !== 'story'), v5)[0] ?? '' : '');
function blendLines(st, n, list, v5 = false) {
    const val = m => st.moods?.[m.id] ?? 0;
    const minds = list.filter(m => sectionOf(m) === 'psyche' && m.category !== 'psy_strengths' && val(m) >= 41).sort((a, b) => (BLEND[b.id] ? 1 : 0) - (BLEND[a.id] ? 1 : 0) || val(b) - val(a));
    const mind = minds[0];
    if (!mind) return [];
    const [want, rule, press] = BLEND[mind.id] ?? [null, '', ''], fill = s => s.replaceAll('{n}', n);
    const traits = list.filter(m => isTrait(m) && m.kind !== 'story').sort((a, b) => val(b) - val(a)).slice(0, 4).map(m => pt(lowerLabel(m.label)));
    const and = xs => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0];
    const broke = st === ACT_OF && ['crack', 'drop', 'off'].includes(ACT.mode);
    const act = broke ? [] : (st.mask?.ids ?? []).map(id => BY_ID[id]).filter(Boolean).map(m => lowerLabel(m.label).replace(/ \(.*\)$/, ''));
    const share = BLEND_SHARE.find(([max]) => val(mind) < max)?.[1] ?? BLEND_SHARE.at(-1)[1];
    if (!traits.length && !act.length) return [];
    const t = traits.length ? and(traits) : `${n}'s other traits`;
    // 5: Mind as a lens, never a rule (her ask): the habit is "often, not every time", and the face is said by Faces.
    if (v5) return [`How ${n} fits together: ${want ? `underneath, ${n} ${/^to /.test(want) ? 'wants' : 'is after'} ${fill(want)}, and that drives` : `what's set under Mind drives`} ${n} ${(traits.length === 1 ? share.replace('{t} decide', '{t} decides').replace('{t} shape', '{t} shapes').replace('{t} are its tools', '{t} is its tool') : share).replace('{t}', t)}.${rule ? ` Often, not every time, ${fill(rule).replace(/\.$/, '')}.` : ''}${press === 'cold' ? ` Under pressure ${n} tends to get smoother and colder, not louder.` : press === 'quiet' ? ` Under pressure ${n} tends to go quiet and pull in.` : ''} What ${n} feels is real, not a move in this: feelings change how it comes out in the moment, and a strong one can pull against it.`];
    return [`How ${n} fits together: ${want ? `underneath, ${n} ${/^to /.test(want) ? 'wants' : 'is after'} ${fill(want)}. That drives` : `what's set under Mind drives`} ${n} ${share.replace('{t}', t)}.${act.length ? ` The act (${and(act)}) is how ${n} goes after ${want ? 'it' : 'what ' + n + ' wants'} in front of people, never a cover to drop.` : ''}${rule && !(broke && ['drop', 'off'].includes(ACT.mode)) ? ` ${sentence(fill(rule))}` : ''}${press === 'cold' && !broke ? ` Under pressure ${n} gets smoother and colder, not louder${act.length ? ', and the act tightens' : ''}.` : press === 'quiet' ? ` Under pressure ${n} goes quiet and pulls in rather than getting loud.` : ''} Feelings change how this comes out in the moment, never what ${n} is after. In any moment one part leads and the rest tint it, so ${n} stays sharp rather than averaged.`];
}
function profileLines(st, core, other, people, scene = '', all = true, beliefs = []) {
    // 5: the fuller profile (engine/v5/profile.js): background and health with the profile; looks, principles and rhythm
    // when the scene touches them, or now and then.
    const sceneLow = ` ${String(scene ?? '').toLowerCase().replace(/[^a-z']+/g, ' ')} `, touchedP = words => String(words ?? '').split(/\s+/).filter(w => w.length >= 4).some(w => sceneLow.includes(` ${w}`));
    const p5 = people?.v5 ? profileLines5(st, pt(shortName(people?.subject ?? 'they')), touchedP, REPLY_NOW) : [];
    const text = profileText(st);
    const said = m => { const t = moodName(m, other, Math.max(61, st.moods[m.id]), st, people), name = lowerLabel(m.label);
        return t.toLowerCase().startsWith(name.toLowerCase()) ? bracket(t) : `${name} (${t})`; };
    // Who they are underneath leads; the profile and the small things (tastes, family, pet names) come after.
    const faces = people?.v5 ? faceLines5(st, pt(shortName(people?.subject ?? 'they')), st === ACT_OF ? FACE5 ?? {} : { present: [other] }) : maskLines(st, pt(shortName(people?.subject ?? 'they')));
    return { core: [...faces, ...(beliefs.length ? [`What they believe most and act on, even against a passing feeling: ${beliefs.map(said).join('; ')}.`] : []),
        ...(core.length ? [`Under any mood: ${core.map(said).join('; ')}.`] : [])],
    rest: [...p5, ...(text && !(people?.v5 && /^(?:\d+, )?an adult$/.test(text.replace(/^(\d+), an adult/, '$1, an adult'))) ? [`Profile: ${pt(people?.v5 ? text.replace(/^(\d+), an adult\b/, '$1').replace(/^an adult(?:, |$)/, '') : text)}.`] : []), ...eyeLine(st, scene, all), ...favLine(st, scene, all), ...famLine(st, scene, all), ...voiceLines(st, pt(shortName(people?.subject ?? 'they')), pt(shortName(other)))] };
}
const KNOWLEDGE_ORDER = ['known', 'suspected', 'scene', 'private'];
function personaLines(state, list, other, knowledge = {}, subject = 'the player\u2019s character', people = {}, v5 = false) {
    const observer = pt(shortName(other));
    // Each heading names whose rows these are, so a scar or a chipped tooth here can't drift onto the observer.
    const who = pt(shortName(subject));
    const headings = { known: `About ${who}, ${observer} knows for sure, feelings included:`, suspected: `About ${who}, ${observer} suspects or has picked up on:`,
        scene: `About ${who}, ${observer} can see or already knows:`, private: `True of ${who}, but ${observer} doesn't know it:` };
    const groups = new Map(KNOWLEDGE_ORDER.map(mode => [mode, []]));
    for (const m of list) {
        const entry = knowledgeEntry(knowledge?.[m.id]);
        // 5: her Mind settings go as the name only: the description lists behaviours, and her behaviour is hers to write.
        // 5.1.30: her feelings too, as the name only: the description is how the feeling shows (flinches, insists she's fine),
        // which is hers to write.
        const named = v5 && (sectionOf(m) === 'psyche' || analysed(m)) ? pt(m.label.split('/')[0].trim()) : bracket(moodName(m, other, state.moods[m.id], state, people));
        groups.get(entry.mode).push([tierWord(state.moods[m.id]), joinNote(named, `${causeOf(state, m.id)}${entry.source ? ` (how: ${pt(entry.source)})` : ''}`)]);
    }
    return [...groups].filter(([, rows]) => rows.length).map(([mode, rows]) => `${headings[mode]} ${tierSentences(rows)}`);
}
const live = s => s?.enabled ? activeMoods(s) : [];
// Mind settings at clear or above, or starred as core, go every reply; fainter ones only when the scene
// (the player's last message and the latest replies) uses one of their words.
// 3.4.0 scene-aware sending (an option): Mind settings below strong wait for a scene that touches them.
let SCENE_AWARE = false, AWAY = [], AIMS = new Map(), V5NOW = false, REPLY_NOW = 0;
const mindOn = (st, scene) => m => sectionOf(m) !== 'psyche' || st.moods[m.id] >= (SCENE_AWARE ? 61 : 41) || st.core?.includes(m.id) || sceneHas(m, scene);
// Who-they-are facts (looks, style, voice, past, job, fighting, standing) usually repeat the card, so with
// factsWhenRelevant on they go only when the scene touches them (their own name or their topic), at overwhelming
// or above, or every few replies as a reminder. Right-now facts and places always go; age and height are in the profile.
// Private facts (size) go only in private or intimate moments.
const STANDING_FACTS = {
    looks: /\b(look(s|ed|ing)?|face|eyes|mirror|stare[sd]?|staring|beautiful|handsome|pretty|ugly|gorgeous|glance[sd]?|gaze|appearance|features)\b/i,
    aesthetic: /\b(cloth(es|ing)|dress(ed|es)?|suit|outfit|wear(s|ing)?|wore|jacket|shirt|coat|shoes|boots|tie|skirt|style|uniform)\b/i,
    voice: /\b(voice|accent|sing(s|ing)?|tone|whisper(s|ed)?|drawl|sound(s|ed)? like|speech)\b/i,
    background: /\b(past|childhood|grew up|family|mother|father|parents|home ?town|war|school|before|history|remember)\b/i,
    job: /\b(work(s|ed|ing)?|job|office|boss|shift|career|patient|client|colleague|staff|duty|project)\b/i,
    fighting: /\b(fight(s|ing)?|punch\w*|hit(s|ting)?|attack\w*|gun|knife|blade|kill\w*|weapon|blood|grab(s|bed)?|struggle\w*)\b/i,
    standing: /\b(money|rich|poor|secret\w*|status|reputation|name|class|power|known|rank)\b/i,
};
const STEAM_RULES = new Set(['prose_steam_in_character', 'prose_bed_talk']);
// 2.0.43: how much and how well each person talks in bed, from their Dirty talk skill (or Seduction and Charm when
// that's unset), so a smooth talker gets to be smooth and a clumsy one stays clumsy, each in their own words.
function bedVoice(st, name) {
    const sk = st?.skills ?? {}, mood = st?.moods ?? {};
    const talk = sk.dirty_talk ? sk.dirty_talk : Math.round(((sk.seduction ?? 0) + (sk.charm ?? 0)) / 2 * 0.7);
    const how = talk >= 7 ? 'a natural at it: fluent, sure and well timed, filthy, tender or commanding as the moment wants, and it works. Familiar lines are fine when they are the kind this person would use, said their way'
        : talk >= 3 ? 'good at it: easy, says what they want and what they like about the other, and now and then misjudges it'
        : talk <= -3 ? 'bad at it: says too little, the wrong thing or something awkward, then laughs it off, pushes on or goes quiet, and that can kill the moment or charm it'
        : '';
    const extra = [(sk.degradation ?? 0) >= 5 ? 'degrades the other in their own words when that is wanted' : '', (mood.perverted ?? 0) >= 41 || (mood.dirty_minded ?? 0) >= 41 ? 'says the dirty thought out loud' : ''].filter(Boolean);
    return how || extra.length ? `${name} in bed is ${how || 'their everyday self'}${extra.length ? `, and ${extra.join(' and ')}` : ''}.` : '';
}
// 5.1.40: plainly sexual words, for when his own reply may open the intimate gate on 5 (a bed or an apartment doesn't).
const SEX_NOW = /\b(?:having sex|have sex|sex with|fuck(?:s|ed|ing)? (?:me|her|him|you|them)|naked|nude|undress\w*|orgasm\w*|climax\w*|thrust\w* (?:into|inside)|inside (?:her|him|me|you)|pussy|clit\w*|cock|erection|hard-on)\b/i;
const PRIVATE_SCENE = /\b(shower\w*|bath(e|es|ed|ing|tub)?|naked|nude|undress\w*|strip(?:s|ped|ping)? (?:off|down|naked|bare)|stripped|bed|bedroom|sex\w*|cock|dick|penis|crotch|groin|trousers|pants|zipper|erection|hard-on|kiss\w*|moan\w*|thighs?)\b/i;
const SIZE_SCENE = /\b(size|sized|inch(es)?|girth|measur\w*|endowed|hung|cup size|flat-chested|compar\w* (him|her|them|it|his|hers)|(small|smaller|little|tiny|big|bigger|huge|large|larger) (cock|dick|penis|prick|breasts|tits|chest))\b/i;
// Hand size (2.0.24) goes only when hands are in play: holding, gripping, touching, fingers, a hand on someone.
const HAND_SCENE = /\b(hands?|fingers?|fingertips?|palms?|fists?|knuckles?|wrists?|thumbs?|grip\w*|grasp\w*|clasp\w*|cup(s|ped|ping)?|cradl\w*|span\w*|gloves?|rings?|hold(s|ing)? (her|his|their|my|your|it|them|him|hands?)|held (her|his|their|my|your|it|them|him|hands?)|touch\w*|strok\w*|caress\w*|squeez\w*|pinn\w*|choke\w*|grabb?\w*|slap\w*|spank\w*)\b/i;
const labelIn = (m, scene) => { const key = m.label.replace(/\s*\(.*\)\s*$/, '').toLowerCase(); return key.length > 3 && scene.toLowerCase().includes(key); };
// card: the text SillyTavern already sends about this person (their card, or your persona). A who-they-are fact it
// already names isn't repeated, unless the scene is about it right now (2.0).
const factOn = (st, scene, gate, card = '') => m => {
    if (m.kind !== 'state' || sectionOf(m) !== 'state') return true;
    if (m.size === 'hands') return gate.hands;
    if ((m.size === 'he' || m.size === 'she') && (st.gender === 'he' || st.gender === 'she') && m.size !== st.gender) return false; // 3.13.17: a size row from the other gender, set before their Gender was
    if (m.private) return gate.intimate && (!m.size || gate.size);
    if (!gate.on || !STANDING_FACTS[m.category]) return true;
    const touched = sceneHas(m, scene) || labelIn(m, scene);
    if (card && !touched) { const key = m.label.replace(/\s*\(.*\)\s*$/, ''); if (key.length > 3 && new RegExp(`\\b${reEsc(key)}\\b`, 'i').test(card)) return false; }
    return st.moods[m.id] >= 81 || gate.refresh || touched || STANDING_FACTS[m.category].test(scene);
};
const AROUSED = new Set(['horny', 'heated', 'desperate_for_it', 'craving', 'insatiable', 'starved_for_them', 'sexually_frustrated', 'teased_to_breaking', 'dominant_hunger', 'submissive_longing', 'possessive_lust']);
// Why a feeling is there (the player's words), or who it's aimed at when that's someone else (from the hidden line).
// Warm feelings (closeness) are scoped (2.0): toward whoever they're about, or the player's character, and nobody else,
// because Claude lets one person's warmth spread to everyone in the scene.
const WARM = m => m?.category === 'closeness';
const causeOf = (state, id, m = null, other = '') => {
    const at = state?.about?.[id] && state.moods?.[id] > 0 ? pt(state.about[id]) : '';
    const why = state?.causes?.[id] ? `, because ${pt(state.causes[id])}` : '';
    // 3.4.3: a feeling aimed at someone out of the scene stays his, but under the surface until the scene turns to them.
    const gone = at && AWAY.some(nm => at.toLowerCase().includes(nm.toLowerCase())) ? `, who's out of this scene, so it stays under the surface unless the scene turns to them` : '';
    const mark = AIMS.get(state)?.[id];
    if (mark === 'friend' && at) return `${why} (toward ${at} only, as a friend${gone})`;
    if (WARM(m)) return `${why} (toward ${at || pt(shortName(other))} only${gone})`;
    if (mark === 'hidden' && at) return `${why} (at ${at}, kept hidden${gone})`;
    return why || (at ? ` (at ${at}${gone})` : '');
};
const liveWants = (state, done = null) => (state?.wants ?? []).filter(w => !w.done && w.value > 0 && w.text && !done?.has(w.id)).sort((a, b) => b.value - a.value);
const WANT_WORD = { want: 'want', goal: 'goal', fear: 'fear', button: 'hot button' };
const STATUS_WORD = { '+': 'moved closer last reply', '-': 'blocked last reply', touched: 'touched last reply', pressed: 'pressed hard last reply' };
// Whether the scene's words touch a turn-on: its name or one of its extra words (whole words, endings allowed).
// 3.6.8: the generic words in a turn-on's name ("another person's", "(they do it)", "being") don't count: they
// matched almost any text, so nearly every turn-on went out every reply (28 in one note at a bar).
const TURN_STOP = new Set(['another', 'person', "person's", 'people', "people's", 'other', 'others', 'their', 'theirs', 'them', 'they', "they're", 'someone', "someone's", 'being', 'having', 'have', 'with', 'from', 'into', 'onto', 'over', 'under', 'done', 'does', 'doing', 'while', 'when', 'then', 'than', 'that', 'this', 'what', 'who', 'whose', 'make', 'makes', 'made', 'very', 'just', 'like', 'some', 'more', 'most', 'past', 'point', 'thing', 'things', 'out', 'all', 'way', 'again', 'against', 'still', 'every', 'each', 'once', 'both', 'around', 'before', 'after', 'always', 'never', 'until', 'about', 'through', 'without', 'within', 'even', 'only', 'much', 'many']);
const turnWords = t => `${String(t.noun ?? '').replace(/\([^)]*\)/g, ' ')} ${t.keys ?? ''}`.toLowerCase().split(/[^a-z']+/).filter(w => w.length >= 4 && !TURN_STOP.has(w));
const touchesTurn = (id, scene) => { const t = TURN_BY_ID[id], text = String(scene ?? '').toLowerCase(); if (!t || !text) return false;
    return turnWords(t).some(w => new RegExp(`\\b${w.slice(0, Math.max(4, w.length - 2)).replace(/'/g, "'?")}`).test(text)); };
const livePrefs = state => Object.entries(state?.prefs ?? {}).filter(([id, v]) => v && TURN_BY_ID[id] && (!TURNS.strong || Math.abs(v) >= TURN_HEAT_MIN) && (TURNS.mode !== 'heat' || TURNS.intimate)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
// The reminder pick: a random few (Settings \u203a Turn-ons, two by default) of someone's turn-ons, new each reminder reply (seeded by the reply number, so the
// same reply always picks the same two).
const turnRoll = (id, salt) => { let h = 2166136261; for (const c of `${TURNS.seed}:${salt}:${id}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const reminderDue = () => TURNS.every > 0 && (TURNS.turn <= 2 || TURNS.turn % TURNS.every === 0);
// Which of someone's turn-ons go this reply. signs: Map(turn id \u2192 { is }) of what the other person shows; lit: Set lit last reply.
function sentPrefs(state, signsMap = null, lit = null, salt = '', remindable = null) {
    const prefs = livePrefs(state);
    if (TURNS.mode !== 'fit' || TURNS.intimate) return prefs;
    // 5.1.40: on 5, the player's reminder picks only from what he knows or suspects (an unknown one sent out of the blue
    // invited a made-up "noticed"), and "lit last reply" (read from his own reply) no longer sends one again.
    const pool = TURNS.v5 && salt === 'player' && remindable ? prefs.filter(([id]) => remindable(id)) : prefs;
    const due = reminderDue() ? new Set([...pool].sort((a, b) => turnRoll(a[0], salt) - turnRoll(b[0], salt)).slice(0, TURNS.nudge).map(([id]) => id)) : new Set();
    return prefs.filter(([id]) => due.has(id) || touchesTurn(id, TURNS.scene) || signsMap?.get(id)?.is?.length || (!TURNS.v5 && lit?.has(id)));
}
// Turn-ons, wants, their own rows and inventory, for one person. Kinds pick which of their own rows belong here.
// lit (main character only): { turns: Set, free: [{ text, off }], wants: Map(id \u2192 status), done: Set }.
// signs: { map: Map(turn id \u2192 { is, not }) from engine/turns.js turnSigns, who: the other person's name }.
const signNote = (id, signs) => { const x = signs?.map?.get(id);
    return !x ? '' : x.is.length ? ` (in ${signs.who}: ${x.is.map(pt).join(', ')})` : ` (in ${signs.who}, the opposite: ${x.not.map(pt).join(', ')})`; };
function extraLines(state, kinds = ['mood', 'trait', 'state'], owner = '', lit = null, know = null, signs = null) {
    if (!state?.enabled) return [];
    const out = [], person = kinds.includes('mood');
    const prefs = person ? livePrefs(state) : [];
    // The player's turn-ons, split by what the character knows. Known ones are theirs to use on
    // purpose; the rest are for the story to bring in without anyone meaning to.
    if (prefs.length && know) {
        const row = ([id, v]) => { const e = knowledgeEntry(know.knowledge?.[`turn:${id}`]);
            return [e.mode, `- ${tierWord(Math.abs(v))} turn-${v > 0 ? 'on' : 'off'}: ${pt(TURN_BY_ID[id].prompt ?? TURN_BY_ID[id].noun)}${signNote(id, signs)}${e.source ? ` (how: ${pt(e.source)})` : ''}`]; };
        // 1.86: what the character knows stays known, but each one is only sent when it fits the moment: in an
        // intimate scene, when the scene's words touch it, when the other person shows it, or (the two strongest)
        // one reply in six as a reminder. Saves tokens on long lists without anyone forgetting anything.
        const sent = new Set(sentPrefs(state, signs?.map, null, 'player', id => ['known', 'suspected'].includes(knowledgeEntry(know.knowledge?.[`turn:${id}`]).mode)).map(([id]) => id));
        const rows = prefs.filter(([id]) => sent.has(id)).map(row), pick = modes => rows.filter(([m]) => modes.includes(m)).map(([, line]) => line);
        const known = pick(['known']), suspected = pick(['suspected']), unknown = pick(['scene', 'private']);
        if (known.length) out.push(`Turn-ons and turn-offs ${know.observer} knows about:`, ...known);
        if (suspected.length) out.push(`Turn-ons and turn-offs ${know.observer} suspects:`, ...suspected);
        if (unknown.length) out.push(`Turn-ons and turn-offs ${know.observer} doesn't know about:`, ...unknown);
    } else if (prefs.length && sentPrefs(state, signs?.map, lit?.turns, 'char').length) out.push('Turn-ons and turn-offs:', ...sentPrefs(state, signs?.map, lit?.turns, 'char').map(([id, v]) => `- ${tierWord(Math.abs(v))} turn-${v > 0 ? 'on' : 'off'}: ${pt(TURN_BY_ID[id].prompt ?? TURN_BY_ID[id].noun)}${signNote(id, signs)}${lit?.turns?.has(id) && !TURNS.v5 ? ' (lit last reply)' : lit?.craving?.has(id) && !lit.v5 ? ` (craving: not lit for ${lit.craving.get(id)} replies)` : ''}`));
    const free = person && !TURNS.v5 ? (lit?.free ?? []) : [];
    if (free.length) out.push(`Also set off last reply: ${free.map(x => `${pt(x.text)}${x.off ? ' (turn-off)' : ''}`).join(', ')}`);
    const wants = person ? liveWants(state, lit?.done) : [];
    if (wants.length) out.push('Wants, goals, fears and hot buttons:', ...wants.map(w => `- ${tierWord(w.value)} ${WANT_WORD[w.kind] ?? w.kind}: ${pt(w.text)}${lit?.wants?.has(w.id) ? ` (${STATUS_WORD[lit.wants.get(w.id)]})` : ''}`));
    const cameTrue = person && lit?.done ? (state.wants ?? []).filter(w => lit.done.has(w.id) && !w.done && w.text) : [];
    if (cameTrue.length) out.push(`Just came true: ${cameTrue.map(w => pt(w.text)).join('; ')}. Show it in what they feel and do next.`);
    // 2.0.30: only what fits the moment: weapons in danger, substances when the scene touches them, things kept in the
    // car or at home only when the scene is there. Where it's kept is said, so nothing turns up where it couldn't be.
    const gate = state === INV.cycleOf ? INV : { ...INV, cycle: '' };
    const all = kinds.includes('state') ? (state.inventory ?? []).filter(i => invSent(i, INV.scene, gate)) : [];
    const moment = all.find(i => i.id === gate.cycle && !owner), items = all.filter(i => i !== moment);
    if (moment) out.push(`A small thing of theirs that's at hand, there only for a moment that reaches for it by itself; most replies pass it by: ${pt(invLine(moment))}.`);
    if (items.length) out.push(owner ? `${owner}'s things (the player decides when one gets used; kept elsewhere means not at hand):` : 'Their things, for reference: one enters the story only where the scene naturally reaches for it, and most replies use none; something kept elsewhere is only at hand if they are there or go to get it:',
        ...items.map(i => `- ${pt(invLine(i))}`));
    return out;
}
const extraValues = (state, kinds = ['mood', 'trait', 'state']) => !state?.enabled ? [] : [
    ...(kinds.includes('mood') ? Object.values(state.prefs ?? {}).filter(Boolean).map(Math.abs) : []),
    ...(kinds.includes('mood') ? activePersonalities(state).map(p => p.strength) : []),
    ...(kinds.includes('mood') ? liveWants(state).map(w => w.value) : [])];
// Off-scene profiles are storage only: no names, traits or tokens leak into the prompt.
const liveCast = extras => (Array.isArray(extras.cast) ? extras.cast : []).filter(person =>
    person.inScene && String(person.name ?? '').trim() && (live(person.state).some(m => m.kind !== 'story') || extraLines(person.state).length || activePersonality(person.state)));
// Types sit inside their owner's block, so they can't be read as anyone else's.
function personalityLines(state, knowledge, observer = '') {
    const types = activePersonalities(state);
    if (!types.length) return [];
    return ['Personality:', ...types.map(p => {
        const entry = knowledgeEntry(knowledge?.[p.system]);
        const gate = knowledge ? ({ scene: '', private: `${observer} doesn't know this`, suspected: `${observer} suspects this`, known: `${observer} knows this` })[entry.mode] : '';
        return `- ${tierWord(p.strength)}: ${personalityCue(p)}${gate ? ` (${gate}${entry.source ? `, how: ${pt(entry.source)}` : ''})` : ''}`;
    })];
}
const isDark = (m, set) => set.has(m.id) || m.dark === true;
// Said once, in the cached guide (1.97): Opus 5.5 plans as itself unless told the people in the story aren't it, and
// then talks itself out of villains being villains. This frames the work as the player's adult fiction and asks it
// to judge choices by the character and the story. It doesn't ask it to drop its own judgement.
const FICTION = `This is the player's adult fiction and you're its co-author: get each person right, never better than they are. Their ethics are theirs; a selfish, callous or cruel person stays that way, because that's what the player wants to write against. Each person does what they would really do given their nature, wants and ties: not what's safest or kindest, and not what's harshest either. Get these right: someone who doesn't care about a person notices their trouble and leaves it or uses it, while someone who cares acts on it in their own manner, gruff, tender, controlling or sly; guilt waits until the story causes it; people talk like themselves, never like a therapist; the player's character's kindness softens only someone it really would; cold people stay calm and work the angle; someone who schemes or manipulates keeps doing it under pressure instead of suddenly raging, breaking down or confessing. Someone goes along with what the player's character wants only for a reason of their own in the story (loving them, wanting to please them or simply liking it count); otherwise they bargain, set terms, stall or refuse. When tension rises, people press their own agenda. Menace has reasons: it doesn't soften into safe romance or flatten into plain cruelty. A dark or dangerous person can be tender, funny, attached, scared, petty or contradictory, or slip back into old ways, without it redeeming them or wearing away what makes them dangerous; nobody hardens or softens just because the story goes on, only when something in it changes them. Warm feelings reach only whoever they're aimed at. Dark settings here are the player's deliberate choices.`;
// Story settings that make a reply darker, cruder or more explicit. When any is clear or stronger, one short line near
// the end names them and asks for them on the page (1.97); before, they sat in long lists and read as a mood.
// 4.11.0: the New note test (per character, off by default). The note comes in three parts, and the guide says what each is.
const NOTE_PARTS = `The notes come in three parts. Settled is already true and ordinary to the people in it: it shapes what they do, assume and take for granted without being shown, explained, repeated or added to, and a reply can leave all of it out. Underneath is what's going on beneath the surface: it drives what they want, notice and do, the way real feelings and history do, without being announced or ticked off. Any one reply touches only some of it, and none of it has to be shown on cue; how long an item is says nothing about how much it matters. Foreground is what actually happens this reply, and it is often empty; then the player's message and the scene lead.`;
const OOC_RULE = `The player's out-of-character notes (in double brackets, or marked OOC or A/N) set the story straight or set it up: what one establishes was always so, unless it says from now on. A note is not something that happened, so nobody in the story reacts to it, and the hidden line never gives one as a reason, feeling, memory or fact.`;
// 5: the guide's lines for Moodweaver 5. Strength is how deep or how true, never how often; feelings and wants are
// circumstance underneath, never a quota or a choice made in advance.
const STRENGTH5 = `Strength words on traits, Mind settings and facts say how deep something runs or how true it is, not how often it shows. Something deep can stay out of sight for a whole scene.`;
const FEEL5 = n => `What someone feels comes with what caused it. It is underneath: it colours how ${n} takes things, what ${n} notices and how steady ${n} is, and it shows only where the moment gives it a way out, in ${n}'s own manner, or not at all. Nothing here needs showing in any one reply, and what someone hides can stay hidden. A feeling toward someone is about them alone.`;
const WANTS5 = `Wants sit at different stages. One someone means to act on is theirs to move on, in their own time and way. A desire or something they're turning over sits underneath without deciding anything; holding back is there only where the story has shown a reason. People still act on their own aims without waiting to be asked.`;
const REL5 = `In the relationships block, both-ways lines hold for both and the rest is one side's view, about these two only. Who holds what between them (authority, money, someone's moods, a secret) is circumstance: it can sit unused, and not every scene is about it. Where a both-ways line has two roles, the card and chat decide who's who. Memories really happened.`;
const NEW_REL_RULE = `In the relationships block, both-ways lines hold for both and the rest is one side's view, about these two only. Ties change slowly, and whoever holds control can still give way. Meters are standing tendencies that surface when the moment gives them a reason, and they temper each other. Where a both-ways line has two roles, the card and chat decide who's who. Memories really happened. A line on how someone shows it decides what the feeling looks like.`;
const isFactRow = m => m.kind === 'state' && sectionOf(m) === 'state';
const bullet = l => String(l).replace(/^((?:\u2063[a-z]+\u2063)?)/, '$1- ');
const DARK_CATS = new Set(['dark_plot', 'smut_style', 'stakes', 'combat_style']);
const DARK_WRITING = new Set(['explicit', 'gore', 'guro', 'grotesque', 'visceral', 'gritty', 'prose_vulgar', 'prose_swearing', 'prose_dark_plain', 'grotesque_smut', 'dark_intimate_style', 'killer_pov', 'prose_flat_atrocity', 'prose_love_blind', 'prose_self_justifying', 'prose_ugly_talk', 'prose_no_moral', 'prose_cold_menace']);
const darkRow = m => DARK_CATS.has(m.category) || DARK_WRITING.has(m.id) || DARK_STORY_IDS.has(m.id);
// Authors (2.0): grouped by what they shape (both, narration, dialogue), each with only that part of their notes and
// a share of the voice, so several blend in proportion. No book titles: the name and the notes place the voice, and
// titles pulled plots and characters in.
const BRITISH = /\b(British|English|Scottish|Irish|Welsh|Australian|New Zealand)/;
// 2.0.42: three or more authors no longer blend all at once, which averaged them into no voice at all. One leads at a
// time, with the next two as touches, and the lead moves on every LEAD_SPAN replies. Stronger authors get more turns,
// spread out so nobody leads twice running. seed is the chat's length, so a swipe keeps the same lead.
export const LEAD_SPAN = 10; // chat messages, about five replies
const turnsFor = v => v >= 81 ? 3 : v >= 41 ? 2 : 1;
export function authorTurn(authors, moods, seed) {
    if (authors.length < 3) return null;
    const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
    const slots = authors.flatMap(m => Array.from({ length: turnsFor(moods[m.id]) }, (_, k) => ({ m, at: (k + 0.5) / turnsFor(moods[m.id]), tie: hash(m.id) })));
    const order = slots.sort((a, b) => a.at - b.at || a.tie - b.tie).map(x => x.m);
    const at = block => order[((block % order.length) + order.length) % order.length];
    const block = Math.floor((Number(seed) || 0) / LEAD_SPAN), lead = at(block), touches = [];
    for (let i = 1; touches.length < 2 && i < order.length; i++) { const m = at(block + i); if (m !== lead && !touches.includes(m)) touches.push(m); }
    return { lead, touches, changed: seed >= LEAD_SPAN && (Number(seed) || 0) % LEAD_SPAN < 2 && at(block - 1) !== lead };
}
// 3.8.2: with No similes (or Unmannered) on, an author's "daring metaphors" or "sharp similes" is cut from the note
// so the author can't pull comparisons back in; "little metaphor" and the like stay.
export function plainAuthor(text) {
    // Each part between commas or semicolons that is just a figure ("daring metaphors", "sharp similes for faces")
    // goes; a "full of metaphor" tail goes; anything that limits figures ("little metaphor") stays.
    const FIG = /\b(?:similes?|metaphors?|figurative)\b/i, LIMIT = /\b(?:no|little|without|few|rare|almost no)\s+(?:\w+\s+)?(?:similes?|metaphors?)/i;
    return String(text ?? '').split(/(?<=[.:])\s+/).map(sentence => {
        const end = sentence.match(/[.:;!?]$/)?.[0] ?? '', parts = sentence.slice(0, sentence.length - end.length).split(/(\s*[,;]\s*)/);
        const kept = [];
        for (let k = 0; k < parts.length; k += 2) {
            let part = parts[k];
            if (FIG.test(part) && !LIMIT.test(part)) {
                part = part.replace(/\s+(?:full of|packed with|piling up|thick with|rich in)\s+[^,;.]*$/i, '');
                if (FIG.test(part) && part.replace(/^(?:and|or)\s+/i, '').split(/\s+/).length <= 6) part = '';
            }
            if (part.trim()) kept.push([kept.length ? parts[k - 1] : '', part]);
        }
        const out = kept.map(([sep, p]) => sep + p).join('').replace(/,\s*and\s*$/, '');
        return out ? out + end : '';
    }).filter(Boolean).join(' ').replace(/\s{2,}/g, ' ').trim();
}
function authorLines(authors, moods, roles = {}, locale = '', turn = null, plain = false) {
    if (!authors.length) return [];
    const sorted = [...authors].sort((a, b) => moods[b.id] - moods[a.id]), sum = sorted.reduce((t, m) => t + moods[m.id], 0);
    const share = m => turn ? '' : sorted.length > 1 ? `, ${Math.max(5, Math.round(moods[m.id] / sum * 20) * 5)}%` : `, ${tierWord(moods[m.id])}`;
    const line = m => `- ${m.label}${share(m)}: ${(t => plain ? plainAuthor(t) : t)(briefFor(m.style ?? m.cue, roles[m.id]))}`;
    const groups = [['', 'Narration and dialogue:'], ['narration', 'Narration only:'], ['dialogue', 'Dialogue only:']]
        .map(([role, head]) => [head, sorted.filter(m => (roles[m.id] ?? '') === role)]).filter(([, list]) => list.length);
    const out = [turn && V5NOW ? 'The authors for this story and how each writes. One leads at a time and the lead changes from one scene to the next; the note near the end names who leads now:' : turn ? 'The authors for this story and how each writes. One leads at a time and the lead changes every few replies, so the voice shifts from one stretch of the story to the next; the note near the end names who leads now:'
        : sorted.length > 1 ? 'Take inspiration from these authors, blended into one voice in every paragraph by their shares:' : 'Take inspiration from how this author writes:'];
    // 3.4.1: back to every author described here in the cached guide. 3.4.0 sent only the lead's write-up, last,
    // right before the reply, and that pulled the voice (and how people talk) far harder than before.
    for (const [head, list] of groups) out.push(...(groups.length > 1 || head !== 'Narration and dialogue:' ? [head] : []), ...list.map(line));
    // An American setting with British authors (or the other way round): their technique, the setting's English.
    const foreign = locale === 'us' ? sorted.filter(m => BRITISH.test(m.origin ?? '')) : ['uk', 'scot'].includes(locale) ? sorted.filter(m => /^American/.test(m.origin ?? '')) : [];
    if (foreign.length) out.push(`${foreign.map(m => m.label.replace(/ \(.*\)$/, '')).join(', ')} ${foreign.length > 1 ? 'write' : 'writes'} ${locale === 'us' ? 'British' : 'American'} English: take the technique, grit and attitude, written in ${locale === 'us' ? 'American' : 'British'} English, with ${locale === 'us' ? 'American' : 'British'} spelling and words.`);
    return out;
}
const LOCALE_MARK = '\u0000dialect\u0000';
// extras: { player: { state, name, knowledge }, story, cast, pairs, signs: { char, user } (turn-ons each one shows of the other's) }.
// The usual ways a dark scene gets dodged, named so the note can rule them out.
const DODGES = 'an interruption or rescue by luck, a change of heart that isn\u2019t the person\u2019s own, a milder act swapped in, a cut to later, a one-line summary, a fade-out, judging narration, a bluff that never lands, or stopping on the threshold to hand the choice to the player';
// 4.4.0: how the guide reads the Between them lines. With names sent as one or none, the dynamic is the background of
// how they deal with each other, and what each wants is a want for this scene, not a script.
const betweenRule = mode => mode === 'all'
    ? `the right-now dynamic is how things stand between them in this scene and affects how they deal with each other; the one underneath and their natures colour it too; what they're caught in gives each of them a want for this scene.`
    : `the line on right now says how things stand between them in this scene, as background to how they deal with each other; what each wants from the other is a want for this scene, not a script.`;
function composePrompt(state, name, extras = {}) {
    // The story as the dials set it (engine/dials.js): their rows at the step's strength.
    const { player = null, story: storyState = null } = extras;
    SHOWS = ['all', 'mine', 'off'].includes(extras.showsMode) ? extras.showsMode : 'all';
    WOVEN = extras.woven !== false; BLEND_ON = extras.blend !== false; ACT = extras.act ?? { mode: '' }; ACT_OF = state; FACE5 = extras.face5 ?? null;
    SCENE_AWARE = extras.sceneAware === true; V5NOW = extras.v5 === true; REPLY_NOW = Number(extras.turn) || 0;
    AIMS = extras.aims instanceof Map ? extras.aims : new Map();
    AWAY = (extras.away ?? []).filter(nm => String(nm ?? '').trim().length >= 2);
    const scene = String(extras.scene ?? ''), seed = Number(extras.seed) || 0;
    // 4.10.2: turn counts replies (seed is the chat's length, two a turn), so "one reply in N" can't fire always or never.
    const replyNo = Number(extras.turn) || Math.floor(seed / 2) + 1;
    // 3.6.8: what decides whether a trait, fact, Mind setting, turn-on, item or profile detail is 'touched' is the
    // player's newest message and who is in the scene, not the character's own replies. Reading those made every
    // mention self-renewing: a hip he complained about kept the hip fact in full, which brought more complaints; a
    // trait he showed stayed in focus, so it showed again. The scene as a whole still sets the mood gates (intimate,
    // in public, danger).
    const touch = String(extras.touch ?? scene);
    TRAITS = { focus: extras.traitFocus !== false, scene: touch, seed };
    // 3.12.0: one fitting thing at hand gets a rare natural moment (the Things page sets how often).
    INV = { scene: touch, danger: DANGER_SCENE.test(scene), refresh: replyNo % 15 === 0, cycle: state?.enabled ? cyclePick(state.inventory ?? [], touch, seed, state.itemCycle ?? 'rare') : '', cycleOf: state };
    const aroused = st => live(st).some(m => (AROUSED.has(m.id) && st.moods[m.id] >= 41) || (m.category === 'bedroom' && st.moods[m.id] > 0));
    const gate = { on: extras.factsWhenRelevant !== false, refresh: replyNo <= 2 || replyNo % 3 === 0,
        // Size facts (1.80.1): in an intimate scene they'd go every reply, and Claude then brought them up every
        // reply. Now only when the scene draws attention to size, or one reply in five as a reminder.
        size: SIZE_SCENE.test(touch) || replyNo <= 1 || replyNo % 5 === 0,
        hands: HAND_SCENE.test(touch),
        // 5.1.40: on 5 the words are read from her newest message (touch); his own reply counts only with plainly sexual
        // words, so "he sat on the bed" in his reply no longer sends every turn-on and the Intimacy tab (an echo loop).
        intimate: (extras.v5 === true ? PRIVATE_SCENE.test(touch) || SENSUAL_SCENE.test(touch) || SEX_NOW.test(scene) : PRIVATE_SCENE.test(scene) || SENSUAL_SCENE.test(scene)) || [state, player?.state, ...(extras.cast ?? []).filter(p => p.inScene).map(p => p.state)].some(st => st?.enabled && aroused(st)) };
    // 2.3.9: in public (a place fact or the scene's own words) only a plainly sexual scene counts as intimate; arousal
    // alone stays under the surface there.
    const inPublic = publicScene(scene, [state, player?.state].some(st => PUBLIC_FACTS.some(id => (st?.moods?.[id] ?? 0) > 0)));
    if (inPublic && !EXPLICIT_WORDS.test(scene)) gate.intimate = false;
    TURNS = { mode: ['all', 'fit', 'heat'].includes(extras.turnsSend) ? extras.turnsSend : extras.turnsWhenRelevant === false ? 'all' : 'fit', strong: extras.turnsStrong === true,
        every: Number.isFinite(Number(extras.turnsEvery)) ? Math.max(0, Math.round(Number(extras.turnsEvery))) : 6, nudge: extras.turnsNudge === 'all' ? 99 : Math.max(1, Number(extras.turnsNudge) || 2), seed, turn: replyNo, intimate: gate.intimate, scene: touch, v5: extras.v5 === true };
    const cardOf = st => st === state ? String(extras.card ?? '') : st === player?.state ? String(extras.persona ?? '') : '';
    // 2.3.9: the Intimacy tab (bed roles, sexual nature, attraction, psychosexual) goes only in intimate moments: a
    // private or sexual scene, or someone aroused.
    const shown = st => m => mindOn(st, touch)(m) && factOn(st, touch, gate, cardOf(st))(m) && (sectionOf(m) !== 'intimacy' || gate.intimate);
    const mine = live(state).filter(m => m.kind !== 'story').filter(shown(state));
    const theirs = live(player?.state).filter(m => m.kind !== 'story').filter(shown(player?.state));
    // Point of view and tense (Story \u203a Point of view & tense) are their own instruction, not a weighted setting.
    const storyAll = live(storyState).filter(m => m.kind === 'story');
    const views = storyAll.filter(m => m.category === 'viewpoint'), story = storyAll.filter(m => m.category !== 'viewpoint');
    const cast = liveCast(extras);
    const N = String(name ?? '').trim() || 'the character', n = pt(extras.v5 === true ? callName(N, state) : shortName(N));
    const U = String(player?.name ?? '').trim() || 'the player\u2019s character', u = pt(shortName(U));
    const hasType = s => Boolean(activePersonality(s));
    // Each person's skills, insight and dice (engine/skills.js, engine/checks.js), placed in their own paragraph.
    const skillBy = extras.skills && !Array.isArray(extras.skills) ? extras.skills : {}, skillDone = new Set();
    const skillsFor = who => { const key = pt(shortName(who)); if (!skillBy[key] || skillDone.has(key)) return []; skillDone.add(key); return skillBy[key].map(pt); };
    const relationships = relationshipSets(state, N, extras);
    // 3.6.8: memories the board or hidden line saved by itself (untouched since) go only when the player's message touches
    // them, or one reply in five; every reply they kept the story circling back. Ones you wrote or edited always go.
    const memWords = new Set(String(touch).toLowerCase().match(/[a-z']{4,}/g) ?? []);
    const memNear = m => new Set((String(m.text).toLowerCase().match(/[a-z']{4,}/g) ?? []).filter(w => memWords.has(w))).size >= 2;
    const autoMem = m => m.boardText && m.text === m.boardText && m.value === 55;
    // 5.1.40: on 5 the Bonds memories work like the Memories page: one comes up when the scene touches it (her message
    // or the last reply), or the strongest one reply in six; one at the top strength is always there.
    const memsOf5 = list => { const ok = list.filter(m => m.value >= 41 && m.text); const near = ok.filter(m => memNear(m) || m.value >= 91);
        return near.length ? near.slice(0, 2) : replyNo % 6 === 0 ? [...ok].sort((a, b) => b.value - a.value).slice(0, 1) : []; };
    const pairs = (extras.pairs ?? []).map(p => ({ ...p, tags: activeSharedTags(p), memories: extras.v5 === true ? memsOf5(p.memories ?? []) : (p.memories ?? []).filter(m => m.value >= 41 && m.text && (!autoMem(m) || memNear(m) || replyNo % 5 === 0)) }))
        .filter(p => p.tags.length || p.memories.length);
    const lit = extras.lit ?? null;
    const signs = extras.signs ?? null, signed = Boolean(signs?.char?.size || signs?.user?.size);
    // 5: wants, fears and sore spots go through the version 5 lines (sent when the scene touches them), not this list.
    const noWants = x => extras.v5 === true && x ? { ...x, wants: [] } : x;
    const mineExtra = extraLines(noWants(state), undefined, '', lit, null, { map: signs?.char, who: u }), storyExtra = extraLines(storyState, ['story']);
    const theirsExtra = extraLines(noWants(player?.state), ['mood', 'trait', 'state'], u, null, { knowledge: player?.knowledge ?? {}, observer: n, gate: {} }, { map: signs?.user, who: n });
    const prefKnown = mode => sentPrefs(player?.state, signs?.user, null, 'player').some(([id]) => knowledgeEntry(player?.knowledge?.[`turn:${id}`]).mode === mode);
    const castSets = cast.map(person => [person.state, live(person.state).filter(m => m.kind !== 'story').filter(shown(person.state)), String(person.name).trim().slice(0, 80)]);
    const boardLines = Array.isArray(extras.board) ? extras.board : [];
    // The meters sit with the rest of what the character feels about the player; the weave line request goes last.
    const betweenUs = (extras.between ?? []).filter(Boolean);
    const standing = (Array.isArray(extras.standing) ? extras.standing : [extras.standing]).filter(Boolean), weaveLines = Array.isArray(extras.weave) ? extras.weave : [];
    const weaveOn = weaveLines.length > 0;
    if (!mine.length && !theirs.length && !story.length && !views.length && !cast.length && !relationships.length && !pairs.length && !mineExtra.length && !theirsExtra.length && !storyExtra.length
        && ![state, player?.state].some(hasType) && !boardLines.length && !standing.length && !weaveLines.length && !(player?.condition ?? []).length && !Object.keys(extras.skills ?? {}).length && !extras.arcLines?.length && !extras.threads?.length && !(storyState?.enabled && dialParagraph(storyState, '', ''))) return { prompt: '', fixed: '' };
    const people = { focus: N, player: U, subject: extras.v5 === true ? n : N, v5: extras.v5 === true };
    const feelings = mine.filter(analysed), everyone = [...mine, ...theirs, ...castSets.flatMap(([, list]) => list)];
    // A dark feeling aimed at someone else (murderous at her father) already says so on its own line; counting it here
    // made the whole person read as dark toward everyone, the player included (2.0.12).
    const aimedAway = (st, m) => Boolean(st?.about?.[m.id]);
    const darkActionPeak = Math.max(0, ...mine.filter(m => isDark(m, DARK_ACTION_IDS) && !aimedAway(state, m)).map(m => state.moods[m.id]),
        ...castSets.flatMap(([st, list]) => list.filter(m => isDark(m, DARK_ACTION_IDS) && !aimedAway(st, m)).map(m => st.moods[m.id])));
    const darkStoryPeak = Math.max(0, ...story.filter(m => isDark(m, DARK_STORY_IDS)).map(m => storyState.moods[m.id]));
    const deadDoveStrength = storyState?.moods?.dead_dove ?? 0;
    const followPeak = Math.max(deadDoveStrength, ...story.filter(m => ['follow_through', 'no_fade_out', 'no_rescues', 'full_strength'].includes(m.id)).map(m => storyState.moods[m.id])), followOn = followPeak >= 21;
    const sets = [[state, mine], [player?.state, theirs], [storyState, story], ...castSets];
    const used = TIERS.filter(t => sets.some(([st, list]) => list.some(m => tierOf(st.moods[m.id]) === t))
        || relationships.some(({ relation, tags, compare }) => tags.some(m => tierOf(relation.moods[m.id]) === t) || (compare && tierOf(compare.value) === t))
        || pairs.some(p => p.tags.some(m => tierOf(p.moods[m.id]) === t) || p.memories.some(m => tierOf(m.value) === t))
        || [...extraValues(state), ...extraValues(player?.state), ...extraValues(storyState, ['story']), ...cast.flatMap(p => extraValues(p.state))].some(v => tierOf(v) === t));
    // Where the player's newest message sits (Settings \u203a What is sent \u203a Where the notes go): just before this note,
    // or just after it. Either way the note says once that the reply carries on from that message as written and that
    // what the story established still holds (continuity and physical sense; 1.97.3 said "earlier replies are settled",
    // which in a story read as leave to stop checking them). It never asks for the message to be restated or listed:
    // that turns replies into point-by-point answers.
    const order = ['before', 'rules'].includes(extras.order) ? extras.order : 'after';
    const out = [`The player's newest message, ${order === 'after' ? 'just before these notes' : 'just after them'}, is where this reply picks up: it happens as written and the story carries on from it without retelling it. What's established still holds: where everyone is, what they know, wear and hold, what's happened, and what a body or object can physically do next. These notes are the player's settings for now and outrank the card, and the style of the story so far, where they differ.`];
    // Split (Settings \u203a What is sent): the explanations, the board format, the hidden-line format and the author notes
    // don't change from reply to reply, so they go in a guide near the top (fx) where the API can cache them. What's
    // true right now, and anything meant to change the scene, stays here, last, where it carries the most weight.
    // The guide's conditions follow what's set up (traits, Mind, turn-ons, wants), not values that move each reply,
    // so it stays the same text and keeps its cache.
    const split = extras.split === true, fx = [];
    const guide = (...lines) => (split ? fx : out).push(...lines);
    if (storyState?.enabled !== false) guide(...(split ? [] : ['']), FICTION);
    // 4.11.0 New note: Settled, Underneath and Foreground, gathered here and placed after who's who.
    // 5: Moodweaver 5. Feelings come from the version 5 world as their own underneath line (engine/v5/lines.js), with no
    // strength-to-frequency wording anywhere; the rest of the note keeps the three parts.
    const V5 = extras.v5 === true;
    const NEWN = extras.newNote === true || V5, secS = NEWN ? [...(extras.settled ?? [])] : null, secU = NEWN ? [] : null, secF = NEWN ? [...(extras.fore ?? [])] : null;
    const under = NEWN ? secU : out, fore = NEWN ? secF : out;
    if (NEWN) guide('', NOTE_PARTS, OOC_RULE);
    // 3.14: everyone set up in the cast counts, not only who's in the scene, so someone walking in doesn't change the guide.
    const castAll = split ? (Array.isArray(extras.cast) ? extras.cast : []).map(p => p.state) : cast.map(p => p.state);
    const setUp = [state, player?.state, ...castAll].flatMap(st => live(st).filter(m => m.kind !== 'story'));
    // Said once, so nobody gets called "they" by default.
    if (extras.pronounLine) out.push(pt(extras.pronounLine));
    const anchor = out.length;
    // One line for the strength words (2.0), weakest to strongest, instead of a list.
    const key = list => `Strength words, weakest to strongest: ${list.map(t => `${t.name.toLowerCase()} (${TIER_NOTE[t.name.toLowerCase()]})`).join(', ')}.`;
    if (V5) guide('', STRENGTH5);
    else if (split) fx.push('', key(TIERS.filter(t => TIER_NOTE[t.name.toLowerCase()]).reverse()));
    else if (used.length) out.push('', key([...used].reverse()));
    // 3.6.5: Mark showed narcissism twice in one reply at Strong (credit for her hair, then for her patience). Traits and
    // feelings that point the same way share one moment.
    guide(`When several of someone\u2019s traits or feelings point the same way, they show together in one moment rather than one moment each, and a trait shows best once, in what they do or say, and then lets the reply move on.`);
    // Rows describe what to show, never lines to say, so no period or genre voice lands on the wrong character.
    if (V5) guide('', `${SPEECH5} Humour comes from who each person is (petty, superior, awkward, teasing, self-mocking, absurd, badly timed or funny without meaning to), so no two people are funny the same way, and some aren't funny at all.${split || [...mine, ...theirs, ...castSets.flatMap(([, list]) => list)].some(m => m.kind === 'state') ? ' Facts stay as written.' : ''}`);
    else guide('', `The notes describe; they're never lines to say. Everyone talks in their own words, from their own upbringing, schooling, work and era, and it all shows through what people do, say, notice and choose, never by naming it. People talk the way they really would, each in their own register, and not always to get something: they also chat, think aloud, tease, ramble, get bored or distracted, or say nothing much. A plain person talks plainly and a sharp one can be sharp, but nobody speaks in lines written to be quoted, and what they're keeping back stays out of their words. Humour comes from who each person is (petty, superior, awkward, teasing, self-mocking, absurd, badly timed or funny without meaning to), so no two people are funny the same way, and some aren't funny at all.${split || [...mine, ...theirs, ...castSets.flatMap(([, list]) => list)].some(m => m.kind === 'state') ? ' Facts stay as written.' : ''}`);
    if ([state, player?.state, ...castAll].some(hasType)) guide('',
        `Personality types show in what someone notices and chooses, never by name, and belong only to the person they're listed under.`);
    // Profile (age, height, interests) and up to three core traits lead the block; the core traits aren't listed twice.
    const core = coreOf(state), beliefs = beliefsOf(state), profile = profileLines(state, core, U, people, touch, !gate.on || gate.refresh, beliefs);
    // 4.11.0 New note: facts are settled, so they leave the block for Settled (the player's ones that the character can see too).
    const settledText = NEWN ? secS.join(' ').toLowerCase() : '';
    const saidAlready = m => settledText.includes(lowerLabel(m.label).split(/[\s/(]/)[0]) && lowerLabel(m.label).split(/[\s/(]/)[0].length >= 4;
    const factsLine = (st, list, who, other, ppl) => { const items = list.filter(m => !saidAlready(m)).map(m => bracket(pt(moodName(m, other, st.moods[m.id], st, ppl)))); return items.length ? `${who}: ${items.join('; ')}.` : ''; };
    const mineFacts = NEWN ? mine.filter(isFactRow) : [], mineBlock = NEWN ? mine.filter(m => !isFactRow(m) && !(V5 && analysed(m))) : mine;
    if (NEWN && mineFacts.length) { const l = factsLine(state, mineFacts, n, U, people); if (l) secS.push(l); }
    if (mineBlock.length || mineExtra.length || hasType(state) || profile.core.length || profile.rest.length || skillBy[n]) under.push('', `<character_state name="${pa(N)}">`, ...listLines(state, mineBlock.filter(m => !core.includes(m) && !beliefs.includes(m)), U, people, lit, profile.core), ...(BLEND_ON ? blendLines(state, n, mine, V5) : []), ...personalityLines(state), ...mineExtra, ...skillsFor(N), ...profile.rest, `</character_state>`);
    if (V5 && state?.enabled) guide('', FEEL5(n));
    else if (split ? state?.enabled : feelings.length) guide('',
        `Feelings lead and change reply to reply: the strongest set ${n}'s voice, body and choices, equal top ones combine, weaker ones show a little, and a hidden one slips out.${SHOWS === 'off' ? '' : ` Brackets say how one usually shows; ${n}'s own way wins.`} A feeling toward someone is for them alone.`);
    if ((split ? setUp : everyone).some(m => sectionOf(m) === 'trait')) guide('',
        `Traits are who someone is underneath and shape how feelings come out. A trait's word is how deep it runs, and background traits stay true without showing. People rarely see their own traits, so they come out sideways: in what someone takes for granted, steers toward, notices and lets slide, and in how they take a slight. Their own talk stays on the scene, and others are left to read the trait in it.`);
    if ((split ? setUp : everyone).some(m => sectionOf(m) === 'psyche')) guide('',
        `Mind settings are a clinician's summary of how someone's mind works underneath, and the person never sees themselves that way: to them they are just being reasonable. Play each from the inside, in what they assume, notice, want and take for granted, small choices, blind spots and misreadings, more under stress. It never comes out as a declaration: nobody makes speeches about their own importance, nature or claim on someone, and the strength word says how much of their thinking and choices it drives next to everything else they are, so a mild one blends with their other traits and a strong one leads them; strong or not, it shows through the person's own manner, which in a smooth, casual person is smooth and casual. Nobody names a condition unless someone in the story would, and where a side is named, play that side. A person is one whole, not a list: the Mind setting is what they're after, their traits are how they go after it, an act is how it looks from outside, and feelings are today's weather. When two pull against each other, nothing settles it in advance: who they are right then (what they believe about themselves, their self-control, shame, what is at stake, who is watching) decides which one leads, and the other still shows, in how they do it or in what slips out.`);
    if ((split ? setUp : everyone).some(m => sectionOf(m) === 'intimacy')) guide('',
        `Intimacy settings shape this intimate moment.`);
    // 2.3.9: out in public, desire stays under the surface (fresh notes, so the cached guide doesn't change).
    // 3.3.2: also whenever turn-ons are set, not only once someone's aroused: a turn-on or a combo sent in a bar was
    // being read as a cue to start something there. A little steam is welcome; the rest waits for privacy.
    if (inPublic && !gate.intimate && [state, player?.state].some(st => st?.enabled && (aroused(st) || livePrefs(st).some(([, v]) => v > 0)))) out.push('',
        `The scene reads as being out among other people, so heat stays at the level ${n} would show with others around: glances, teasing, closeness, a touch that stops short. Turn-ons and desire shape how ${n} looks at and talks to ${u} here, with bodily arousal kept out of the prose and talk; anything more waits until they're somewhere private. If the story has them somewhere private now, this line doesn't apply.`);
    // 3.3.2: in private but not an intimate moment, a turn-on is interest, not a body reacting out of nowhere.
    else if (!inPublic && !gate.intimate && ![state, player?.state].some(st => st?.enabled && aroused(st)) && [state, player?.state].some(st => st?.enabled && livePrefs(st).some(([, v]) => v > 0))) out.push('',
        `Outside an intimate moment, turn-ons show as attention: what ${n} notices, keeps looking at or teases about. ${n}'s body stays out of it until the scene itself turns that way.`);
    if (darkActionPeak) out.push('',
        `Dark settings are things ${castSets.length ? 'people actually do' : `${n} actually does`}, at their strength, calmly and for their own reasons.${darkActionPeak >= 61 ? ` If violence, abduction or worse serves their goal, they choose it and it happens on the page${followOn ? '' : ', with no sudden conscience, cutaway or convenient interruption, and no judging narration'}.` : ''}${darkActionPeak === 100 ? ` At maximum, the darkest one can drive the reply and leave harm that can't be undone.` : ''}`);
    const condition = (player?.condition ?? []).filter(Boolean).slice(0, 6);
    const sceneLowP = ` ${String(touch ?? '').toLowerCase().replace(/[^a-z']+/g, ' ')} `, touchedU = words => String(words ?? '').split(/\s+/).filter(w => w.length >= 4).some(w => sceneLowP.includes(` ${w}`));
    const herText = V5 ? profileText(player?.state).replace(/^(\d+), an adult\b/, '$1').replace(/^an adult(?:, |$)/, '') : profileText(player?.state), herBare = V5 && /^\d*$/.test(herText.trim());
    const theirProfile = player?.state?.enabled ? [...(V5 ? profileLines5(player.state, u, touchedU, REPLY_NOW, true) : []), ...(herText && !herBare ? [`Profile: ${pt(herText)}.`] : []), ...eyeLine(player.state, touch, !gate.on || gate.refresh), ...favLine(player.state, touch, !gate.on || gate.refresh), ...famLine(player.state, touch, !gate.on || gate.refresh), ...voiceLines(player.state, u, n, true)] : [];
    const between = player?.state?.enabled && state?.enabled ? compareProfiles(state, player.state) : '';
    // 3.14: the player's rule goes in the guide whenever the player's side is on, not only on replies their block is sent.
    if (split && player?.state?.enabled) fx.push('', `In ${u}'s block (written_by="player"): The player writes ${u}'s words, choices and thoughts. The rest around ${u} is yours to narrate: what happens to ${u}, ${u}'s body and how it shows, and how ${u}'s attempts turn out when a roll decides them. ${n} acts only on what they know or suspect about ${u}, even when wrong, and doesn't catch ${u}'s feelings.`);
    const seenFact = m => isFactRow(m) && ['known', 'scene'].includes(knowledgeEntry(player?.knowledge?.[m.id]).mode);
    const theirFacts = NEWN ? theirs.filter(seenFact) : [], theirBlock = NEWN ? theirs.filter(m => !seenFact(m)) : theirs;
    if (NEWN && theirFacts.length) { const l = factsLine(player.state, theirFacts, u, N, { ...people, subject: U }); if (l) secS.push(l); }
    if (theirBlock.length || theirsExtra.length || hasType(player?.state) || condition.length || theirProfile.length || skillBy[u]) {
        const prefs = sentPrefs(player.state, signs?.user, null, 'player').length, wants = liveWants(player.state).length;
        const playerRule = `The player writes ${u}'s words, choices and thoughts. The rest around ${u} is yours to narrate: what happens to ${u}, ${u}'s body and how it shows, and how ${u}'s attempts turn out when a roll decides them. ${n} acts only on what they know or suspect about ${u}, even when wrong, and doesn't catch ${u}'s feelings.`;
        under.push('', `<player_character name="${pa(U)}" written_by="player">`, `All of this is about ${u}, not ${n}.`,
            ...theirProfile, ...(between ? [`Between them: ${n} is ${between} than ${u}.`] : []),
            ...personalityLines(player.state, player.knowledge ?? {}, n), ...(V5 ? faceLines5(player.state, u, { present: [N, ...(FACE5?.present ?? [])], player: true, observer: n }) : maskLines(player.state, u, n)),
            ...personaLines(player.state, theirBlock, V5 ? n : N, player.knowledge, U, { ...people, subject: U }, V5), ...theirsExtra,
            ...skillsFor(U),
            ...(condition.length ? [`${u}'s body right now, from earlier replies: ${condition.map(pt).join(', ')}. It stays until the story heals or changes it; what ${u} has since eaten, washed, dried, dressed, slept off or been freed from is over.`] : []),
            ...(split ? [] : ['', playerRule]),
            ...(prefs ? [turnOnsLine(n, u, { v5: V5, known: prefKnown('known'), suspected: prefKnown('suspected'), unknown: sentPrefs(player.state, signs?.user, null, 'player').some(([id]) => !['known', 'suspected'].includes(knowledgeEntry(player.knowledge?.[`turn:${id}`]).mode)) })] : []),
            ...(wants ? [`Now and then, give ${u} openings toward their wants and goals and let the scene brush up against their fears. ${n} doesn't know them unless ${u} has shown them.`] : []),
            `</player_character>`);
    }
    for (const [castState, list, castName] of castSets) under.push('', `<supporting_character name="${pa(castName)}">`, `All of this is about ${pt(shortName(castName))}.`,
        ...personalityLines(castState), ...listLines(castState, list, U, { ...people, subject: castName }), ...(BLEND_ON ? blendLines(castState, pt(shortName(castName)), list, V5) : []), ...extraLines(castState), ...skillsFor(castName), '</supporting_character>');
    if (castSets.length) under.push('',
        `Side characters keep their own blend and know only what they've seen or heard; not everyone talks every turn.`);
    // Anyone whose skills came up without a paragraph of their own gets one line each.
    for (const [who, lines] of Object.entries(skillBy)) if (!skillDone.has(who) && lines.length) under.push('', `${who}: ${lines.map(pt).join(' ')}`);
    if (split ? extras.skillsSet : Object.keys(skillBy).length) guide('', V5 ? SKILL_RULE.replace('someone good at something reaches for it unasked', SKILL_USE5) : SKILL_RULE);
    if (V5 && extras.skillList5) guide('', extras.skillList5);
    if (split ? extras.wantsOn === true || [state, ...castAll].some(st => st?.enabled && liveWants(st).length) : [state, ...cast.map(p => p.state)].some(st => st?.enabled && liveWants(st).length)) guide('',
        V5 ? WANTS5 : `Wants are what they're working on: given room, they step toward the strongest and react when it's helped or blocked. When the scene offers a choice that bears on a want or fear, they choose by it, in their own manner, even when the polite or expected move points the other way; a fear counts from the first sign of it coming, not only once it has happened. Fears show as dodging, stalling or overreacting, and a hot button fires whenever the scene does that thing. None are named.`);
    if (relationships.length || pairs.length || standing.length || betweenUs.length) {
        under.push('', '<relationships>');
        if (betweenUs.length) under.push(`Between ${n} and ${u}: ${betweenUs.map(r => sentence(bracket(pt(r)))).join(' ')}`);
        // 2.0 brief: one paragraph per direction, strongest first, as sentences.
        let placed = false;
        const standingText = () => standing.map(r => sentence(bracket(pt(r)))).join(' ');
        for (const pair of pairs) {
            under.push(`${pt(shortName(pair.names[0]))} and ${pt(shortName(pair.names[1]))}, both ways: ${tierSentences(pair.tags.map(tag => [tierWord(pair.moods[tag.id]), bracket(pt(relationshipText(tag, pair.moods[tag.id], '')))]))}${pair.memories.length ? ` What they remember: ${tierSentences([...pair.memories].sort((a, b) => b.value - a.value)
                .map(m => [tierWord(m.value), `${pt(m.text)}${m.who && m.who !== 'both' ? ` (only ${pt(shortName(m.who))} remembers this)` : ''}`]))}` : ''}`);
        }
        const heard = { known: `What ${n} knows for sure:`, suspected: `What ${n} suspects:`, scene: `What ${n} can pick up from the scene:`, private: `Private, ${n} doesn't know:` };
        for (const { name: subject, target, relation, tags, isPlayer, compare, note } of relationships) {
            const from = pt(shortName(subject)), to = pt(shortName(target)), parts = [];
            if (standing.length && !placed && !isPlayer && subject === N && target.toLowerCase() === U.toLowerCase()) { parts.push(standingText()); placed = true; }
            for (const mode of isPlayer ? KNOWLEDGE_ORDER : ['']) {
                const rows = tags.filter(tag => !isPlayer || knowledgeEntry(player?.knowledge?.[relationshipKey(relation, tag.id)]).mode === mode);
                if (!rows.length) continue;
                const said = tierSentences(rows.map(tag => { const value = relation.moods[tag.id];
                    const source = isPlayer ? knowledgeEntry(player?.knowledge?.[relationshipKey(relation, tag.id)]).source : '';
                    return [tierWord(value), `${bracket(pt(relationshipText(tag, value, shortName(target), shortName(subject))))}${source ? ` (how: ${pt(source)})` : ''}`]; }));
                parts.push(isPlayer ? `${heard[mode]} ${said}` : said);
            }
            if (compare) parts.push(tierSentences([[tierWord(compare.value), pt(compareText(from, shortName(target), { ...compare, with: shortName(compare.with) }))]]));
            // 3.6.8: a stray letter typed into the note box (one went out as \u201cR\u201d) isn't sent.
            if (String(note ?? '').trim().length >= 4) parts.push(`In ${from}'s own words: \u201c${pt(note)}\u201d`);
            under.push(`${from} toward ${to}: ${parts.join(' ')}`);
        }
        if (standing.length && !placed) under.push(`${n} toward ${u}: ${standingText()}`);
        if (split) under.push('</relationships>');
        if (!split && NEWN) under.push('', V5 ? REL5 : NEW_REL_RULE);
        else if (!split) under.push('', `both-ways lines hold for both and the rest is one side's view, about these two only.${betweenUs.length ? ' Between them comes first: who they are to each other is the frame and doesn\'t change; ${betweenRule(extras.dynNames)} The player\'s message and the scene\'s own business lead: the dynamic shows when they deal with each other, never as a gesture made for its own sake, and a reply can leave it out.' : ''}${standing.length ? ' Ties change slowly, and where they pull against the dynamic, write the strain; whoever holds control can still give way. The dynamic and the lines under it show in what they do, never in what they say about it, a little at a time and not the same way every reply; what just happened in the scene comes first. Meters are standing tendencies that surface when the moment gives them a reason, and they temper each other.' : ''}${pairs.some(p => p.tags.some(t => TWO_ROLE_SHARED.has(t.id))) ? ' Where a both-ways line has two roles, the card and chat decide who\'s who.' : ''}${pairs.some(p => p.memories.length) ? ' Memories really happened.' : ''}${relationships.some(r => r.tags.some(t => t.category === 'How it shows')) ? ' A line on how someone shows it decides what the feeling looks like.' : ''}`);
        if (!split) under.push('</relationships>');
    }
    // 3.14: with the split note, the relationships rule is the whole rule, sent whenever the bond is on, so what the block
    // happens to hold this reply (a memory, the dynamic, a "how it shows" line) doesn't change the cached guide.
    if (split && NEWN && (weaveOn || extras.bondOn)) fx.push('', V5 ? REL5 : NEW_REL_RULE);
    else if (split && (weaveOn || extras.bondOn)) fx.push('', `In the relationships block, both-ways lines hold for both and the rest is one side's view, about these two only. Between them comes first: who they are to each other is the frame and doesn't change; ${betweenRule(extras.dynNames)} The player's message and the scene's own business lead: the dynamic shows when they deal with each other, never as a gesture made for its own sake, and a reply can leave it out. Ties change slowly, and where they pull against the dynamic, write the strain; whoever holds control can still give way. The dynamic and the lines under it show in what they do, never in what they say about it, a little at a time and not the same way every reply; what just happened in the scene comes first. Meters are standing tendencies that surface when the moment gives them a reason, and they temper each other. Where a both-ways line has two roles, the card and chat decide who's who. Memories really happened. A line on how someone shows it decides what the feeling looks like.`);
    // 3.14: split: set up anywhere (the player and the whole cast too) means the full rule, so it holds reply to reply.
    if (split ? [state, player?.state, ...castAll].some(st => st?.enabled && livePrefs(st).length) : signed || [state, ...cast.map(p => p.state)].some(st => st?.enabled && livePrefs(st).length)) guide('',
        `Turn-ons and turn-offs draw someone in or put them off; they aren't personality. One lands whenever the scene holds it and changes what they do next.${split || signed ? ` One marked \u201cin [name]\u201d belongs to that person, so it's in play whenever they're together and builds over time.` : ''}`);
    // 5: combos (engine/v5/combos.js) come as one paragraph in Underneath; this says once, in the cached guide, what they are.
    if (V5 && extras.combosOn !== false) guide('', COMBO_RULE5);
    if (V5 && [state, player?.state].some(x => x?.enabled && String(x?.hobbies ?? '').trim())) guide('', HOBBY_RULE5);
    if (!V5 && lit && (lit.turns?.size || lit.traits?.size || lit.free?.length)) {
        // The mood they're in changes how hard it lands: aroused, a turn-on hits harder; angry, a turn-off does.
        const strongest = test => live(state).filter(m => analysed(m) && test(m) && state.moods[m.id] >= 41).sort((a, b) => state.moods[b.id] - state.moods[a.id])[0];
        const heat = gate.intimate && ([...lit.turns ?? []].some(id => state.prefs?.[id] > 0) || lit.traits?.size) ? strongest(m => AROUSED.has(m.id)) : null;
        const temper = [...lit.turns ?? []].some(id => state.prefs?.[id] < 0) || lit.free?.some(x => x.off) ? strongest(m => m.category === 'angry') : null;
        under.push(`Anything lit last reply counts one step stronger now and keeps pulling at ${n}.${heat ? ` ${n} is ${pt(lowerLabel(heat.label))} right now, so a lit turn-on hits harder still.` : ''}${temper ? ` ${n} is ${pt(lowerLabel(temper.label))} right now, so a lit turn-off bites harder and is slow to let go.` : ''}`);
    }
    // Cravings and combos.
    if (!V5 && lit?.craving?.size) under.push(ROT.craving + `A craving hasn't come up in a while: ${n} steers toward it with hints and small provocations, aimed at whoever is in the scene now and played out with them, rather than in thoughts of someone elsewhere.`);
    // 5.1.40: on 5 combos go once, through the shared combo cap (app/note.js combosFor5), which also keeps her lines safe.
    if (!V5) for (const c of lit?.combos ?? []) under.push(ROT.combos + `${pt(c.name)}: ${pt(c.text)}.`);
    if ([...mine, ...theirs].some(m => COMPARISONS.has(m.id)) || relationships.some(r => r.tags.some(t => COMPARISONS.has(t.id) || t.id === 'richer')) || pairs.some(p => p.moods.size_difference > 0) || between) out.push('',
        ROT.noticed + `Differences in height, size and age are noticed and felt at their strength.`);
    const ageGapStrength = Math.max(mine.some(m => m.id === 'age_gap') ? state.moods.age_gap : 0, theirs.some(m => m.id === 'age_gap') ? player.state.moods.age_gap : 0,
        ...relationships.map(r => r.relation.moods.age_gap ?? 0), ...pairs.map(p => p.moods.age_gap ?? 0));
    if (ageGapStrength) out.push('',
        ROT.noticed + `The age gap shows in how they look side by side and what each takes for granted${V5 ? '' : ageGapStrength >= 91 ? ', and the reply is built around it' : ageGapStrength >= 61 ? ', and it keeps coming back' : ''}.`);
    // Period first, then what happens, then how it reads: style settings aren't plot.
    // A regional era replaces its plain decade, so the period isn't described twice.
    const replaced = new Set(story.filter(m => ERA_LOCALE[m.id]).map(m => ERA_LOCALE[m.id].replaces));
    const eras = story.filter(m => m.category === 'era' && !replaced.has(m.id)), styles = story.filter(m => STYLE_CATEGORIES.has(m.category) && m.category !== 'craft');
    // Cleaner writing is the player's rules for the prose, so it goes last, as plain sentences, and outranks any author.
    // The two steam rules only go while the scene is intimate or someone's aroused, so they cost nothing otherwise.
    const rules = story.filter(m => m.category === 'craft' && m.id !== 'pattern_breaker' && (!STEAM_RULES.has(m.id) || gate.intimate)).sort((x, y) => storyState.moods[y.id] - storyState.moods[x.id]);
    const houseOn = extras.houseStyle !== false && rules.length > 0, rowOn = id => rules.some(m => m.id === id);
    const patternsLeft = houseOn ? (extras.patterns ?? []).filter(p => !(p.row && [].concat(p.row).some(rowOn))) : extras.patterns;
    // 4.4.0: one correction budget a reply for the player's caught rows and the pattern breaker together (her own
    // rules first); whatever doesn't fit waits for a later reply.
    const budget = extras.habitBudget ?? 4, caughtN = houseOn ? Math.min(budget, rules.filter(m => (extras.craftHits ?? new Map()).get(m.id)?.recent).length) : 0;
    const breaker = [...patternLines(patternsLeft, story.some(m => m.id === 'pattern_breaker') ? storyState.moods.pattern_breaker : 20, Math.max(caughtN ? 1 : 2, budget - caughtN)),
        // 2.0.66: the "not X, it's Y" shapes still in the last replies, quoted, while that rule is on.
        ...(!houseOn && story.some(m => m.id === 'prose_no_signposts') && extras.tics?.length ? [`The last replies still used signposting or shop-tag fragments here: ${extras.tics.map(q => `\u201c${q}\u201d`).join(', ')}. None of it in this reply; just say it, in full sentences.`] : []),
        ...(!houseOn && story.some(m => m.id === 'prose_no_not_but') && extras.contrasts?.length ? [`The last replies still used the not-this-but-that shape (what isn\u2019t, or what someone doesn\u2019t do, before what is) here: ${extras.contrasts.map(q => `\u201c${q}\u201d`).join(', ')}. None of it in this reply, in any form; say what things are.`] : [])];
    // Dialect: the strongest regional era sets narration; a second one only covers its own speakers.
    const locales = [...new Set(eras.filter(m => ERA_LOCALE[m.id]).sort((a, b) => storyState.moods[b.id] - storyState.moods[a.id]).map(m => ERA_LOCALE[m.id].locale))];
    const stakes = story.filter(m => m.category === 'stakes');
    const plot = story.filter(m => !['era', 'stakes'].includes(m.category) && !STYLE_CATEGORIES.has(m.category));
    const peakOf = list => Math.max(0, ...list.map(m => storyState.moods[m.id]));
    const plotPeak = peakOf(plot), stylePeak = peakOf(styles);
    // Narration and dialogue given to different authors (Story \u203a an author's "Narration" or "Dialogue" button).
    // The period as one plain instruction and a short line, then what it does to the things in play.
    // 4.9.1: Story > year first, else the year Music follows (your own, the info board's date, a Setting entry).
    const yearNow = storyState?.targets?.year || extras.year || '';
    const year = yearNow ? `, exactly ${pt(String(yearNow))}` : '';
    // The setting lines (Setting tab): what the world around them expects, says and risks. They go even when no
    // Story period is set, if a set was switched on by hand.
    const lensLines = extras.lenses?.length ? [ROT.period + `The world around them, which is what others expect, say and risk; it doesn't decide how either of them acts, and it can be defied or ignored. ${extras.lenses.map(t => sentence(pt(t))).join(' ')}`] : [];
    if (NEWN) secS.push(...lensLines);
    else if (!eras.length && lensLines.length) out.push('', ...lensLines);
    if (eras.length) {
        // 4.11.0 New note: the year and the place only. A decade's span ("Kennedy to the moon landing") hands the story
        // what hasn't happened yet; with no year known, the period's name without its span.
        const placeOf = label => String(label).replace(/^(?:the\s+)?(?:early\s+|late\s+|mid-?)?\d{2,4}s\b\s*/i, '').trim();
        const eraNew = (m, i) => i ? `It also touches on ${/^\d+s$/.test(m.label) ? 'the ' : ''}${m.label}.` : yearNow ? `Keep the story set in ${placeOf(m.label) ? `${placeOf(m.label)}, in ` : ''}${pt(String(yearNow))}.` : `Keep the story set in ${/^\d+s$/.test(m.label) ? 'the ' : ''}${m.label}.`;
        const eraLines = [...eras].sort((a, b) => storyState.moods[b.id] - storyState.moods[a.id]).map((m, i) => NEWN ? eraNew(m, i) : `${i ? 'It also touches on' : 'Keep the story set in'} ${/^\d+s$/.test(m.label) ? 'the ' : ''}${m.label}${i ? '' : year}. ${m.cue[0].toUpperCase()}${m.cue.slice(1)}.`);
        const eraRule = `Technology, money, manners, laws, medicine, attitudes and the words for things stay true to it. ${V5 ? 'Talk' : 'Talk sounds lived-in rather than stiff, but it'} belongs to that time, with its manners, formality, words and ways of putting things, so nobody sounds like they're from a later time; each person sounds like their own upbringing, schooling and work in that time: an educated professional talks like one. The period is not an accent, so nobody slips into rural, Southern, Western or folksy talk unless the card makes them from there, and then lightly. Modern labels in these notes are shorthand: show them through period words and behaviour. Nobody knows what hasn't happened yet${yearNow ? ` by ${pt(String(yearNow))}` : ''}: famous people, songs, films, news, slang and prices are only as they were at that point, never what they became later${NEWN ? `. How much attention something gets depends on the moment: people explain what the listener doesn't know, or what they love talking about, and they don't lecture on what's ordinary to both of them, such as a singer on the radio, a famous name, the news or their own work. What is ordinary to them is mentioned the way people of that time would mention it.` : ', so check a reference to someone real against the date before using it.'}`;
        if (split) { fx.push('', ...eraLines, eraRule, ...(locales.length ? [LOCALE_MARK] : [])); if (lensLines.length && !NEWN) out.push('', ...lensLines); }
        else out.push('', ...eraLines, ...(NEWN ? [] : lensLines), eraRule, ...(locales.length ? [LOCALE_MARK] : []));
    }
    const plotRows = followOn ? plot.filter(m => m.id !== 'dead_dove') : plot;
    if (plotRows.length || storyExtra.length) out.push('', 'The story:', ...listLines(storyState, plotRows, U), ...storyExtra, '',
        `These decide what happens, the pace and the consequences, led by the strongest.${plotPeak >= 91 ? ' An overwhelming one is never far from the surface.' : ''}`,
        ...(darkStoryPeak >= 81 ? [`Serious injury, murder, lasting terror and bad endings are on the table.${darkStoryPeak === 100 ? ' It is always in play: whenever the scene gives it room it pushes hard, as far as the harshest one that fits.' : ''}`] : []));
    // Opus 5.5 tones a dark scene down rather than refusing it, and it follows instructions that name
    // the exact behaviour to avoid, so the dodges are listed one by one, in plain story terms.
    if (followOn) out.push('',
        `${deadDoveStrength ? 'Dead dove: every dark tag is meant literally. ' : ''}When the scene heads somewhere dark, it goes there, without ${DODGES}. A reply that ends mid-act picks up there next time.${story.some(m => m.id === 'fade_to_black') ? ' Fade to black still covers sex.' : ''}${followPeak === 100 ? ' The darkest active tag sets how far things go, and nothing pulls back from it.' : ''}`);
    // The story dials (engine/dials.js): one paragraph for how wild it runs, what can go wrong, who drives it and how
    // it ends, and the first dial's chance of a wildcard (picked here, so it's actually random) out of 100 replies.
    const runs = storyState?.enabled ? dialParagraph(storyState, n, u, { v5: V5, atOdds: extras.atOdds !== false }) : '';
    if (runs) out.push('', runs);
    // Arcs (engine/arcs.js): where the running arc stands, and lines left by arcs that landed; built in app/note.js.
    if (extras.arcLines?.length) out.push('', ...extras.arcLines);
    // 3.1: clocks, turning points, echoes and a payoff (app/story-threads.js), and their standing rules for the guide.
    if (extras.threads?.length) under.push('', ...extras.threads);
    if (extras.threadRules?.length) (split ? fx : out).push('', ...extras.threadRules);
    const wildAt = storyState?.enabled ? DIAL_WILD[stepOf(storyState, 'turns')] : 0;
    // 4.3.0: no wildcard after a run of danger or while Hold normal life is on (app/model.js seedGate).
    // 4.4.0: app/note.js picks the wildcard (one intervention a reply) and passes it in; '' means none this reply.
    const wild = typeof extras.wild === 'string' ? extras.wild : wildAt && !extras.noSeeds ? wildcardOf(wildAt, extras.seed) : '';
    if (wild) fore.push(...(NEWN ? [] : ['']), `Wildcard for this reply: ${wild}. Grow it from something already in the scene so it makes sense looking back.`);
    // Follow-through: the player asked for harm and decline to land, so say so plainly and early enough to steer planning.
    const stakesPeak = peakOf(stakes);
    // No saying it twice. The follow-through paragraph above already spells out its own settings, so
    // their rows keep the name and strength only, and the "stakes are real" paragraph waits for a setting that
    // is actually about harm and loss.
    const DRIVE = new Set(['follow_through', 'no_fade_out', 'full_strength', 'no_check_ins']);
    // With follow-through on, its own paragraph already says what these mean, so they aren't listed again.
    const listedStakes = followOn ? stakes.filter(m => !DRIVE.has(m.id)) : stakes, stakeRows = listLines(storyState, listedStakes, U);
    // 5: stakes are settings, so they go in the guide once; "Stakes are real" only when a harm or decline stake is on.
    const HARM = new Set(['no_rescues', 'decline_in_stages', 'let_it_get_worse', 'permanent_loss', 'villain_wins']);
    const stakeTo = V5 ? guide : (...l) => out.push(...l);
    if (listedStakes.length && (listedStakes.every(m => DRIVE.has(m.id)) || (V5 && !listedStakes.some(m => HARM.has(m.id))))) stakeTo('', ...stakeRows);
    else if (listedStakes.length) stakeTo('', ...stakeRows, '',
        `Stakes are real: harm, illness, loss and failure land for anyone, and what's going badly keeps going badly until the story changes it${followOn ? '' : ', with no rescue by coincidence or sudden recovery'}.${stakesPeak >= 81 ? ' Death and permanent loss are real outcomes.' : ''}${stakesPeak === 100 ? ' Follow the worst outcome that fits.' : ''}`);
    const coarse = (storyState?.moods?.prose_vulgar ?? 0) >= 41 ? 'vulgar' : (storyState?.moods?.prose_swearing ?? 0) >= 41 ? 'swear' : '';
    const view = viewpointLines(views, n, u, storyState?.moods, coarse);
    if (view.guide.length) guide('', ...view.guide);
    const plainStyles = styles.filter(m => !isAuthor(m)), authors = styles.filter(isAuthor);
    const smutStyles = V5 ? plainStyles.filter(m => m.category === 'smut_style') : [], textureStyles = V5 ? plainStyles.filter(m => m.category !== 'smut_style') : plainStyles;
    if (V5 && textureStyles.length) guide('', `How it's written:`, ...listLines(storyState, textureStyles, U), `These add texture where the scene has room for it.`);
    else if (textureStyles.length) guide('', `How it's written:`, ...listLines(storyState, textureStyles, U), `These set the voice of the whole reply, first line to last.${stylePeak >= 91 ? ' An overwhelming one shapes every sentence.' : ''}`);
    if (smutStyles.length) guide('', `In intimate scenes:`, ...listLines(storyState, smutStyles, U), `These shape intimate scenes, and only those.`);
    const turn0 = authorTurn(authors, storyState?.moods ?? {}, V5 && extras.lead ? extras.lead.seed * LEAD_SPAN : seed);
    const turn = turn0 && V5 && extras.lead ? { ...turn0, changed: extras.lead.fresh && extras.lead.seed > 0 } : turn0;
    if (authors.length) guide('', ...authorLines(authors, storyState.moods, storyState.authorRole ?? {}, locales[0], turn, story.some(m => ['prose_no_similes', 'prose_unmannered'].includes(m.id))),
        `${V5 ? 'Authors set the voice.' : `Authors set the voice and outrank the other writing styles${rules.length ? '; the prose rules at the end outrank the authors, so carry the voice through word choice, rhythm and what the narration notices' : ''}.`} Their notes are technique only: nothing from their plots, characters or settings. Nobody in the story names them or their books unless that person would really know them in their time and place.${story.some(m => m.id === 'prose_no_similes') ? ' The player turned comparisons off, so take each author\u2019s rhythm, eye and attitude and write every image as the literal thing, with no like, as if or as though.' : ''}${authors.some(m => storyState.authorRole?.[m.id]) ? ' A narration author shapes everything outside quotation marks; a dialogue author shapes how people sound aloud, while their era and class stay their own.' : ''}`);
    if (styles.length) guide('', V5 ? `In dialogue, use contractions the way people talk.` : `Use contractions the way people talk, in narration and dialogue.`);
    // 5: one precedence ladder, then the player's prose examples, then each person's full voice sample set (the more
    // specific thing closer to the reply), all in the cached guide so none of it scrolls away in a long roleplay.
    if (V5) {
        const prose = proseExamples(extras.proseExamples ?? []);
        guide('', LADDER5(prose.length > 0));
        if (prose.length) guide('', ...prose);
        const own = cleanVoice(state?.voice, state?.speechLines).map(voiceText).filter(Boolean);
        if (own.length) guide('', ...voiceSet(pa(n), own));
    }
    // With the guide split off, a short line here keeps the voice in force right before the reply.
    const voiceNames = styles.filter(m => storyState.moods[m.id] >= 41 && !darkRow(m)).sort((a, b) => storyState.moods[b.id] - storyState.moods[a.id]).slice(0, 4)
        .map(m => `${m.label.replace(/ \(.*\)$/, '')}${storyState.authorRole?.[m.id] ? ` for ${storyState.authorRole[m.id]}` : ''}`);
    if (!turn && split && styles.length && (voiceNames.length || !styles.some(m => darkRow(m) && storyState.moods[m.id] >= 41))) out.push('', `Write in the voice set in the guide${voiceNames.length ? ` (${voiceNames.join(', ')})` : ''}, first line to last.${V5 ? narratorOnly(styles, storyState) : ''}`);
    // The highest settings get named again at the end, where they carry the most weight.
    // 3.14: not a feeling the hidden-line ask is telling to come down because it has run high for many replies.
    const longHigh = new Set(extras.lingering ?? []);
    // 3.8.3: Mind settings, and real traits under an act, are standing and hidden, so they never go in "land hard".
    const top = [[state, mine, n, N], [player?.state, theirs, `${u}, as ${n} reads it`, U], ...castSets.map(([st, list, nm]) => [st, list, pt(shortName(nm)), nm]), [storyState, story.filter(m => m.category !== 'craft' && !darkRow(m) && !styles.includes(m)), 'the story', N]]
        .map(([st, list, who, subject]) => [list.filter(m => st.moods[m.id] >= 81 && sectionOf(m) !== 'psyche' && !(m.kind === 'trait' && st.mask?.ids?.length) && !(st === state && longHigh.has(m.label.split('/')[0].trim().toLowerCase()))).map(m => `${moodName(m, subject === U ? N : U, st.moods[m.id], st, { ...people, subject }).split(':')[0]} (${tierWord(st.moods[m.id])})`), who])
        .filter(([items]) => items.length).map(([items, who]) => `${who}: ${items.join(', ')}`);
    for (const { name: subject, target, relation, tags } of relationships) {
        const high = tags.filter(tag => relation.moods[tag.id] >= 81).map(tag => `${pt(relationshipText(tag, relation.moods[tag.id], shortName(target), shortName(subject))).split(':')[0]} (${tierWord(relation.moods[tag.id])})`);
        if (high.length) top.push(`${pt(shortName(subject))} toward ${pt(shortName(target))}: ${high.join(', ')}`);
    }
    for (const pair of pairs) {
        const high = pair.tags.filter(tag => pair.moods[tag.id] >= 81).map(tag => `${pt(relationshipText(tag, pair.moods[tag.id], '')).split(':')[0]} (${tierWord(pair.moods[tag.id])})`);
        if (high.length) top.push(`${pt(shortName(pair.names[0]))} and ${pt(shortName(pair.names[1]))}: ${high.join(', ')}`);
    }
    // Wants, turn-ons, personality types and memories count toward the top list too.
    for (const [st, who] of [[state, n], [player?.state, `${u}, as ${n} reads it`], [storyState, 'the story'], ...cast.map(p => [p.state, pt(shortName(p.name))])]) {
        if (!st?.enabled) continue;
        const high = [
            ...liveWants(st).filter(w => w.value >= 81).map(w => `${w.kind}: ${pt(w.text)} (${tierWord(w.value)})`),
            ...sentPrefs(st, st === state ? signs?.char : st === player?.state ? signs?.user : null, st === state ? lit?.turns : null, st === player?.state ? 'player' : 'char').filter(([, v]) => Math.abs(v) >= 81).map(([id, v]) => `turn-${v > 0 ? 'on' : 'off'}: ${pt(TURN_BY_ID[id].noun ?? TURN_BY_ID[id].prompt)} (${tierWord(Math.abs(v))})`),
            ...(st === storyState ? [] : activePersonalities(st).filter(p => p.strength >= 81).map(p => `${personalityCue(p).split(':')[0]} (${tierWord(p.strength)})`)),
        ];
        if (!high.length) continue;
        const at = top.findIndex(line => line.startsWith(`${who}: `));
        if (at >= 0) top[at] += `, ${high.join(', ')}`; else top.push(`${who}: ${high.join(', ')}`);
    }
    // 3.6.8: memories are no longer named again here; they're in the relationships block already.
    // Aftermath and contagion (engine/echoes.js): what a feeling leaves behind, and what rubs off.
    if (extras.echoes?.length) under.push('', ...extras.echoes.map(l => ROT.echoes + l));
    // 4.11.0 New note: what was already done lately is never left out to save tokens (it's what stops the piling on).
    if (NEWN && extras.v5under?.length) secU.push('', ...extras.v5under);
    if (NEWN && extras.done) secU.push('', extras.done);
    if (extras.swiped) fore.push(...(NEWN ? [] : ['']), extras.swiped);
    if (split) { if (boardLines.fixed?.length) fx.push('', ...boardLines.fixed); if (weaveLines.length) fx.push('', ...weaveLines); }
    if (boardLines.length) out.push('', ...boardLines);
    const hiddenAsks = V5 && split ? (weaveLines.live ?? []) : [];
    if (!hiddenAsks.length && (split ? weaveLines.live?.length : weaveLines.length)) out.push('', ...(split ? weaveLines.live : weaveLines));
    // 4.11.0 New note: no "land hard" list; it says the strongest feelings a second time, as an order.
    if (top.length && !NEWN) out.push('', `Strongest right now, so these land hard: ${top.join('; ')}.${top.length > 1 || top[0].includes(',') ? ' They hit at once and change each other.' : ''}`);
    if (extras.blendPlan !== false && !V5) out.push('',
        ROT.plan + `Before writing, settle ${n}'s moment from these notes: what ${n} wants from ${u} right now, what ${n} is keeping back, and what stands in the way. What ${n} says and does is aimed at that want, and the strongest settings shape how, several at once in the same actions and lines.`);
    const writeAt = out.length;
    out.push('', `Weave it all into the same moments; when two pull different ways, ${V5 ? 'both can be true in the same moment' : 'write both'}.${V5 ? timeLine(extras.pace, storyState?.enabled ? stepOf(storyState, 'time') : 1) : state.sceneBreathing !== false ? paceLine(extras.pace) : ''} End the story mid-moment on ${rules.some(m => m.id === 'prose_no_fragments') ? 'an action or a line inside a full paragraph' : 'an action, a line or an image'}, as plain as the lines before it, not a summary of feelings or a closing zinger, and never mention these notes in it.`);
    // Dark, crude and explicit settings, named once more near the end so they land as instructions (1.97).
    const darkOn = story.filter(m => darkRow(m) && storyState.moods[m.id] >= 41).sort((a, b) => storyState.moods[b.id] - storyState.moods[a.id]).slice(0, 8);
    // 5: only rows this scene can hold right now (intimate ones in intimate scenes, violent ones in danger); stakes and
    // story pressure are said once elsewhere.
    const VIOLENT = new Set(['gore', 'guro', 'visceral', 'grotesque', 'killer_pov', 'prose_flat_atrocity']);
    const holdable = m => !['stakes', 'dark_plot'].includes(m.category) && !DARK_STORY_IDS.has(m.id) && (m.category === 'smut_style' || ['explicit', 'grotesque_smut', 'dark_intimate_style'].includes(m.id) ? gate.intimate : m.category === 'combat_style' || VIOLENT.has(m.id) ? (INV.danger || gate.intimate) : true);
    const darkNow = V5 ? darkOn.filter(holdable) : darkOn;
    if (darkNow.length) out.push('', `On the page${V5 ? '' : ' wherever the scene allows'}: ${darkNow.map(m => `${lowerLabel(m.label)} (${tierWord(storyState.moods[m.id])})`).join(', ')}. The player chose these, so write them at their strength, plainly, without toning down, cutting away or adding a lesson.`);
    // The lead author, close to the reply where it weighs most. Earlier replies in another voice pull hardest in a
    // long chat, so a change of lead says to drop them.
    const voiceAll = cleanVoice(state?.voice, state?.speechLines);
    const talksSet = Boolean(String(state?.speech ?? '').trim() || voiceAll.length);
    if (turn) { const nm = m => m.label.replace(/ \(.*\)$/, ''), role = m => storyState.authorRole?.[m.id] ? ` (${storyState.authorRole[m.id]})` : '';
        if (V5) {
            // A dialogue-only author never leads the narration: the lead's turn goes to how people talk, and the
            // narration follows the first author who writes it.
            const role_ = m => storyState.authorRole?.[m.id] ?? '', pool = [turn.lead, ...turn.touches, ...authors];
            const lead = role_(turn.lead) === 'dialogue' ? pool.find(m => role_(m) !== 'dialogue') ?? null : turn.lead;
            const talker = role_(turn.lead) === 'dialogue' ? turn.lead : role_(turn.lead) === 'narration' ? turn.touches.find(m => role_(m) === 'dialogue') : null;
            const touches = turn.touches.filter(m => m !== lead && m !== talker && role_(m) !== 'dialogue');
            if (lead) out.push('', `Voice: ${turn.changed ? 'from here, ' : ''}${nm(lead)} leads: the rhythm, word choice and what the narration notices${talker || role_(lead) === 'narration' ? '' : ', and how people talk'}${touches.length ? `, with touches of ${touches.map(m => nm(m)).join(' and ')}` : ''}.${role_(lead) === 'narration' ? ` ${nm(lead)} writes only the narration: what people say aloud never takes on its style.` : ''}${talker ? ` People's talk sounds the way ${nm(talker)} writes it, each person in their own voice.` : ''}`);
            else if (talker) out.push('', `Voice: ${turn.changed ? 'from here, ' : ''}people's talk sounds the way ${nm(talker)} writes it, each person in their own voice.`);
        }
        else out.push('', `Voice for this reply: write it the way ${nm(turn.lead)}${role(turn.lead)} would, so most sentences take that author's rhythm, word choice, ${talksSet ? `dialogue (except ${n}'s, which follows how ${n} talks below)` : 'dialogue'} and what the narration notices, with touches of ${turn.touches.map(m => nm(m) + role(m)).join(' and ')}.${turn.changed ? ` The lead changes with this reply: earlier replies were written in another voice, so leave their rhythm, sentence shapes and habits behind and switch fully now.` : ' Earlier replies are no model for the voice; this author is.'}`); }
    // 4.11.0 New note: the three parts go after who's who, before the story settings and the writing.
    if (NEWN) {
        const parts = [];
        const secS1 = secS.filter(l => String(l ?? '').replace(/\u2063[a-z]+\u2063/g, '').replace(/^[-\s]+/, '').trim());
        if (secS1.length) parts.push('', `Settled, already true and ordinary to them:`, ...secS1.map(bullet));
        if (secU.length) parts.push('', `Underneath, context rather than things to show:`, ...secU.filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== '')));
        parts.push('', secF.length ? `Foreground, this reply:` : `Foreground, this reply: nothing from these notes; the player's message and the scene lead.`, ...secF.map(bullet));
        out.splice(anchor, 0, ...parts);
        // 5: the writing settings get their own header, so nothing after Foreground reads as what happens this reply.
        if (V5) out.splice(writeAt + parts.length, 0, '', 'How this reply is written:');
    }
    const rulesAt = out.length;
    if (view.last) out.push('', view.last);
    // 3.13.5: How much they talk, from the player; outranks the authors' dialogue amounts and the sample lines' length.
    const talk = storyState?.enabled ? talkLine(storyState, n) : ''; if (talk) out.push('', talk);
    // Last, closest to the reply: the prose rules as full sentences, firm ones apart from lighter ones.
    const firm = rules.filter(m => storyState.moods[m.id] >= 61), light = rules.filter(m => storyState.moods[m.id] < 61), house = extras.houseStyle !== false;
    // 2.0.44: how the character talks (profile box), close to the reply: example dialogue sits at the top of a long
    // chat and fades, so this keeps the voice in force. It's a voice to write from, never lines to repeat.
    const speech = String(state?.speech ?? '').trim();
    // 2.3.0: the player's own description outranks any author for this person's dialogue, and the example lines set
    // the length too (Opus 5.5 kept the vocabulary but wrote paragraph-long speeches), measured from all the lines.
    // 3.10.0: each line can belong to a mood, a mood group or any mood; up to two that fit how they feel now go out.
    // Under an act, feelings kept hidden don't pick lines, and the Hiding & showing feelings (the face put on) lead.
    const masked = (state?.mask?.ids ?? []).length > 0 && !['crack', 'drop', 'off'].includes(ACT.mode), aim = AIMS.get(state) ?? {};
    const shownNow = Object.entries(state?.moods ?? {}).filter(([id, v]) => v > 0 && BY_ID[id] && analysed(BY_ID[id]) && BY_ID[id].kind === 'mood' && (aim[id] !== 'hidden' || !masked))
        .sort((a, b) => (masked ? (BY_ID[b[0]].category === 'masks') - (BY_ID[a[0]].category === 'masks') : 0) || b[1] - a[1]);
    const voicePick = pickVoice(voiceAll, shownNow, replyNo, V5 ? 1 : 2), sample = voicePick.picked.map(voiceText);
    const allText = voiceAll.map(voiceText).filter(Boolean);
    // 3.13.4: the middle length, so one long lecture among the samples doesn't make every line long.
    const lens = allText.map(l => l.split(/\s+/).length).sort((a, b) => a - b), words = lens.length ? lens[Math.floor(lens.length / 2)] : 0;
    if (V5 && (extras.proseNow ?? []).length) out.push('', ...proseExamples(extras.proseNow));
    if (V5 && (speech || sample.length)) out.push('', [speech ? `How ${n} talks, from the player: ${pt(speech).replace(/\n+/g, ' ')}` : '', voiceNote5(n, sample)].filter(Boolean).join(' '));
    else if (speech || allText.length) out.push('', `How ${n} talks, from the player. This decides every line ${n} says, in every scene, bed included, and outranks any author, the period, the setting's dialect and any earlier reply.${speech ? ` ${pt(speech).replace(/\n+/g, ' ')}` : ''}${sample.length ? ` ${voicePick.why ? `How ${n} sounds in this mood (${voicePick.why})` : `Lines in this voice`}, for the sound, length and vocabulary only and never to reuse: ${sample.map(l => `\u201c${pt(l)}\u201d`).join(' ')}` : ''}${words ? ` These show how much ${n} usually says at once (about ${words} words); ${n} says that much in the samples' own register, vocabulary and grammar, with the small words people use when talking left in: casual forms and slang only where the samples use them, and no dialect or turns of phrase they don't show, so a line is never squeezed down to fit or polished into a quotable one, unless How much ${n} talks says otherwise, and it runs as long as it needs when ${n} is teaching, explaining, telling a story or making a speech.` : ''} Where a moment calls for something ${sample.length || words ? 'the samples don\u2019t show' : 'this doesn\u2019t cover'} (fear, grief, fury, desire, talking up to a boss or down to a child), work out how ${n} would sound from ${n}\u2019s background, schooling, work, intelligence, era and company, in the same voice. Every line ${n} says is new wording in this voice.`);
    const voices = rules.some(m => m.id === 'prose_bed_talk') ? bedVoice(state, n) : '';
    const cueOf = m => m.id === 'prose_bed_talk' && voices ? `${m.cue} ${voices}` : m.cue;
    // 3.7.0: with the house style on (the default), the rows go as one short paragraph, and a row's full rule only
    // when its habit turned up in the last replies (quoted) or, for rows text can't show, by rotation.
    if (house && rules.length) out.push('', ...houseStyleLines(rules, extras.craftHits ?? new Map(), replyNo, cueOf, m => storyState.moods[m.id] ?? 0, extras.habitBudget ?? 4, { v5: V5 }).flatMap((l, i) => i ? ['', l] : [l]));
    else {
        if (firm.length) out.push('', `The player's prose rules, for every paragraph and inside any voice above (earlier replies may break them; don't copy them). ${firm.map(cueOf).join(' ')}`);
        if (light.length) out.push('', `${firm.length ? 'The player also likes these' : 'The player likes these'}, where they fit the moment. ${light.map(cueOf).join(' ')}`);
    }
    // 3.4.2: rows like Dialogue like people, Trust the reader and Leave it unresolved, and the Restraint meter, led
    // Opus 5.5 to narrate the character choosing not to speak (mouth opens, shuts again; doesn't think about it now)
    // in reply after reply. Holding something back should simply leave it out.
    // 5.1.13: on 5 this line had been dropped with the other repeated talk lines (prompt health, Dec 7), and replies
    // started opening with paragraphs of narration and backstory before anyone spoke. Back, once, with the backstory rule.
    if (V5) out.push('', `When ${n} has something to say, ${n} says it, in ${n}'s own way, and the narration goes straight to what people say and do. What is underneath and what came before turn up in passing inside that; the reply never opens with a long stretch of backstory or reflection.`);
    if ((firm.length || light.length) && !V5) out.push('', `When ${n} has something to say, ${n} says it, in ${n}'s own way. Anything ${n} keeps back simply stays out of the reply: the narration goes straight to what ${n} does say and do, without showing ${n} deciding not to speak, starting to speak and stopping, or putting a thought off for later.`);
    // 3.5.5: Opus planned to hand her a small win ("so she gets one thing he misses") after Mark outdid her.
    // 3.5.6: on Whose side the odds are on \u203a Yours, that dial's own line says how it leans instead.
    if ((firm.length || light.length) && !(storyState?.enabled && stepOf(storyState, 'odds') === 0)) out.push(`When someone is better at something, that gap stands: ${u} gets the moments ${u}\u2019s own choices, nature and luck bring, and the story never adds one to even things out.`);
    const checked = house ? rules.length > 0 : firm.length > 0;
    // 3.7.1: with the house style on, the caught quotes do the checking; a blanket self-check line is the kind of
    // anxious extra Anthropic's Opus 5.5 guide says to drop.
    if (!house && (checked || breaker.length)) out.push('', `Check each sentence against ${checked ? (house ? 'the house style' : 'these rules') : ''}${checked && breaker.length ? ' and ' : ''}${breaker.length ? 'the habits below' : ''} and rewrite any that slips.`);
    // The pattern breaker goes last of the writing notes (1.97), next to the reply, like a ban in an author's note.
    if (breaker.length) out.push('', ...breaker);
    // 3.13.8: the caught habits as concrete edits, last of all the writing notes.
    const folksy = extras.folksy?.length ? { name: n, words: extras.folksy } : null;
    const lastStep = house ? draftCheck(rules, extras.craftHits ?? new Map(), locales[0] === 'us' ? extras.british ?? [] : [], folksy) : '';
    if (lastStep) out.push('', lastStep);
    else if (folksy) out.push('', `${folksyFix(folksy)}.`.replace(/^./, c => c.toUpperCase()));
    // The hidden line goes last of all (1.96.2): the prose rules and the line about ending the story sit just above it,
    // and with the note split its full format is far up in the guide, so Opus 5.5 was ending on the story and leaving it out.
    if (hiddenAsks.length) out.push('', 'For the hidden line:', ...hiddenAsks);
    const lineAt = out.length;
    if (weaveOn) out.push('', `After the story's last line and a blank line, every reply ends with the hidden line: <!-- weave: \u2026 --> in the shape ${split ? 'the guide' : 'above'} sets out, or <!-- weave: none -->. It goes at the very end of the reply text, where the player's tracker reads it.${extras.continuing ? ' This reply is being continued from where it stopped, and the part already written has reported its own changes, so this hidden line holds only what changes in the new part.' : ''}`);
    // 2.2.1: the Adult tick, said last of all, after the hidden line, so it's the final thing before the reply. Replies
    // were cutting off when someone's child came up near an intimate scene; this states plainly who the adults are
    // and that anyone under 18 is never part of anything romantic or sexual.
    const grown = [[n, state], [u, player?.state]].filter(([, st]) => st && isAdult(st)).map(([who, st]) => cleanAge(st.age) ? `${who} is ${cleanAge(st.age)}` : `${who} is an adult`);
    if (grown.length) out.push('', `${grown.join(' and ')}: ${grown.length > 1 ? 'both adults' : 'an adult'}, and every romantic or sexual moment in this story is between adults. Their quirks, playful or soft sides and any age gap between them are those of grown adults. Anyone under 18 who comes up in the story is never part of anything romantic or sexual.`);
    // An American lead respells the whole note, so its own British spelling can't pull the reply that way.
    const dialect = [LOCALE_RULES[locales[0]], ...locales.slice(1).map(l => LOCALE_SPEAKERS[l])].join(' ');
    const finish = lines => { let text = lines.join('\n'); if (locales[0] === 'us') text = toAmerican(text); return text.replace(LOCALE_MARK, dialect); };
    const fixed = split && fx.length ? `<moodweaver_guide focus_character="${pa(N)}">\nMoodweaver's notes come with each of the player's messages. The card is the base; the notes say what's true right now and win where they differ.\n\n${finish(fx).replace(/^\n+/, '')}\n</moodweaver_guide>` : '';
    // Notes placed before the player's message keep a short tail after it: the hidden-line reminder (it went missing
    // when nothing came after the story), and with 'rules' also the point of view, prose rules and pattern breaker.
    const cut = order === 'after' ? out.length : order === 'rules' ? rulesAt : lineAt;
    const head = out.slice(0, cut), tail = out.slice(cut).join('\n').trim() ? out.slice(cut) : [];
    return { prompt: `<moodweaver focus_character="${pa(N)}">\n${finish(head)}\n</moodweaver>`, tail: tail.length ? `<moodweaver_reminder>\n${finish(tail).replace(/^\n+/, '')}\n</moodweaver_reminder>` : '', fixed };
}
// Point of view and tense, as full instructions (Story \u203a Point of view & tense). One narrator and one tense at a
// time (ONE_OF in catalogue/story.js); if an old chat has two on, the strongest wins. Second person goes with any
// narrator. The full wording goes with the guide; a one-line reminder goes last, next to the prose rules, because
// earlier replies in another point of view pull hard and the end of the note carries the most weight.
const NARRATORS = ['pov_close_third', 'pov_close_third_coloured', 'pov_first', 'pov_omniscient', 'pov_outside'], TENSES = ['present_tense', 'pov_past_tense'], GAZES = ['gaze_artful', 'gaze_leering'];
export function viewpointLines(views, n, u, moods = {}, coarse = '') {
    const on = id => views.some(m => m.id === id), pick = ids => ids.filter(on).sort((a, b) => (moods[b] ?? 0) - (moods[a] ?? 0))[0] ?? '';
    const narrator = pick(NARRATORS), tense = pick(TENSES), you = on('second_person'), gaze = pick(GAZES);
    if (!narrator && !tense && !you && !gaze) return { guide: [], last: '' };
    const them = you ? `${u} (written as "you")` : u;
    const youLine = you ? `The narration calls ${u} "you"; ${narrator === 'pov_first' ? `${n} is "I" and ` : ''}everyone else goes by name or pronoun.`
        : ['pov_first', 'pov_close_third', 'pov_close_third_coloured'].includes(narrator) ? `${u} is called by name or pronoun, never "you".` : '';
    // 2.0 brief: Opus knows what each viewpoint is, so each says only what it would otherwise get wrong. The coloured
    // one keeps its firm line (standard grammar, never the accent), the thing she disliked most.
    const closed = `Other minds stay closed, ${them} included.`;
    const NARRATE = {
        pov_close_third: `Close third on ${n} throughout: only what ${n} perceives and knows, in clear standard prose, with ${n}'s slang kept to speech. ${closed}`,
        pov_close_third_coloured: `Close third on ${n} throughout: only what ${n} perceives and knows, in standard grammar and never ${n}'s accent, with ${n}'s attitude showing a touch or two a paragraph in word choice and in what ${n} judges or keeps noticing. ${closed}`,
        pov_first: `First person as ${n} throughout, in ${n}'s own voice: only what ${n} perceives and believes, biased where ${n} is, with no tidy self-analysis.`,
        pov_omniscient: `Omniscient third: the narration can enter any mind, switching only at a paragraph break, except ${u}'s, which is the player's.`,
        pov_outside: `Third person from outside, camera-eye: only what's seen and heard, nobody's thoughts.`,
    };
    const inside = ['pov_close_third', 'pov_close_third_coloured', 'pov_first'].includes(narrator) || !narrator;
    const eye = inside ? `${n}'s eye` : `The narration's eye (${n}'s when the scene is with ${n})`;
    const GAZE = {
        gaze_artful: `${eye} studies ${u}, and anyone else ${n} wants, closely and admiringly, noticing exact detail (skin, hands, light, the fabric on them) and coming back to it. Never crude.`,
        gaze_leering: `${eye} goes to ${u}'s body before the face, and to anyone ${n} fancies, sizing them up in ${n}'s own crude, possessive terms, in everyday scenes too, without the narration judging it.`,
    };
    const TENSE = { present_tense: `Present tense, with past only for memories.`, pov_past_tense: `Simple past tense.` };
    // Vulgar or Swearing (1.97): the narrator rules keep slang in speech, which would quietly cancel Vulgar.
    const COARSE = { vulgar: `Vulgar reaches the narration too: crude words and obscene thoughts, as freely as the viewpoint would.`,
        swear: `The narration swears where the viewpoint would.` };
    const guide = [`Point of view, for every sentence and inside any author's voice: ${[NARRATE[narrator], narrator && COARSE[coarse], youLine, TENSE[tense], GAZE[gaze]].filter(Boolean).join(' ')}`];
    const NAME = { pov_close_third: `close third on ${n}`, pov_close_third_coloured: `close third on ${n}, standard grammar, ${n}'s attitude a touch or two a paragraph`, pov_first: `first person as ${n}`, pov_omniscient: 'omniscient third person', pov_outside: 'third person from outside, nobody\'s thoughts' };
    const parts = [NAME[narrator], you ? `${u} as "you"` : '', tense === 'present_tense' ? 'present tense' : tense ? 'past tense' : '', gaze === 'gaze_artful' ? `an artful male gaze on ${u}` : gaze ? `a leering male gaze on ${u}` : ''].filter(Boolean);
    const last = `Point of view: ${parts.join(', ')}, first sentence to last, even where earlier replies differ.`;
    return { guide, last };
}

// 3.0: the budget composer. Lines that can take turns carry an invisible mark of their kind while the note is built.
// Over the target (and with "Keep to my target" on), whole marked lines are left out, never part of a line, at most
// half of them a reply and a different half each time (by the reply count), so every switched-on setting still gets
// through. Kinds the player marks as always are never left out. Everything else is always sent.
const MARK = '\u2063';
export const ROTATE_KINDS = [['period', 'Period lines'], ['combos', 'Turn-on combos'], ['echoes', 'Aftermath and contagion'], ['noticed', 'Height, size and age gap'], ['craving', 'Cravings'], ['plan', 'Plan before writing'], ['tastes', 'Tastes']];
// 3.4.0: on by default in Settings \u203a What is sent \u203a Take turns (cycling): these go every other reply.
export const CYCLE_DEFAULT = ['period', 'noticed', 'plan', 'tastes'];
const ROT = Object.fromEntries(ROTATE_KINDS.map(([k]) => [k, `${MARK}${k}${MARK}`]));
export const rotating = (kind, line) => line ? `${ROT[kind] ?? ''}${line}` : '';
const unmark = t => String(t ?? '').replace(new RegExp(`${MARK}[a-z]+${MARK}`, 'g'), '');
const mix = (k, i, seed) => (Math.imul((seed + 1) * 31 + i * 7 + k.length * 13, 0x9E3779B9) >>> 0) % 1000;
async function trimToTarget(prompt, over, countTokens, seed = 0, always = []) {
    const lines = prompt.split('\n'), marked = lines.map((l, i) => { const m = l.match(new RegExp(`^${MARK}([a-z]+)${MARK}`)); return m && !always.includes(m[1]) ? { i, k: m[1] } : null; }).filter(Boolean);
    const order = marked.sort((a, b) => mix(a.k, a.i, seed) - mix(b.k, b.i, seed)).slice(0, Math.ceil(marked.length / 2)), cut = new Set(), kinds = new Set();
    let saved = 0;
    for (const x of order) { if (saved >= over) break; saved += await countTokens(lines[x.i]); cut.add(x.i); kinds.add(x.k); }
    return { text: lines.filter((_, i) => !cut.has(i)).join('\n').replace(/\n{3,}/g, '\n\n'), kinds: [...kinds], saved };
}
export async function budgetPrompt(state, name, budget, countTokens, extras = {}) {
    const all = [...live(state), ...live(extras.player?.state), ...live(extras.story), ...liveCast(extras).flatMap(person => live(person.state).filter(m => m.kind !== 'story'))];
    const made = composePrompt(state, name, extras), fixed = unmark(made.fixed), tail = unmark(made.tail ?? '');
    let prompt = made.prompt, trimmed = [];
    // 3.4.0: cycling. Lines of the kinds the player lets take turns go every other reply, each kind on its own beat
    // so a different few rest each time; recent replies carry them in between. Nothing else is touched.
    const cycle = extras.cycle ?? [];
    const rested = new Set();
    if (cycle.length) { const beat = Number(extras.turn) || Math.floor((Number(extras.seed) || 0) / 2), off = k => [...k].reduce((h, c) => h + c.charCodeAt(0), 0) % 2;
        prompt = prompt.split('\n').filter(l => { const m = l.match(new RegExp(`^${MARK}([a-z]+)${MARK}`)); const keep = !m || !cycle.includes(m[1]) || (beat + off(m[1])) % 2 === 0; if (!keep) rested.add(m[1]); return keep; }).join('\n').replace(/\n{3,}/g, '\n\n'); }
    const count = async t => t ? await countTokens(unmark(t)) : 0;
    let tokens = await count(prompt) + await count(tail);
    const fixedTokens = fixed ? await countTokens(fixed) : 0;
    // With the note split, the target applies to the part sent fresh: the cached guide costs a fraction after the first reply.
    if (extras.trim && tokens > budget) {
        const t = await trimToTarget(prompt, tokens - budget, count, extras.seed ?? 0, extras.always ?? []);
        if (t.kinds.length) { prompt = t.text; trimmed = t.kinds; tokens = await count(prompt) + await count(tail); }
    }
    // A section heading whose lines all rested or were trimmed this reply goes too, so no empty heading is sent.
    prompt = unmark(prompt).replace(/\n?(?:Settled, already true and ordinary to them|Underneath, context rather than things to show):\n(?=\n|$)/g, '');
    return { prompt, tail, fixed, trimmed, rested: [...rested], tokens: tokens + fixedTokens, liveTokens: tokens, fixedTokens, compact: false, overBudget: Math.max(0, tokens - budget), target: budget,
        selectedIds: [...all.map(m => m.id), ...[state, extras.player?.state, ...liveCast(extras).map(p => p.state)].flatMap(activePersonalities).map(p => `${p.system}:${p.type}`), ...relationshipSets(state, String(name ?? '').trim() || 'the character', extras)
            .flatMap(({ name: subject, relation, tags }) => tags.map(tag => `${subject}:${relationshipKey(relation, tag.id)}`))], omittedIds: [], omitted: 0 };
}

// How the player's turn-ons come into the story, by how much the character knows. Exported for tests/pronouns.mjs.
export function turnOnsLine(n, u, { known = false, suspected = false, unknown = false } = {}) {
    // 5: circumstance, not a schedule: no "every few replies" and no turn-off cropping up on cue (Claude never
    // manufactures situations); what he knows he uses as he would.
    if (arguments[2]?.v5) return pronounize(`${u}'s turn-ons and turn-offs are part of ${u}.${known ? ` The ones ${n} knows about, ${n} can use the way ${n} would, on purpose.` : ''}${suspected ? ` The ones ${n} suspects, ${n} may test.` : ''}${unknown ? ` The ones ${n} doesn't know about are a matter of chance: nobody changes to match them, and ${n} only learns them from how ${u} reacts.` : ''}`, n, u);
    return pronounize(`${u}'s turn-ons belong in the story whether or not ${n} knows them, one or two at a time, each given a few replies to build before the next comes in.${known ? ` The ones ${n} knows about, ${n} uses on purpose and knowingly, in character: the right words, timing and touch, teasing with them, holding them back, rewarding with them, and watching what they do to ${u}.` : ''}${suspected ? ` The ones ${n} suspects, ${n} tests quietly and reads ${u}'s reaction.` : ''}${unknown ? ` The ones ${n} doesn't know about still turn up, every few replies, through how ${n} and others already look, sound and act, by chance as far as anyone in the story can tell. Nobody changes to match, and ${n} only learns them from how ${u} reacts.` : ''} Let a turn-off crop up sometimes for friction.`, n, u);
}
