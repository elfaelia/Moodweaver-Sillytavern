// 3.7.0: Cleaner writing as a short house style plus a reacting guard (her pick, 2026-12-04). Every row that's on adds
// a few positive words to one paragraph that goes every reply. A row's full rule goes only when its habit turns up in
// the character's recent replies (engine/patterns.js craftHits, quoted back), or, for rows that can't be read from
// the text, now and then by rotation. Opus 5.5 follows "write like this" better than a wall of bans, and every ban
// names the thing it bans, which kept the shapes in mind.
import { CRAFT_CHECKS } from './patterns.js';

export const CRAFT_SHORT = {
    prose_no_ai_tells: 'every phrase specific to these people and this place',
    prose_no_not_but: 'things said straight out, as what they are',
    prose_no_signposts: 'people saying the thing itself, with details worked into full sentences',
    prose_no_sass: 'plain, meant observations, with humour only from the people in the scene',
    prose_unmannered: 'plain, literal prose in concrete nouns and verbs',
    prose_no_similes: 'everything described as literally what it is, with no like, as if or as though comparisons, even where an author or these notes use one',
    prose_no_pointing_out: 'a visible reaction answered with action',
    prose_no_narrating_player: 'the player\u2019s character exactly as written',
    prose_no_empty_threats: 'threats and promises carried out',
    prose_no_echo: 'an opening on what happens next',
    prose_lead_with_action: 'a first sentence of someone acting or speaking',
    prose_trust_reader: 'meaning left for the player to read',
    prose_no_stock_gestures: 'each person\u2019s own physical habits',
    prose_no_talking_body: 'bodies that simply ache, stiffen or give, with pain shown in what someone does about it',
    prose_no_stock_senses: 'smells and sounds from this exact place',
    prose_no_flourish_words: 'the precise word, standing alone',
    prose_no_fragments: 'full paragraphs of three or more sentences',
    prose_no_beat_lines: 'sentence length that follows what\u2019s happening',
    prose_no_therapy_speak: 'feelings in each person\u2019s own words, era and class',
    prose_real_dialogue: 'talk the way each person really talks, unpolished and in their own register, with the small words left in',
    prose_no_rerun: 'every reply moving on to what comes after',
    prose_no_reflection_breaks: 'events that keep moving',
    prose_feeling_in_action: 'emotion carried by ordinary actions',
    prose_use_whats_there: 'what\u2019s already set up used first',
    prose_dark_plain: 'violence, sex and cruelty in exact nouns and verbs',
    prose_steam_in_character: 'sex that grows out of who these two are',
    prose_bed_talk: 'bed talk in each person\u2019s own voice',
    prose_menace_no_speeches: 'danger that acts and stays brief',
    prose_own_words: 'the story\u2019s own words, never the notes\u2019',
    prose_unexpected: 'the less obvious move that still fits',
    prose_follow_lead: 'the player\u2019s last action exactly as written, followed where it points',
    prose_no_em_dashes: 'commas, full stops and new sentences in place of dashes',
    prose_no_assistant_voice: 'people saying what they want and keeping their reasons to themselves',
    prose_no_applause: 'a line left to stand while the next thing happens',
    prose_speech_in_paragraphs: 'speech inside paragraphs, with the scene around it',
    prose_plan_as_character: 'planning done as the character',
    prose_no_forced_jokes: 'humour only as a real person in that spot would make it',
    prose_whole_people: 'whole people, with their famous habits rare',
    prose_no_kickers: 'paragraphs and replies that end mid-motion, leaving the next word to the player',
    prose_no_waiting_end: 'replies that stop mid-moment on a plain beat, with the scene left open',
    prose_say_less: 'only as much speech as the speaker would bother with',
    prose_one_detail: 'the one detail that matters',
    prose_no_tacked_pairs: 'one exact describing word, built into the sentence',
    prose_easy_flirt: 'offhand flirting that leaves room for an answer',
    prose_people_misread: 'people who guess at each other as well as they can',
    prose_ordinary: 'ordinary life where it would really come up',
    prose_no_parroting: 'answers in people\u2019s own words',
    prose_no_softening: 'no softening for the mood: people as hard as they are, with their own tenderness shown their own way',
    prose_loose_ends: 'fights and feelings left open',
};
// 3.7.1: the short forms go out grouped, each group with one reason, so the paragraph reads as a few principles
// rather than fifty separate rules (instruction-following drops as rule counts climb). Research 2026-12-04.
const HOUSE_GROUPS = [
    ['Narration', ['prose_unmannered', 'prose_no_ai_tells', 'prose_no_not_but', 'prose_no_similes', 'prose_no_flourish_words', 'prose_one_detail', 'prose_no_tacked_pairs', 'prose_no_stock_senses', 'prose_no_em_dashes', 'prose_own_words', 'prose_dark_plain', 'prose_no_sass'], 'plain narration, so the chosen authors and the people set the colour'],
    ['Speech', ['prose_real_dialogue', 'prose_no_assistant_voice', 'prose_say_less', 'prose_no_therapy_speak', 'prose_no_parroting', 'prose_no_signposts', 'prose_easy_flirt', 'prose_no_forced_jokes', 'prose_bed_talk'], 'each person in their own register'],
    ['Feeling', ['prose_feeling_in_action', 'prose_trust_reader', 'prose_no_pointing_out', 'prose_no_applause', 'prose_no_reflection_breaks'], 'the player reads it from what happens'],
    ['Bodies', ['prose_no_stock_gestures', 'prose_no_talking_body'], 'stock moves could belong to anyone'],
    ['Story', ['prose_no_echo', 'prose_lead_with_action', 'prose_follow_lead', 'prose_no_rerun', 'prose_use_whats_there', 'prose_unexpected', 'prose_no_empty_threats', 'prose_menace_no_speeches', 'prose_ordinary', 'prose_loose_ends', 'prose_plan_as_character'], 'the player already knows what they just wrote'],
    ['People', ['prose_whole_people', 'prose_people_misread', 'prose_no_softening', 'prose_no_narrating_player', 'prose_steam_in_character'], 'the player wants them exactly as they are'],
    ['Shape', ['prose_no_fragments', 'prose_no_beat_lines', 'prose_speech_in_paragraphs', 'prose_no_kickers', 'prose_no_waiting_end'], 'a neat closing line reads as performed'],
];
// rules: the Cleaner writing rows on, strongest first. hits: craftHits(). seed: the reply number. cueOf: a row's full
// rule. Returns the paragraphs, in order: the house style, then the rules caught or due this reply.
// opts.v5 (Moodweaver 5, prompt health findings 1, 2 and 10): no speech-naturalness row (speech has one home, in the
// guide), no "stays brief" on danger or "paragraphs" ending mid-motion, and no claim to rank over the authors (the
// guide's one ladder says what decides what).
const V5_SKIP = new Set(['prose_real_dialogue']);
const V5_SHORT = { prose_menace_no_speeches: 'danger that acts', prose_no_kickers: 'replies that end mid-motion, leaving the next word to the player' };
export function houseStyleLines(rules = [], hits = new Map(), seed = 0, cueOf = m => m.cue, strength = () => 0, cap = 6, opts = {}) {
    if (opts.v5) rules = rules.filter(m => !V5_SKIP.has(m.id));
    if (!rules.length) return [];
    const short = id => (opts.v5 && V5_SHORT[id]) || CRAFT_SHORT[id];
    const on = new Set(rules.map(m => m.id).filter(id => CRAFT_SHORT[id]));
    const parts = [];
    for (const [head, ids, why] of HOUSE_GROUPS) {
        const got = ids.filter(id => on.delete(id)).map(short);
        if (got.length) parts.push(`${head}: ${got.join('; ')}${why && got.length > 1 ? `, because ${why}` : ''}.`);
    }
    if (on.size) parts.push(`Also: ${[...on].map(short).join('; ')}.`);
    const out = parts.length ? [`${opts.v5 ? `The player's house style` : `The player's house style, for every paragraph and inside any voice above`} (earlier replies may break it; don't copy them). ${parts.join(' ')}`] : [];
    // Rows with no short form (none today) go in full, as before.
    const full = rules.filter(m => !CRAFT_SHORT[m.id]).map(cueOf);
    // At most six caught rows a reply, the most persistent first, so a messy stretch doesn't flood the note.
    // 3.13.8: rows with an edit in the last step quote their slips there instead, so they aren't quoted twice.
    const said = (m, h) => `${cueOf(m)}${h.quotes.length && !FIX[m.id] ? ` Seen here: ${h.quotes.map(q => `\u201c${q.replace(/^"+|"+$/g, '')}\u201d`).join(', ')}.` : ''}`;
    // 5.1.39: a row the last step already edits (with its quotes) isn't also said here, so a caught habit is named once.
    const edited = opts.v5 ? lastStepIds(rules, hits) : new Set();
    const hit = rules.map(m => [m, hits.get(m.id)]).filter(([m, h]) => h?.recent && !edited.has(m.id)).sort((a, b) => b[1].n - a[1].n).slice(0, Math.max(1, cap));
    const again = hit.filter(([, h]) => h.n >= 3).map(([m, h]) => said(m, h)), caught = hit.filter(([, h]) => h.n < 3).map(([m, h]) => said(m, h));
    // Rows that can't be read from the text come up in full about one reply in four each, on their own beat.
    const blind = rules.filter(m => CRAFT_SHORT[m.id] && !CRAFT_CHECKS[m.id]);
    const due = blind.filter((m, i) => (seed + i) % 4 === 0 || strength(m) >= 91).map(cueOf);
    // 3.8.2: a row at maximum strength sends its full rule every reply, caught or not (similes slipped through
    // "No similes" at full strength while the detector missed them).
    const caughtIds = new Set(hit.map(([m]) => m.id));
    const maxed = rules.filter(m => CRAFT_SHORT[m.id] && CRAFT_CHECKS[m.id] && !caughtIds.has(m.id) && strength(m) >= 91).map(cueOf);
    if (again.length) out.push(`These keep coming back in the last replies, so rewrite every sentence of this kind before it goes out: ${again.join(' ')}`);
    if (caught.length) out.push(`Caught in the last replies, so these apply in full this reply: ${caught.join(' ')}`);
    if (maxed.length) out.push(`At full strength, so these apply in full every reply: ${maxed.join(' ')}`);
    if (full.length || due.length) out.push(`Also this reply: ${[...full, ...due].join(' ')}`);
    return out;
}

