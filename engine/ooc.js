// 4.10.2: what actually happened in a message, without the talk around it. Readings, triggers and the "does the scene
// touch this" checks read the story, so out-of-character notes and hypotheticals no longer count as things done:
//   ((can Easterman be meaner?))   (OOC: what if she left him?)   [OOC: ...]   OOC: ...   A/N: ...   // note
//   a whole line in single brackets: (brb, dinner)
//   a sentence that only imagines: "What if she left?", "Hypothetically, if he found out...", "Suppose she ran.",
//   "Let's say he knew", "If she ever left him, he would...", "She wondered whether to leave."
// Speech inside quotes is kept whole: a character asking "What if they find us?" is in the story.
// Pacing keeps reading the raw message, because "(OOC: skip to the next morning)" is an ask it should hear.
const DOUBLE = /\(\([\s\S]*?(?:\)\)|$)/g;
const TAGGED = /[([]\s*(?:ooc|o\.o\.c\.|a\/n|author'?s note)\b[\s\S]*?(?:[)\]]|$)/gi;
const LINE_TAG = /(?:^|[\s>*_])(?:ooc|o\.o\.c\.|a\/n|author'?s note)\s*[:\-\u2013\u2014][^\n]*/gim;
const SLASHES = /^[ \t]*\/\/[^\n]*$/gm;
const WHOLE_LINE = /^[ \t]*\((?!\()[^()\n]*\)[ \t]*$/gm;
const HYPO = new RegExp([
    "\\bwhat if\\b", "\\bimagine (?:if|that|what)\\b", "\\bhypothetic\\w*", "\\bsuppos(?:e|ing)\\b(?! to\\b)",
    "\\blet'?s (?:say|pretend|imagine)\\b", "\\bsay (?:for argument|hypothetically)\\b", "\\bin theory\\b",
    "\\b(?:even )?if (?:\\w+ ){1,3}(?:ever|were to|was to|would|had to)\\b", "\\bwould (?:\\w+ ){1,6}if\\b",
    "\\bwonder(?:s|ed|ing)? (?:if|whether|what (?:would|if))\\b",
    "\\b(?:thinks?|thought|thinking|consider(?:s|ed|ing)?|fantasi[sz]\\w*|daydream\\w*) (?:about |of )\\w+ing\\b",
].join('|'), 'i');
// Quoted speech, kept as it is: straight or curly double quotes.
const QUOTE = /("[^"\n]*"|\u201c[^\u201d\n]*\u201d)/;
// 5.1.38: a statement that only starts as a guess keeps the real action after it ("Suppose he's right, she thinks,
// and leans in" keeps "and leans in"). Questions and anything with would/could/might stay out.
const MODAL = /\b(?:would|could|might|should)\b|'d\b/i;
const keepAfter = s => {
    if (/\?\s*$/.test(s)) return '';
    const cl = s.split(/,\s*(?=(?:and|but|then|so|before)\s)/i);
    let last = -1; cl.forEach((c, i) => { if (HYPO.test(c)) last = i; });
    const rest = cl.slice(last + 1).filter(c => !MODAL.test(c));
    return rest.length && rest.length === cl.length - last - 1 ? rest.join(', ') : '';
};
const dropHypotheticals = part => part.split(/(?<=[.!?;])\s+|\n+/).map(s => HYPO.test(s) ? keepAfter(s) : s).filter(Boolean).join(' ');
export function inStory(text) {
    let t = String(text ?? '').replace(/\r/g, '');
    t = t.replace(DOUBLE, ' ').replace(TAGGED, ' ').replace(LINE_TAG, ' ').replace(SLASHES, ' ').replace(WHOLE_LINE, ' ');
    return t.split('\n').map(line => line.split(QUOTE).map((part, i) => i % 2 ? part : dropHypotheticals(part)).join('')).join('\n').replace(/[ \t]{2,}/g, ' ').trim();
}
// 4.11.0 (New note test): the out-of-character parts of a message, joined ('' when there are none). Used to keep a
// correction the player made out of character from coming back as something that happened.
export function oocOf(text) {
    const t = String(text ?? '').replace(/\r/g, ''), parts = [];
    for (const rx of [DOUBLE, TAGGED, LINE_TAG, SLASHES, WHOLE_LINE]) for (const m of t.matchAll(new RegExp(rx.source, rx.flags.includes('g') ? rx.flags : rx.flags + 'g'))) parts.push(m[0]);
    return parts.join(' ').replace(/\s+/g, ' ').trim();
}
