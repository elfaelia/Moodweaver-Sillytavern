// Moodweaver 5: what the player's own words plainly say her character feels, for her stress only. Never a guess and
// never applied as her feelings: only a feeling word or phrase from the catalogue that she wrote herself, in the story
// (not out of character), and not negated ("not scared"). Only the families that strain or ease stress are read.
import { BY_ID, analysed } from '../../data/catalogue.js';

const FAMILIES = new Set(['scared', 'sad', 'angry', 'calm', 'happy', 'closeness']);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let index = null;
// One pattern for every word (longest first, so "scared stiff" wins over "scared"), and which feeling each word is.
function build() {
    const byWord = new Map();
    for (const x of Object.values(BY_ID)) {
        if (!analysed(x) || !FAMILIES.has(x.category)) continue;
        const words = [x.label.split('/')[0].trim(), ...(Array.isArray(x.words) ? x.words : String(x.words ?? '').split(','))]
            .map(w => String(w).trim().toLowerCase()).filter(w => w.length >= 4 && !/^the /.test(w));
        for (const w of words) if (!byWord.has(w)) byWord.set(w, x.id);
    }
    const list = [...byWord.keys()].sort((a, b) => b.length - a.length).map(esc);
    return { re: new RegExp(`(?<![a-z'])(?:${list.join('|')})(?![a-z])`, 'gi'), byWord };
}
const NEG = /\b(?:not|never|no|isn't|wasn't|aren't|weren't|don't|doesn't|didn't|won't|hardly|barely|without|neither|nor|less|no longer|far from|anything but)\s+(?:\w+\s+){0,3}$/i;
// text: her message with out-of-character parts already taken out. Returns [[id, 5], ...], at most four, no repeats.
// 5.1.1: the same message is read again on every refold, so results are kept by text (a few thousand at most).
// 5.1.30: who = { other: his pronoun ('he' or 'she' when it differs from hers), names: [his name, side characters] }.
const seenText = new Map();
export function herFeelings(text = '', who = {}) {
    const t = String(text ?? ''); if (!t.trim()) return [];
    const key = `${who.other ?? ''}|${who.self ?? ''}|${(who.names ?? []).join(',')}|${t}`;
    const hit = seenText.get(key); if (hit) return hit.map(x => [...x]);
    const res = readFeelings(t, who);
    if (seenText.size > 3000) seenText.delete(seenText.keys().next().value);
    seenText.set(key, res); return res.map(x => [...x]);
}
// Everyday words that are only a feeling in a feeling frame ("I'm down", "so cross", "feeling safe"): "sit down",
// "cross the room", "the safe", "still waiting", "the kettle is boiling", "I'm sorry" (an apology) are not.
const NEEDS_FRAME = new Set(['down', 'waiting', 'still', 'cross', 'safe', 'boiling', 'steaming', 'stuck', 'cracking', 'sorry', 'patient', 'full', 'played', 'moved', 'touched', 'blue', 'open', 'low', 'close', 'warm', 'soft', 'settled', 'light', 'heavy', 'flat', 'empty', 'tight', 'level', 'fine', 'good', 'okay', 'quiet', 'small', 'lost', 'gone', 'raw', 'sore', 'tender', 'hot', 'cold', 'sharp', 'wired', 'high', 'shaken', 'rattled', 'broken', 'beat', 'done', 'over', 'up', 'off', 'free', 'ready', 'content', 'present']);
const FRAME = /\b(?:i'?m|i am|i was|i've been|i feel|i felt|feel|feels|felt|feeling|so|too|very|really|completely|utterly|makes me|made me|leaves me|left me|getting|got|grow|grew|gone|she'?s|she is|she was|she feels|she felt)\s+(?:\w+\s+)?$/i;
// "I'm afraid I've burned the roast": politeness, not fear.
const POLITE = /^afraid(?:\s+(?:that\s+)?(?:i|we|it|this|there|you)\b)/i;
function readFeelings(t, who = {}) {
    index ??= build();
    const out = new Map();
    // Written in first person, every he and she is someone else.
    const firstPerson = /\b(?:I|I'm|I've|I'd|me|my)\b/.test(t);
    const others = [firstPerson ? 'he|him|his|she|her|hers' : who.other === 'he' ? 'he|him|his' : who.other === 'she' ? 'she|her|hers' : '', 'they|them|their',
        ...(who.names ?? []).map(n => String(n).trim().split(/\s+/).pop()).filter(n => n && n.length > 1).map(esc)].filter(Boolean).join('|');
    const otherRe = others ? new RegExp(`\\b(?:${others})\\b`, 'i') : null, selfRe = new RegExp(`\\b(?:i|me|my|myself${firstPerson ? '' : who.other === 'he' ? '|she|her|herself' : who.other === 'she' ? '|he|him|his|himself' : ''}${who.self ? `|${esc(String(who.self).trim().split(/\\s+/)[0])}` : ''})\\b`, 'i');
    for (const m of t.matchAll(index.re)) {
        if (out.size >= 4) break;
        const word = m[0].toLowerCase(), id = index.byWord.get(word); if (!id || out.has(id)) continue;
        const before = t.slice(Math.max(0, m.index - 40), m.index);
        if (NEG.test(before)) continue;
        if (NEEDS_FRAME.has(word) && !FRAME.test(before)) continue;
        if (word === 'afraid' && POLITE.test(t.slice(m.index))) continue;
        // The clause it sits in is about someone else ("He looks furious", "Mrs. Pike is frantic"), not her.
        const clause = t.slice(0, m.index).split(/[.!?;\n]|,\s*(?:and|but|while|as)\b/).pop();
        if (otherRe && otherRe.test(clause) && !selfRe.test(clause)) continue;
        out.set(id, 5);
    }
    return [...out];
}