// 3.13.8 (her "it shows it's reading them, it just isn't stopping them"): the habits caught anywhere in the last
// fifteen replies, each with the plain edit that removes it, as the very last writing step. Opus 5.5 carries out a
// concrete edit on its draft far more reliably than it avoids a shape it has been warned about, so each one says
// what to do to the sentence, not what to avoid. At most five, most persistent first.
const FIX = {
    prose_no_not_but: 'where a sentence or line says what someone doesn\u2019t do or what something isn\u2019t, and the next says what they do or what it is, delete the first and keep the second',
    prose_no_signposts: 'where a line announces what it\u2019s about to say, delete the announcement and start on the thing itself',
    prose_no_similes: 'where like, as if or as though brings in a comparison, end the sentence on the plain fact before it',
    prose_unmannered: 'where like, as if or as though brings in a comparison, end the sentence on the plain fact before it',
    prose_no_em_dashes: 'turn each dash into a comma, a full stop or and',
    prose_no_talking_body: 'where a body part is given opinions, a vote, a say or complaints, put the plain ache and what the person does about it in its place, or cut it',
    prose_no_fragments: 'join any paragraph of one or two short sentences to the paragraph beside it, without run-ons',
    prose_speech_in_paragraphs: 'move any line of speech standing on its own into the paragraph around it',
    prose_no_beat_lines: 'join any sentence of a few words to the sentence after it, without run-ons',
    prose_no_assistant_voice: 'cut any spoken phrase that explains, checks they understood or announces honesty, and keep what the person actually means',
    prose_no_pointing_out: 'where someone tells the other what their own body is doing, put what the speaker does about it in its place',
    prose_no_therapy_speak: 'put any counselling words in speech into this person\u2019s own everyday words',
    prose_no_applause: 'cut any sentence about words hanging, landing or settling and go straight to what happens next',
    prose_no_stock_gestures: 'put something only this person would do here in place of each stock face or breath move, or cut it',
    prose_no_stock_senses: 'put what this exact place smells of in place of a stock scent, or cut it',
    prose_no_ai_tells: 'put the plain, specific thing in place of each stock phrase',
    prose_no_flourish_words: 'delete the intensifying adverbs',
    prose_no_waiting_end: 'end on the last thing that happens or is said',
    prose_no_kickers: 'end on the last full sentence of action or speech, cutting any short closing line after it',
    prose_no_tacked_pairs: 'where two describing words are joined by and, keep the truer one',
    prose_one_detail: 'where three describing items are listed, keep the most exact one',
    prose_no_reflection_breaks: 'cut asides about the narrator thinking or wondering and keep what they do',
};
// 4.0.4: country talk in the character's lines that their sample lines never use (engine/locale.js folksyIn).
export const folksyFix = ({ name, words }) => `${name}'s lines in this chat slipped into country talk ${name}'s own sample lines never use (${words.map(q => `\u201c${q}\u201d`).join(', ')}); none of it in this reply, and ${name}'s lines keep the plain register of those samples`;
// rules: the Cleaner writing rows on. hits: craftHits(). british: [[word, american]] under an American setting.
const lastStepRows = (rules, hits) => rules.map(m => [m, hits.get(m.id)]).filter(([m, h]) => h?.lingering && FIX[m.id])
    .sort((a, b) => b[1].n - a[1].n || b[1].recent - a[1].recent).slice(0, 5);
export const lastStepIds = (rules = [], hits = new Map()) => new Set(lastStepRows(rules, hits).map(([m]) => m.id));
export function draftCheck(rules = [], hits = new Map(), british = [], folksy = null) {
    const rows = lastStepRows(rules, hits);
    const steps = rows.map(([m, h]) => `${FIX[m.id]}${h.quotes.length ? ` (already in this chat: ${h.quotes.map(q => `\u201c${q.replace(/^"+|"+$/g, '')}\u201d`).join(', ')})` : ''}`);
    if (british.length) steps.push(`the story is in American English, so use ${british.map(([b, a]) => `${a} for \u201c${b}\u201d`).join(', ')}, and American words throughout`);
    if (folksy?.words?.length) steps.push(folksyFix(folksy));
    if (!steps.length) return '';
    return `Last step before the reply goes out: read the draft through once more and make these edits wherever they apply, keeping everything else as it is. ${steps.map((x, i) => `${i + 1}. ${x[0].toUpperCase()}${x.slice(1)}.`).join(' ')}`;
}
