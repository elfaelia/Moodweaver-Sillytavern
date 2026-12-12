// The pattern breaker. Reads the character's last few replies (no extra request) and finds the
// shapes Claude keeps reusing: pet-name tics in dialogue, paired-adjective movement phrases, the same
// sentence openings, recurring word chunks and stock constructions. The Opus 5.5 prompting guide says
// naming the exact patterns to avoid works where a general "don't repeat yourself" just swaps one
// default for another, so each finding is quoted back with real examples.

import { dropPieces } from './util.js';
// Plain prose from a stored reply: no board, weave line, in-story HTML pieces, HTML, reasoning or markdown emphasis.
function proseOf(mes) {
    return dropPieces(mes)
        .replace(/<!--[\s\S]*?-->/g, ' ')
        // 3.8.1: a group-chat or "add character names" tag ([Mark Jefferson]: or Mark Jefferson: at the start) isn't prose.
        .replace(/^\s*\[[^\]\n]{1,60}\]:?\s*/gm, '').replace(/^\s*[A-Z][\w.'-]*(?: [A-Z][\w.'-]*){0,3}:(?=\s|$)\s*/, '')
        .replace(/<div[^>]*ihyll-style[\s\S]*?<\/div>/gi, ' ')
        .replace(/<(think|thinking|reasoning)>[\s\S]*?<\/\1>/gi, ' ')
        .replace(/^[^\n<]{0,6}<b>[^<:]{1,60}:\s*<\/b>.*$/gm, ' ')
        .replace(/<[^>]+>/g, ' ').replace(/[*_~`]+/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
        .replace(/[\u2019\u2018]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[ \t]+/g, ' ').trim();
}
const STOP = new Set(('a an the and or but of to in on at for with from by as is was were be been it its it\'s he she they him her them his their hers theirs '
    + 'i you your my me we us our that this these those there then than so if not no do does did have has had into out up down over just '
    + 'what which who whom when where while like can could would should will one all some any more most very too also only even still').split(' '));
// Contractions and everyday words are never a pattern. "doesn't", "couldn't", "because" and "nothing" are
// seven letters long, so they used to be listed as "distinctive words worn thin", and Opus then wrote "does not".
const COMMON = new Set(('because nothing without through against another already himself herself between thought something anything '
    + 'everything someone anyone everyone looking another before around enough instead getting against whether nobody minute moment '
    + 'started turning towards toward across behind beneath inside outside further finally actually exactly probably perhaps').split(' '));
const plain = w => STOP.has(w) || COMMON.has(w) || w.includes("'");
const words = s => s.toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean);
const dialogue = s => [...s.matchAll(/"([^"]{1,400})"/g)].map(m => m[1]);
const sentences = s => s.split(/(?<=[.!?\u2026])\s+|\n+/).map(x => x.trim()).filter(x => x.length > 2);
const PET_ADJ = 'little|sweet|dear|darling|poor|precious|clever|wicked|cruel|naughty|silly|stupid|good|bad|pretty|beautiful|filthy|dirty|lovely|wretched|stubborn|brave|foolish|perfect';
const PET_NOUN = 'devil|monster|bully|brat|menace|beast|wretch|creature|thing|minx|vixen|lamb|dove|bird|pet|girl|boy|darling|dear|love|sweetheart|angel|doll|fool|idiot|liar|tyrant|terror|nightmare|tease|heathen|sinner|patient|subject|child|one|treasure|wonder|miracle';
const PET_RE = new RegExp(`\\b(?:oh,?\\s+)?(?:you|my)\\s+(?:(?:${PET_ADJ})\\s+)?(?:${PET_NOUN})\\b`, 'gi');
const EXCLAIM_RE = /\bwhat\s+a\s+(?:[a-z]+\s+){0,2}(?:thing|creature|sight|mess|girl|boy|man|woman|darling|devil|monster)\b/gi;
const PAIRED_RE = /\b(?:a|an|one|in one|with a|with one)\s+([a-z]+),\s+([a-z]+)\s+([a-z]+)/gi;
const MOTION_RE = /\b(?:in|with)\s+(?:one|a)\s+(?:[a-z]+[ ,]+){0,2}(?:motion|movement|gesture|flourish|sweep|move|twist|flick|stroke|jerk|pass)\b/gi;
const STOCK = [
    ['\u201csomething [shifts/tightens/cracks]\u201d vagueness', /\bsomething\s+(?:in\s+\w+\s+\w+\s+)?(?:shifts?|shifted|tightens?|tightened|cracks?|cracked|loosens?|loosened|settles?|settled|twists?|twisted|stirs?|stirred|flickers?|flickered|breaks?|broke)\b/gi],
    ['\u201cthe way [someone] \u2026\u201d fixation', /\bthe way (?:he|she|they|you|her|his|their)\s+\w+/gi],
    ['a breath they didn\u2019t know they were holding / let out a breath', /\b(?:let(?:s)? out a breath|a breath (?:he|she|they) didn'?t know|breath (?:he|she|they)'?d been holding)\b/gi],
    ['eyes darkening / something flickering in the eyes', /\b(?:eyes|gaze)\s+(?:darken|darkened|darkening|flicker|flickered|glint|glinted)\b|\bsomething\s+flicker\w*\s+(?:in|behind|across)\s+(?:his|her|their)\s+(?:eyes|face|gaze)\b/gi],
];
const count = (map, key, example, reply) => { const e = map.get(key) ?? { n: 0, replies: new Set(), ex: [] }; e.n++; e.replies.add(reply); if (e.ex.length < 4 && !e.ex.some(x => x.toLowerCase() === example.toLowerCase())) e.ex.push(example); map.set(key, e); };
// A beat: subject, then a plain verb or a negation, and done (\u201cHe doesn't wait.\u201d, \u201cShe doesn't answer.\u201d, \u201cHe stops.\u201d).
const BEAT_RE = /^(?:he|she|they|it|i|[A-Z][a-z]+)\s+(?:(?:does ?n[o']t|did ?n[o']t|do ?n[o']t|won'?t|can'?t|is ?n[o']t|was ?n[o']t|never|barely|just|only)\s+)?[a-z]+(?:\s+[a-z]+){0,2}[.!]$/;
const tidy = s => s.replace(/\s+/g, ' ').trim();
// 3.6.8: an example cut to about `max` characters on a word boundary, kept around the part that matters (the hip in a
// long sentence) and marked with \u2026 where it was cut, instead of stopping mid-word before the point.
const clip = (s, max = 120, near = null) => {
    const t = tidy(s); if (t.length <= max) return t;
    const at = near ? Math.max(0, t.toLowerCase().search(near)) : 0;
    let a = Math.max(0, Math.min(at - Math.floor(max / 3), t.length - max)); if (a > 0) a = t.indexOf(' ', a) + 1 || a;
    let b = Math.min(t.length, a + max); if (b < t.length) b = t.lastIndexOf(' ', b) > a ? t.lastIndexOf(' ', b) : b;
    return `${a > 0 ? '\u2026' : ''}${t.slice(a, b)}${b < t.length ? '\u2026' : ''}`;
};
const BODY = '(?:hip|hips|knee|knees|back|spine|shoulder|shoulders|neck|stomach|gut|head|skull|heart|lungs|ribs|joints?|bones|body|legs?|feet|ankle|wrist|hands?|bladder|liver|kidneys?|thighs?|arms?|elbows?|jaw|chest|calf|calves|shins?|groin|tailbone|pelvis|collarbone|temples?|teeth|lower back|sciatic nerve|nerves?)';
const TALKING_BODY = new RegExp(`\\b(?:my|his|her|their|the)\\s+(?:left |right |bad |old |good |stiff |lower |upper )?${BODY}(?:'s|'ll)?\\s+(?:(?:is|are|has|have|had|was|were|been|keeps?|kept|starts?|started|immediately|promptly|already|still|now|loudly|formally|finally|also|begins?|began)\\s+){0,3}(?:votes?|voted|protests?|protested|complains?|complained|objects?|objected|argues?|argued|disagrees?|grumbles?|grumbled|registers? (?:a|its)|fil(?:e|es|ed|ing) |lodg(?:e|es|ed|ing) |submit(?:s|ted|ting)? |register(?:s|ed|ing)? |(?:has|have|had|will have|'ll have|is going to have|'s going to have|gonna have|gets?|got) (?:an |its |their |some |strong |a few |plenty of |many )?(?:opinions?|thoughts|views|feelings)(?: on| about)?|(?:will have|'ll have|gets?|got|wants?) (?:a|its|the last) (?:say|word|vote)|(?:has|have|will have|'ll have|'s gonna have|is gonna have|'s going to have|is going to have|gonna have|going to have) (?:something|a few things|plenty|a lot|words) to say|reminds? (?:me|him|her|them)|informs? (?:me|him|her|them)|lets? (?:me|him|her|them) know|tells? (?:me|him|her|them)|weighs? in|has (?:other|its own) ideas|disapproves?|is not (?:happy|pleased|impressed)|isn'?t (?:happy|pleased|impressed)|is having none of it|sends? (?:up )?(?:a|its) (?:complaint|protest|memo|message|report|warning)|issues? (?:a|its))`, 'gi');
// 3.6.3: a complaint, grievance or protest filed anywhere in a sentence about the body ("everything below the waist is
// filing complaints"), outside speech.
const BODY_FILES = /\b(?:fil(?:e|es|ed|ing)|lodg(?:e|es|ed|ing)|submit(?:s|ted|ting)?|register(?:s|ed|ing)?|send(?:s|ing)?|sent|issu(?:e|es|ed|ing))\s+(?:(?:a|an|its|their|his|her|my|formal|official|several|multiple|fresh|new|another|strongly[- ]worded|written|noise)\s+){0,3}(?:complaints?|grievances?|protests?|objections?|petitions?|memos?|appeals?|notices?)\b/gi;
const BODY_RE = new RegExp(`\\b${BODY}\\b`, 'gi');
// 3.6.4: the whole family of pain written as a sensation with a route or a temperature. A body part that sends,
// fires or shoots pain somewhere ("my left hip sends a hot jab down the outside of my thigh"), a pain word travelling
// up, down or through someone, any hot or electric pain word, and a route along the outside or length of a limb.
const PAIN_NOUN = '(?:pull|tug|jab|stab|spike|shot|ache|bolt|flare|flash|throb|twinge|burn|sting|pang|jolt|lance|needle|spasm|cramp|zing|zap|shock|pinch|wrench|crack|spark|knife|lightning|fire|current|pulse|warning|reminder|complaint)';
const MOVE = '(?:runs?|ran|running|shoots?|shot|shooting|climbs?|climbed|climbing|spreads?|spreading|travels?|travell?ed|travell?ing|crawls?|crawled|blooms?|bloomed|radiates?|radiated|radiating|races?|raced|snakes?|snaked|arcs?|arced|threads?|threaded|lances?|lanced|works?\\s+its\\s+way|worked\\s+its\\s+way|unspools?|zips?|zipped|sings?|sang|licks?|licked|streaks?|streaked|flashes|flashed|rips?|ripped|tears?|tore|forks?|forked|fans?\\s+out|ripples?|rippled|rockets?|bursts?|jolts?|jolted|stabs?|stabbed|drags?|dragged|pulls?|pulled|slides?|slid|burns?|burned|burnt)';
const DIR = '(?:from|up|down|through|into|along|across|to|over|out\\s+(?:to|into|along|across))';
const PAIN_TOUR = new RegExp([
    // a pain word that moves somewhere: "a slow hot pull runs from the joint into my thigh"
    `\\b(?:a|an|the|that|this|its|another)\\s+(?:[\\w-]+[\\s,]+){0,3}${PAIN_NOUN}s?\\s+(?:of\\s+\\w+\\s+)?${MOVE}\\s+(?:\\w+\\s+){0,4}?${DIR}\\b`,
    // pain itself moving: "pain shoots down his leg", "the ache climbs into her shoulder"
    `\\b(?:pain|agony|soreness|stiffness|ache|aching|heat|fire)\\s+(?:\\w+\\s+){0,2}${MOVE}\\s+(?:\\w+\\s+){0,3}?${DIR}\\s+(?:my|his|her|their|the|a)\\b`,
    // a body part that sends pain somewhere: "my left hip sends a hot jab down the outside of my thigh"
    `\\b(?:my|his|her|their|the)\\s+(?:[\\w-]+\\s+){0,2}${BODY}\\s+(?:\\w+\\s+){0,2}(?:sends?|sent|sending|fires?|fired|firing|shoots?|shot|throws?|threw|kicks?\\s+(?:up|out)|answers?\\s+with|answered\\s+with|responds?\\s+with|responded\\s+with|delivers?|delivered|lets?\\s+(?:loose|out|go\\s+of)|gives?\\s+(?:up\\s+)?|gave\\s+(?:up\\s+)?|offers?|offered|serves?|served|hands?|handed)\\s+(?:\\w+\\s+){0,3}?${PAIN_NOUN}s?\\b`,
    // any hot, electric or white-hot pain word, wherever it is: "a hot jab", "an electric twinge"
    `\\b(?:hot|white-hot|red-hot|scalding|searing|molten|electric|electrical|lightning)[\\s,-]+(?:[\\w-]+[\\s,]+){0,2}${PAIN_NOUN}s?\\b`,
    // a body part that pays for a move in pain: "my hip burns for it", "his knee screams in protest"
    `\\b(?:my|his|her|their)\\s+(?:[\\w-]+\\s+)?${BODY}\\s+(?:burns?|burned|burning|aches?|ached|throbs?|throbbed|screams?|screamed|pays?|paid|sings?|sang|flares?|flared|howls?|howled|shrieks?|shrieked)\\s+(?:for\\s+it|in\\s+protest|at\\s+(?:the|this|that|it)|with\\s+(?:it|every|each)|the\\s+(?:whole|entire)|all\\s+the)`,
    // a route along a limb: "down the outside of my thigh", "along the length of his spine"
    `\\b(?:up|down|along|across|through|over|into)\\s+the\\s+(?:outside|inside|back|front|length|side|top|base|bottom|curve)\\s+of\\s+(?:my|his|her|their|the)\\s+(?:[\\w-]+\\s+)?${BODY}\\b`,
].join('|'), 'gi');
// Only where the sentence is about pain, so a hand sliding down the outside of a thigh or a shot of whiskey never counts.
const PAIN_CTX = /\b(?:jab|stab|twinge|throb|pang|spasm|cramp|sting|ache|aching|agony|hurt|wince|winced|wincing|grit|grits|gritted|grimace|sore|stiff|injur|bruis|wound|pain|tender|crick|seiz|lock|protest|complain|pull|tug|warn|burn|flare|scream|howl)\w*/i;
const PAIN = /\b(?:ache\w*|aching|twinge\w*|throb\w*|pull(?:s|ed)? (?:at|in|from)|a (?:hot |sharp |dull )?pull|grind\w*|complain\w*|protest\w*|stiff\w*|creak\w*|pain\w*|sore\w*|hurts?|hurting|cramp\w*|twist\w* wrong)\b/i;

// The "not X, it's Y" family (2.0.66), every shape of it: defining something by first saying what it isn't. The
// player can't stand it, so with "No \u201cnot X, but Y\u201d" on, a single one in the last replies is quoted back.
const SUBJ = "(?:it|this|that|these|those|he|she|they|you|i|we|there|what|which|who)";
const BE = "(?:'s|'re|'m| is| are| am| was| were)";
const NEG = `(?:${BE}\\s+not|n't|\\s+isn't|\\s+aren't|\\s+wasn't|\\s+weren't|\\s+ain't|\\s+don't|\\s+doesn't|\\s+didn't|\\s+won't|\\s+can't|\\s+never)`;
const NEG_BE = `(?:${BE}\\s+not|\\s+isn't|\\s+aren't|\\s+wasn't|\\s+weren't|\\s+ain't)`;
const SOFT = "(?:(?:just|only|simply|merely|even|really|about|so much|exactly|quite|because|that)\\s+)*";
export const CONTRAST_RES = [
    // it's not (even/just) X, it's Y / you're not X, you're Y / these aren't X, they're Y / he didn't X, he Y-ed / not X but Y
    // 3.8.1: with be-verbs (it isn't X, it's Y) the gap can run long; with do/can/won't the shape is only the tic when
    // X is short and parallel (he doesn't walk, he prowls), and not inside reported speech (tells him he doesn't need
    // help looking old, he manages it fine), which Ellie's screenshot caught as a false hit.
    new RegExp(`\\b${SUBJ}${NEG_BE}\\s+${SOFT}[^.?!;\\n]{1,60}?[,;:\\u2014\\u2013-]+\\s*(?:but\\s+)?(?:${SUBJ}\\b|but\\b|just\\b|only\\b|rather\\b|more\\b)`, 'gi'),
    new RegExp(`(?<!\\b(?:tells?|told|telling|says?|said|saying|asks?|asked|reminds?|reminded|promises?|promised|swears?|swore|thinks?|thought|knows?|knew)(?: \\w+)? )\\b${SUBJ}${NEG}\\s+${SOFT}[a-z']+(?: [a-z']+){0,2}\\s*[,;:\\u2014\\u2013-]+\\s*(?:but\\s+)?(?:${SUBJ}\\b|but\\b|just\\b|only\\b|rather\\b)`, 'gi'),
    // across two sentences: It wasn't fear. It was hunger. / I'm not angry. I'm done.
    new RegExp(`\\b${SUBJ}${NEG_BE}\\s+${SOFT}[^.?!\\n]{1,60}[.!]["\\s]+(?:["\\u201c])?(?:${SUBJ}${BE}|${SUBJ}\\s+(?:just|only)\\b|but\\b|just\\b|only\\b)`, 'gi'),
    // not X, but Y / not X, Y / not because X, but because Y / not that X, but Y
    /\bnot\s+(?:just |only |even |because |that |out of |for |from |with |about |a |an |the )*[a-z']+(?: [a-z']+){0,4}\s*[,;\u2014\u2013-]+\s*(?:but\s+)?(?:just |only |because |out of |for |a |an |the )*[a-z']+/gi,
    /\bnot\s+(?:just |only |even |merely |a |an |the )*[a-z']+(?: [a-z']+){0,3}\s+but\s+(?:a |an |the |rather )?[a-z']+/gi,
    // X, not Y. / X \u2014 not Y. / X, and not Y.
    /\b[a-z']+(?: [a-z']+){0,4}\s*[,\u2014\u2013-]+\s*(?:and |but |yet )?not\s+(?:a |an |the |just |even )?[a-z']+(?: [a-z']+){0,3}\s*[.!?\u2014"]/gi,
    // a sentence that is only a denial: Not fear. / Not anymore, not like this. (then the real answer)
    /(?:^|[.!?"\u201c]\s*)Not\s+[^.?!\n]{1,40}[.!]/g,
    // less X than Y / more X than Y / not so much X as Y / X rather than Y / no X, just Y / never X, always Y / instead of X, Y-ing that
    /\bless\s+(?:of\s+)?(?:a |an |the )?[a-z']+(?: [a-z']+){0,3}\s+than\s+(?:a |an |the )?[a-z']+/gi,
    /\bmore\s+(?:of\s+)?(?:a |an |the )[a-z']+(?: [a-z']+){0,3}\s+than\s+(?:a |an |the )[a-z']+/gi,
    /\bnot so much\b[^.?!;\n]{1,50}\bas\b/gi,
    /\b[a-z']+(?: [a-z']+){0,2}\s+rather than\s+[a-z']+/gi,
    /\bno\s+[a-z']+(?: [a-z']+){0,3}\s*[,.;\u2014\u2013-]+\s*(?:just|only)\s+[a-z']+/gi,
    /\bnever\s+[^.?!;\n]{1,40}[,;\u2014\u2013-]+\s*always\b/gi,
    // 3.6.4: what someone doesn't do, then what they do, same person, next sentence or after a comma, semicolon or
    // dash: "I don't let Ellie step down. I tighten my arms around her." / "He doesn't answer; he pours another."
    /(?:^|[.!?"\u201c\u201d\u2014]\s*)(I|he|she|they|we|[A-Z][a-z]+)\s+(?:don't|doesn't|didn't|won't|can't|do not|does not|did not|will not|never|refuse to|refuses to|refused to)\s+[^.?!;\n]{1,80}(?:[.!;\u2014]|,\s*(?:and\s+)?)["\u201d]?\s*["\u201c]?(?:(?:instead|so|and|then|just|but),?\s+)?\1(?:'[a-z]{1,2})?\s+(?!(?:don't|doesn't|didn't|won't|can't|(?:do|does|did|will) not|never|not)\b)[a-z']+/gi,
    // 3.13.8: the same with the doer left off the second half: "He doesn't apologise. Just pours another."
    /(?:^|[.!?"\u201c\u201d\u2014]\s*)(?:I|[Hh]e|[Ss]he|[Tt]hey|[Ww]e|[A-Z][a-z]+)\s+(?:don't|doesn't|didn't|won't|can't|never)\s+[^.?!;\n]{1,60}[.!]["\u201d]?\s+["\u201c]?(?:Just|Only|Instead)\s+[a-z']+/g,
    // "Instead, I ..." / "Instead he ..." right after a denial in the sentence before.
    /\b(?:n't|not|never)\b[^.?!\n]{1,80}[.!]\s+Instead\b/gi,
];
// 2.0.70: signposting (announcing the deal, the thing, the plan before saying it) and spec-sheet fragments (an object
// given as a noun and its labels, like a shop tag: a colour or kind, then a comma and a spec). Quoted back the same way.
const INTERJECT = '(?!(?:Yes|No|Okay|Ok|Well|Oh|Fine|Sure|God|Christ|Please|Look|Listen|Hey|Right|Good|Sorry|Thanks|Sir|Ma\'am|Honey|Baby|Darling|Sweetheart|Wait|Now|So|And|But|Then|Still|Again|Here|There|She|He|They|I|We|You|It|His|Her|Their|My|Your|Our|Later|Soon|Once|Finally|Slowly|Outside|Inside|Upstairs|Downstairs|Somewhere|Tonight|Today|Tomorrow|Yesterday)\\b)(?![A-Za-z]{2,}(?:ing|ly|ed)\\b)';
export const TIC_RES = [
    /\b(?:here'?s|this is|that'?s|there'?s)\s+(?:the|my|our|your)\s+(?:deal|thing|plan|offer|truth|problem|catch|rule|part|situation|score|point|kicker|question)\b/gi,
    /\bhere'?s\s+(?:what|how)\s+[^.?!\n]{0,30}?\b(?:happens|going to|gonna|works|it goes|we do|you do|i want)\b/gi,
    /\bthe\s+(?:deal|thing|truth|catch|point|plan|kicker|problem)\s+is\b/gi,
    // 3.6.8: a first word with an apostrophe (That's, She's) starts a real sentence, and a pet name after the comma is
    // someone being spoken to, so neither counts as a shop-tag fragment.
    new RegExp(`(?:^|[.!?"\u201c\\u2014]\\s*)${INTERJECT}[A-Z][a-z-]+(?:[- ][a-z'-]+)?,\\s+(?!(?:the|a|an|his|her|their|my|your|its|our|this|that|sweetheart|sweetie|honey|baby|babe|darling|dear|kid|love|doll|sugar|pal|buddy|man|girl|boy|son|sir|ma'am|miss|princess|angel|kiddo)\\b)(?:[A-Za-z0-9'-]+,?\\s+){0,2}[A-Za-z0-9'-]+(?:[.]|,\\s+(?:so|and|but|which)\\b)`, 'g'),
    new RegExp(`(?:^|[.!?"\u201c\\u2014]\\s*)${INTERJECT}[A-Z][a-z'-]+(?:-[a-z]+)?,\\s+[A-Za-z]+,\\s+(?:they|it|she|he|both|each)\\b`, 'g'),
];
const clipAt = (raw, at, max) => {
    const t = raw.replace(/\s+/g, ' ').trim(); if (t.length <= max) return t;
    let a = Math.max(0, Math.min(at - 30, t.length - max)); if (a > 0) a = (t.indexOf(' ', a) + 1) || a;
    let b = Math.min(t.length, a + max); if (b < t.length && t.lastIndexOf(' ', b) > a) b = t.lastIndexOf(' ', b);
    return `${a > 0 ? '\u2026' : ''}${t.slice(a, b)}${b < t.length ? '\u2026' : ''}`;
};
// Up to `max` short quotes of the shape from the character's last replies (narration and dialogue alike).
export function findContrasts(texts, max = 3, res = CONTRAST_RES) {
    const out = [];
    for (const t of (texts ?? []).map(proseOf).slice(-5).reverse()) for (const re of res) for (const m of t.matchAll(re)) {
        // The whole sentence it sits in (and the next, for the two-sentence shape), so the quote reads on its own.
        const at = m.index + m[0].match(/^[.!?"\u201c\s]*/)[0].length, end = m.index + m[0].length;
        // 3.6.8: a closing quote ends a sentence too, and a long sentence is cut around the match (with \u2026), so the
        // quote shows the shape itself and not just the start of a long sentence that only turns later.
        const from = Math.max(0, ...['. ', '! ', '? ', '." ', '!" ', '?" ', '.\u201d ', '!\u201d ', '?\u201d ', '\n'].map(x => { const k = t.lastIndexOf(x, at - 1); return k < 0 ? 0 : k + x.length; }));
        const stop = t.slice(end).search(/[.!?\n]/), seg = t.slice(from, /[.!?]"?$/.test(m[0]) ? end : stop < 0 ? t.length : end + stop + 1);
        const lead = seg.match(/^[.!?"\u201c\s]+/)?.[0].length ?? 0, q = clipAt(seg.slice(lead), Math.max(0, at - from - lead), 140);
        if (q.split(' ').length >= 2 && !out.some(x => x.includes(q) || q.includes(x))) out.push(q);
        if (out.length >= max) return out;
    }
    return out;
}

// texts: the character's last replies, oldest first (raw message text is fine). names: words to ignore
// (character and player names). Returns [{ label, examples, n }], strongest first.
// 4.4.0: families, so each can be switched off on its own, and a correction budget downstream (correction fatigue:
// a long list of "don't"s gets followed worse than a short one).
export const HABIT_FAMILIES = [['phrases', 'Repeated phrases and words'], ['sentences', 'Sentence shapes'], ['shape', 'Reply shape (openings, endings, length)'], ['speech', 'Speech habits'], ['body', 'Body and pain habits'], ['tells', 'Stock tells (abstract things acting, hedging)']];
const famOf = l => /pet name|fragments|ending every reply on a line of dialogue/.test(l) ? 'speech' : /starting replies|ending replies on a question|paragraphs long|paragraphs ending/.test(l) ? 'shape'
    : /body parts|ache|pain/.test(l) ? 'body' : /phrases repeated|distinctive words|in one ___|adjectives|stock/i.test(l) ? 'phrases' : /abstract|hedg/.test(l) ? 'tells' : 'sentences';
// Things acting on their own in place of people (the silence stretched, something shifted, the words hung).
const ABSTRACT_AGENT = /\b(?:the|a)\s+(?:silence|quiet|air|tension|moment|room|words?|question|truth|weight|realization|realisation|feeling|darkness|space|stillness|pause)\s+(?:stretch(?:es|ed)?|settle[sd]?|hang(?:s)?|hung|thicken(?:s|ed)?|shift(?:s|ed)?|crackle[sd]?|press(?:es|ed)?|curl(?:s|ed)?|swell(?:s|ed)?|hover(?:s|ed)?|linger(?:s|ed)?|sit(?:s)?|sat|bloom(?:s|ed)?|spread(?:s)?)\b|\bsomething\s+(?:shift(?:s|ed)?|crack(?:s|ed)?|break(?:s)?|broke|loosen(?:s|ed)?|tighten(?:s|ed)?|flicker(?:s|ed)?|settle[sd]?|twist(?:s|ed)?)\b/gi;
// A head, then two or more comma pieces that each narrow it: a noun phrase, a place, or a where/which clause.
const ZOOM = /,\s+(?:the|a|an|his|her|their|my|your|its|under|in|on|at|behind|inside|beside|below|above|where|which|whose|each|every|one|two|three)\b[^,.;:!?"]{2,70},\s+(?:the|a|an|his|her|their|my|your|its|under|in|on|at|behind|inside|beside|below|above|where|which|whose|each|every|one|two|three)\b[^,.;:!?"]{2,70}(?:[,.;!?"]|$)/i;
const HEDGE = /\b(?:something like|almost(?! as)|a little|slightly|seem(?:s|ed)? to|sort of|kind of|a kind of|somehow|perhaps|maybe)\b/gi;
export function findPatterns(texts, { names = [], max = 8, exempt = new Set(), sensitivity = 'normal', off = {} } = {}) {
    const replies = (texts ?? []).map(proseOf).filter(t => t.length > 40).slice(-5);
    if (replies.length < 2) return [];
    const ignore = new Set(names.flatMap(n => words(String(n))));
    const out = [];
    // 1. Pet names and exclamations in dialogue.
    const pets = new Map();
    replies.forEach((t, r) => { for (const line of dialogue(t)) for (const re of [PET_RE, EXCLAIM_RE]) for (const m of line.matchAll(re)) count(pets, 'pet', tidy(m[0]), r); });
    const pet = pets.get('pet');
    if (pet && pet.n >= 3 && pet.replies.size >= 2) out.push({ label: 'calling someone by a pet name or epithet in the same shape (\u201cyou little ___\u201d, \u201cmy ___\u201d, \u201coh, you ___\u201d, \u201cwhat a ___ thing\u201d)', examples: pet.ex, n: pet.n + 2 });
    // 2. Paired adjectives in front of a noun, and \u201cin one ___ motion\u201d.
    const shapes = new Map();
    replies.forEach((t, r) => {
        for (const m of t.matchAll(PAIRED_RE)) if (!STOP.has(m[1].toLowerCase()) && !STOP.has(m[2].toLowerCase())) count(shapes, 'paired', tidy(m[0]), r);
        for (const m of t.matchAll(MOTION_RE)) count(shapes, 'motion', tidy(m[0]), r);
    });
    const paired = shapes.get('paired'), motion = shapes.get('motion');
    if (paired && paired.n >= 3 && paired.replies.size >= 2) out.push({ label: 'two comma-joined adjectives in front of a noun (\u201ca short, clean motion\u201d)', examples: paired.ex, n: paired.n + 1 });
    if (motion && motion.n >= 2 && motion.replies.size >= 2) out.push({ label: 'describing a movement as \u201cin one ___ motion / with a ___ flourish\u201d', examples: motion.ex, n: motion.n + 1 });
    // 3. Stock constructions.
    for (const [label, re] of STOCK) {
        const hits = new Map();
        replies.forEach((t, r) => { for (const m of t.matchAll(re)) count(hits, 'x', tidy(m[0]), r); });
        const h = hits.get('x');
        if (h && h.n >= 3 && h.replies.size >= 2) out.push({ label, examples: h.ex.slice(0, 3), n: h.n });
    }
    // 3b. Beat sentences (2.0.25): a short narration sentence that sums up what someone does or doesn't do
    // (\u201cHe doesn't wait.\u201d), with the action that shows it in the next, longer sentence.
    const beats = new Map();
    replies.forEach((t, r) => {
        const ss = sentences(t.replace(/"[^"]*"/g, ' \n '));
        ss.forEach((x, i) => { const w = words(x); if (w.length >= 2 && w.length <= 5 && BEAT_RE.test(x) && words(ss[i + 1] ?? '').length >= 9) count(beats, 'beat', tidy(x), r); });
    });
    const beat = beats.get('beat');
    if (beat && beat.n >= 3 && beat.replies.size >= 2) out.push({ label: 'a short standalone beat sentence about what someone does or doesn\u2019t do, then a longer sentence that shows it', examples: beat.ex.slice(0, 3), n: beat.n, row: 'prose_no_beat_lines' });
    // 4. The same sentence opening, and replies that all start the same way.
    const openers = new Map(); let total = 0;
    replies.forEach((t, r) => { for (const s of sentences(t)) { const w = words(s.replace(/^"/, '')).slice(0, 2); if (w.length < 2 || ignore.has(w[0])) continue; total++; count(openers, w.join(' '), s.split(/\s+/).slice(0, 5).join(' '), r); } });
    const topOpen = [...openers.entries()].filter(([k, e]) => e.n >= 4 && e.n / Math.max(total, 1) >= 0.08 && e.replies.size >= 3 && !/^(i |the )/.test(k)).sort((a, b) => b[1].n - a[1].n)[0];
    if (topOpen) out.push({ label: `sentences opening with \u201c${topOpen[0]} \u2026\u201d (${topOpen[1].n} times)`, examples: topOpen[1].ex.slice(0, 3), n: topOpen[1].n });
    const firsts = replies.map(t => words(sentences(t)[0] ?? '').slice(0, 3).join(' ')).filter(Boolean);
    const sameStart = firsts.find((f, i) => firsts.filter(x => x === f).length >= 3 && firsts.indexOf(f) === i);
    if (sameStart) out.push({ label: `starting replies the same way (\u201c${sameStart} \u2026\u201d)`, examples: [], n: 5 });
    // 4b. (3.5.2) Body parts that talk (a hip that votes against it, a knee that lets him know what it thinks), and the
    // same ache in the same body part coming back reply after reply. One talking body part across two replies is enough.
    const talk = new Map();
    replies.forEach((t, r) => { const said = t.replace(/"[^"]*"|\u201c[^\u201d]*\u201d/g, ' ');
        for (const m of said.matchAll(TALKING_BODY)) count(talk, 'x', tidy(m[0]), r);
        for (const x of sentences(said)) if (new RegExp(BODY_RE.source, 'i').test(x) || /\b(?:waist|muscles?|every (?:part|inch|bone) of|my body|his body|her body)\b/i.test(x)) if (x.match(BODY_FILES)) count(talk, 'x', clip(x, 120, BODY_FILES), r); });
    const tb = talk.get('x');
    if (tb) out.push({ label: 'body parts that act like people (a hip that votes or complains, a knee that lets someone know what it thinks); a body part just hurts, stiffens or gives', examples: tb.ex.slice(0, 3), n: 6, row: 'prose_no_talking_body' });
    const aches = new Map();
    replies.forEach((t, r) => { for (const x of sentences(t.replace(/"[^"]*"/g, ' '))) { if (!PAIN.test(x)) continue;
        for (const part of new Set((x.match(BODY_RE) ?? []).map(w => w.toLowerCase().replace(/s$/, '')))) if (!['joint', 'joints', 'body', 'head', 'hand', 'feet', 'leg'].includes(part) && (part !== 'back' || /\b(?:my|his|her|their|lower) back\b/i.test(x))) count(aches, part, clip(x, 120, new RegExp(`\\b${part}`, 'i')), r); } });
    const ache = [...aches.entries()].filter(([k, e]) => k && e.replies.size >= 3).sort((x, y) => y[1].replies.size - x[1].replies.size)[0];
    if (ache) out.push({ label: `the same ${ache[0]} ache coming back in reply after reply; leave it out of this reply unless it changes or stops someone doing something`, examples: ache[1].ex.slice(0, 2), n: 6 });
    // 4c. (3.6.2) Pain written as a sensation travelling through the body ("a slow hot pull runs from the joint into my
    // thigh"). The player dislikes it, so one in the recent replies is enough.
    const tour = new Map();
    replies.forEach((t, r) => { for (const x of sentences(t.replace(/"[^"]*"|\u201c[^\u201d]*\u201d/g, ' '))) { if (!PAIN_CTX.test(x)) continue; for (const m of x.matchAll(PAIN_TOUR)) count(tour, 'x', tidy(m[0]), r); } });
    const pt = tour.get('x');
    if (pt) out.push({ label: 'pain written as a sensation with a route or a temperature (a hot pull or hot jab, a hip sending pain down a thigh, an ache climbing into a shoulder); pain shows in what someone does about it, in a few plain words', examples: pt.ex.slice(0, 2), n: 6, row: 'prose_no_talking_body' });
    // 5. Word chunks (4 words) that keep coming back across replies.
    const grams = new Map();
    replies.forEach((t, r) => {
        const seen = new Set(), w = words(t);
        for (let i = 0; i + 4 <= w.length; i++) {
            const g = w.slice(i, i + 4);
            if (g.filter(x => !plain(x) && !ignore.has(x)).length < 2) continue;
            const k = g.join(' '); if (seen.has(k)) continue; seen.add(k); count(grams, k, k, r);
        }
    });
    const chunks = [...grams.entries()].filter(([, e]) => e.replies.size >= 3).sort((a, b) => b[1].replies.size - a[1].replies.size).map(([k]) => k);
    const kept = []; for (const c of chunks) if (!kept.some(k => k.includes(c.split(' ').slice(1, 3).join(' ')))) kept.push(c);
    if (kept.length) out.push({ label: 'phrases repeated across replies', examples: kept.slice(0, 4).map(k => `\u201c${k}\u201d`), n: 4, quoted: true });
    // 6. Distinctive words worn thin: in 4 or more of the last 5 replies.
    const vocab = new Map();
    replies.forEach((t, r) => { for (const w of new Set(words(t))) if (w.length >= 7 && !plain(w) && !ignore.has(w)) count(vocab, w, w, r); });
    const worn = [...vocab.entries()].filter(([, e]) => e.replies.size >= Math.min(4, replies.length) && e.n >= 4).map(([w]) => w).slice(0, 6);
    if (worn.length >= 2) out.push({ label: 'the same distinctive words in nearly every reply', examples: worn, n: 3 });
    // 7. Shapes of the writing itself (1.97), not just repeated words: the breaker missed a reply full of comparisons
    // because no single phrase came back. Each needs to show in most of the last replies.
    const many = k => replies.length >= 3 && k >= Math.min(4, replies.length);
    const paras = replies.map(t => t.split(/\n\s*\n|\n/).map(x => x.trim()).filter(x => x.length > 20));
    const sims = replies.map(t => [...t.matchAll(/\b(?:like (?:a|an|the|some|his|her|their)|as if|as though)\b[^.,;!?"]{0,24}/gi)].map(m => tidy(m[0])));
    if (many(sims.filter(x => x.length >= 2).length)) out.push({ label: 'comparisons in nearly every paragraph (like a\u2026, as if\u2026); use one at most this reply, or none', examples: [...new Set(sims.flat())].slice(0, 3), n: 6, quoted: false, row: ['prose_no_similes', 'prose_unmannered'] });
    const shortEnds = paras.flat().filter(pg => { const last = sentences(pg).at(-1) ?? ''; return sentences(pg).length > 1 && words(last).length <= 6; }).length, allParas = paras.flat().filter(pg => sentences(pg).length > 1).length;
    if (allParas >= 8 && shortEnds / allParas >= 0.5) out.push({ label: 'paragraphs ending on a short punchy sentence; end them mid-flow this reply', examples: [], n: 5 });
    const endTalk = paras.filter(ps => /^"/.test(ps.at(-1) ?? '')).length, endAsk = replies.filter(t => /\?["\u201d]?\s*$/.test(t)).length;
    if (many(endTalk)) out.push({ label: 'ending every reply on a line of dialogue, often a quip or last word; end this one on something done, with the next word left to the player', examples: [], n: 4 });
    if (endAsk >= 3) out.push({ label: 'ending replies on a question; end this one on an action or a statement', examples: [], n: 4 });
    const triads = replies.map(t => (t.match(/\b[a-z]+, (?:[a-z]+ ){0,2}[a-z]+,? and [a-z]+\b/gi) ?? []).length);
    if (many(triads.filter(k => k >= 2).length)) out.push({ label: 'lists of three (this, that, and the other); use one exact detail this reply', examples: [], n: 4, row: 'prose_one_detail' });
    const pairs = replies.map(t => pairsIn(t));
    if (many(pairs.filter(x => x.length >= 1).length) && pairs.flat().length >= 4) out.push({ label: 'two describing words joined by and, tacked on after a comma; use one exact word this reply', examples: pairs.flat().slice(-3), n: 4, row: 'prose_no_tacked_pairs' });
    // 3.13.3 (her screenshot): speech squeezed into bare fragments with the small words dropped, the clipped
    // cool-guy register, even with natural sample lines. Fragments: a short quoted sentence with no subject word.
    const SUBJ = /\b(?:i|i'm|i'd|i'll|i've|you|you're|we|we're|he|she|it|it's|they|there|that|that's|this|what|who|how|why|let's|don't|can't|won't|didn't|is|are|was|were|do|does|did)\b/i;
    const said = replies.map(t => [...t.matchAll(/"([^"\n]+)"/g)].flatMap(m => m[1].split(/(?<=[.!?])\s+/)).map(x => x.trim()).filter(Boolean));
    const frag = said.map(ss => ss.filter(x => { const w = words(x); return w.length >= 2 && w.length <= 6 && !SUBJ.test(x); }));
    const allSaid = said.flat().length, allFrag = frag.flat().length;
    if (allSaid >= 10 && allFrag / allSaid >= 0.35 && many(frag.filter(x => x.length >= 2).length)) out.push({ label: 'speech clipped into bare fragments with the small words dropped; let them talk in loose, full everyday sentences this reply', examples: frag.flat().slice(-3), n: 5 });
    // 5.1.53 (her screenshot): zooming in step by step inside one sentence, each comma narrowing the last ("in my
    // desk. Top drawer, the left side, under the blotter, where nobody has a key but me"; "the bitten nails, the pink
    // half-moon where..., the blue vein running up..."). Counted in speech and narration alike.
    const zoom = replies.map(t => sentences(t.replace(/[\u201c\u201d]/g, '"')).filter(x => ZOOM.test(x)).map(x => clip(x, 110, ZOOM)));
    if (many(zoom.filter(x => x.length >= 1).length) && zoom.flat().length >= 4) out.push({ label: 'zooming in step by step in one sentence, each comma narrowing the last (the drawer, the left side, under the blotter, where\u2026); name the one detail that matters and move on', examples: zoom.flat().slice(-3), n: 5 });
    const ingOpen = replies.map(t => sentences(t).filter(x => /^[A-Z][a-z]+ing\b[^,.]{0,40},/.test(x)).length);
    if (many(ingOpen.filter(k => k >= 2).length)) out.push({ label: 'sentences opening on an -ing clause (Leaning in, he\u2026); open sentences on the subject or the action this reply', examples: [], n: 4 });
    const pro = replies.flatMap(t => sentences(t).filter(x => !x.startsWith('"'))), proStart = pro.filter(x => /^(he|she|they|his|her|their)\b/i.test(x) || ignore.has(words(x)[0] ?? '')).length;
    if (pro.length >= 20 && proStart / pro.length >= 0.45) out.push({ label: `most sentences starting with he, she or a name (${Math.round(100 * proStart / pro.length)}%); vary how sentences open`, examples: [], n: 5 });
    // 5.1.13 (her screenshots): replies opening on two or more paragraphs of narration before anyone says a word.
    const QUOTE = /["\u201c]/, before = paras.map(ps => { const i = ps.findIndex(pg => QUOTE.test(pg)); return i < 0 ? ps.length : i; });
    if (many(before.filter(k => k >= 2).length)) out.push({ label: 'replies opening on two or more long paragraphs of narration before anyone speaks; let talk come in sooner this reply', examples: [], n: 5 });
    const counts = paras.map(ps => ps.length), lastFour = counts.slice(-4);
    if (lastFour.length >= 4 && lastFour.every(k => k === lastFour[0])) out.push({ label: `every reply ${lastFour[0]} ${lastFour[0] === 1 ? 'paragraph' : 'paragraphs'} long; change the shape and length this reply`, examples: [], n: 3 });
    // 4.4.0: abstract things acting in place of people, and hedging, each across most of the last replies.
    const agents = replies.map(t => [...t.replace(/"[^"]*"/g, ' ').matchAll(ABSTRACT_AGENT)].map(m => tidy(m[0])));
    if (many(agents.filter(x => x.length >= 1).length) && agents.flat().length >= 4) out.push({ label: 'abstract things acting in place of people (the silence stretches, something shifts); give the action to someone', examples: [...new Set(agents.flat())].slice(0, 3), n: 4 });
    const hedges = replies.map(t => (t.replace(/"[^"]*"/g, ' ').match(HEDGE) ?? []).length), proseWords = replies.reduce((a, t) => a + words(t.replace(/"[^"]*"/g, ' ')).length, 0);
    if (proseWords >= 300 && hedges.reduce((a, b) => a + b, 0) / proseWords >= 0.012 && many(hedges.filter(k => k >= 2).length)) out.push({ label: 'hedging in the narration (almost, a little, something like, seemed to); say it straight unless the doubt is the point', examples: [], n: 3 });
    // Motifs and chosen words stay: a repeated phrase or word tied to something the story tracks (a thing in play, a
    // planted detail, their own catchphrases or sample lines) is left alone.
    const isMotif = x => { const ws = words(String(x).replace(/[\u201c\u201d"]/g, '')).filter(w => !plain(w)); return ws.length > 0 && ws.some(w => exempt.has(w)); };
    for (const p of out) if (p.examples?.length && /phrases repeated|distinctive words|pet name/.test(p.label)) p.examples = p.examples.filter(x => !isMotif(x));
    const strict = { gentle: 1, normal: 0, strict: -1 }[sensitivity] ?? 0;
    return out.filter(p => !/phrases repeated|distinctive words|pet name/.test(p.label) || p.examples.length >= (p.label.startsWith('the same') ? 2 : 1))
        .map(p => ({ ...p, fam: famOf(p.label) })).filter(p => !off[p.fam])
        .filter(p => strict <= 0 || p.n >= 4).sort((a, b) => b.n - a.n).slice(0, strict < 0 ? max + 2 : max);
}

// The prompt block. strength: the Pattern breaker slider (1\u2013100).
export function patternLines(found, strength = 60, cap = 99) {
    if (!found?.length || cap <= 0) return [];
    const list = found.slice(0, Math.min(cap, strength >= 61 ? 8 : strength >= 21 ? 5 : 3));
    return [`Pattern breaker. The last few replies kept falling into these habits; do something different in their place this reply:`,
        ...list.map(p => `- ${p.label}${p.examples.length ? `: ${p.quoted ? p.examples.join(', ') : p.examples.map(e => `\u201c${e}\u201d`).join(', ')}` : ''}`),
        `Breaking a habit means doing something different in its place, not the same move in new words or a near lookalike. Only these habits are out; ordinary words and contractions stay as normal.${strength >= 81 ? ' Vary sentence length, sentence openings and paragraph shape across the whole reply too.' : ''}`];
}

// 3.7.0: the reacting guard for Cleaner writing. Each row that can be caught in text has a check here; it reads one
// reply's prose and returns short quotes of the habit. craftHits runs them over the character's last five replies.
// A row whose habit turns up in the last three replies gets its full rule this reply (with the quotes), and one
// seen in three or more of the five gets a stronger warning. Rows that can't be read from the text go by rotation.
const outside = t => t.replace(/"[^"\n]*"/g, ' ');
const quotesIn = t => [...t.matchAll(/"([^"\n]{1,600})"/g)].map(m => m[1]);
const paras = t => t.split(/\n\s*\n|\n/).map(x => x.trim()).filter(x => x.length > 2);
const sentHits = (t, re, max = 2) => { const out = []; for (const s of sentences(t)) { const m = s.match(re); if (m) { out.push(clip(s, 120, new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'))); if (out.length >= max) break; } } return out; };
// 3.8.2: "like she's hopping on a bus", "like I'm made of glass", "looks like rain" were slipping through: like + a
// whole clause, and like after a seeming verb. "I like her", "would like to" and "like that" stay out.
const LIKE_VERB = "(?<!\\b(?:i|you|we|they|he|she|it|would|'d|don't|didn't|doesn't|do|does|did|not|to|really|also|just)\\s)like";
const SIMILE = new RegExp(`\\b(?:${LIKE_VERB} (?:a|an|the|some|someone|something|somebody|anyone|anything|nothing|everyone|everything)\\b|${LIKE_VERB} (?:i|you|he|she|it|we|they|someone|somebody|nobody|everyone|this|that|there)(?:'s|'re|'m|'d|'ve|'ll| is| was| were| are| am| had| has| have| did| does| would| could| might| just| only| never| always| owns?| owned| wants?| wanted| knows?| knew| means?| meant| needs?| needed| belongs?| belonged)\\b|(?:looks?|looked|looking|feels?|felt|feeling|sounds?|sounded|smells?|smelled|smelt|tastes?|tasted|seems?|seemed) like (?!that\\b|this\\b|it\\b)\\w+|${LIKE_VERB} (?:his|her|their|my|your|its|our) (?:\\w+ ){0,2}(?:depends?|depended|life|lives|own|whole)\\b|${LIKE_VERB} (?:\\w+ing)\\b|as if\\b|as though\\b|as \\w+ as (?:a|an|the)\\b)`, 'i');
const ASSISTANT = /\b(?:here'?s the thing|let me (?:explain|tell you something|be clear)|does that make sense|you know what i mean|to be (?:clear|honest with you)|what i'?m saying is|the point is|i want you to know|because you'?re (?:\w+ing|\w+ and)|which means you|so don'?t you dare)\b/i;
const POINTING = /\byou'?re (?:shaking|shivering|trembling|blushing|crying|smiling|grinning|red|flushed|pale|staring|nervous|scared|cold|crunching|swaying|giggling|laughing|yawning|fading|drunk|tipsy|falling asleep)\b/i;
const THERAPY = /\b(?:boundar(?:y|ies)|validat(?:e|ed|ing|ion)|your feelings are valid|unpack(?:ing)? (?:this|that|it)|process(?:ing)? (?:this|that|it|what)|trauma(?:tic)?|triggered|healing journey|toxic|safe space|hold space|emotionally (?:available|unavailable)|self-care|i hear you|that'?s valid)\b/i;
const APPLAUSE = /\b(?:the words? (?:hang|hangs|hung|land|lands|landed|settle|settles|settled|sit|sits)|hangs? (?:in the air|between (?:us|them))|lets? (?:that|it|the words?) (?:sink in|land|hang|settle)|the silence that follows)\b/i;
const GESTURE = /\b(?:jaw (?:tightens|clenches|tightened|clenched|ticks|works)|a muscle (?:ticks|ticked|jumps|jumped|feathers)|breath (?:hitches|hitched|catches|caught)|runs? a hand through (?:his|her|my|their) hair|bites? (?:her|his|my) (?:lower )?lip|smirks?|smirked|eyes (?:darken|darkened|soften|softened)|swallows hard|lets? out a (?:shaky|slow|long|ragged) breath)\b/i;
const SENSES = /\b(?:ozone|petrichor|sandalwood|smells? (?:of|like) (?:rain|home|danger|sin|sex|trouble)|coppery|copper tang|musky|cedarwood|bergamot)\b/i;
const AI_TELLS = /\b(?:something (?:shifts|shifted|in (?:his|her|my|their) chest)|the air between (?:us|them)|a testament to|tapestry|palpable|the ghost of a smile|despite (?:himself|herself|myself|themselves)|in that moment|electric(?:ity)? (?:between|in the air)|(?:this|that|it) matters|(?:is|was) more than (?:just )?(?:a|an) \w+|(?:it|that) (?:wasn't|was not|isn't|is not) a question|load-bearing|the honest answer|(?:and|for now,?) that(?:'s| is| was) enough)\b/i;
const FLOURISH = /\b(?:somehow|impossibly|unbearably|achingly|exquisitely|deliciously|devastatingly|utterly|almost imperceptibly|ever so|the faintest)\b/gi;
const WAITING = /\b(?:waits?|waiting|watch(?:es|ing) (?:her|him|them) for|for (?:her|his|their) (?:answer|reply|response|verdict)|lets? the question (?:sit|hang)|see what (?:she|he|they) (?:does|says|do|say))\b/i;
const WRAP_UP = /\b(?:putting you in the car|take you home|get you home|call it a night|one more (?:and|after this)|time to go|before we (?:go|leave|head out)|end of the night)\b/i;
// 3.7.1: Opus 5.5 lands a scene, then closes on a line that names the feeling (NovelMage, Arize 2026).
const NAMED_END = /\b(?:(?:he|she|they|i) (?:realizes?|realised?|realized|understands?|understood|knows?|knew) (?:then |now )?(?:that|how|what)|something (?:like|close to|almost like) (?:relief|hope|peace|fear|guilt|tenderness|want|grief|love|contentment)|(?:felt|feels) (?:like|something like) (?:home|relief|peace|a promise|safety))\b/i;
// 3.8.1: list items are plain words (slow, rolling, heavy); an item with a function word or a pronoun is a clause
// running on, not a list of three ("my shoes, forward and then off").
const TRIAD_STOP = new Set(['now', 'then', 'back', 'off', 'away', 'again', 'here', 'forward', 'around', 'mine', 'yours', 'myself', 'himself', 'herself']);
// 3.13.2 (her screenshots): a describing pair joined by and, hung on after a comma or a verb and closed by a comma
// or full stop. Nouns after a/the/his are left alone, so bread and butter isn't caught.
const PAIR = /(?:^|[,\n] *|\b[a-z]+(?:s|ed|ing) )([a-z]{3,}) and ([a-z]{3,})(?=[,.;])/gim;
const PAIR_STOP = new Set(['then', 'now', 'there', 'here', 'back', 'forth', 'out', 'over', 'again', 'more', 'less', 'him', 'her', 'them', 'you', 'me', 'his', 'hers', 'theirs', 'yours', 'mine', 'this', 'that', 'those', 'these', 'pepper', 'butter', 'white', 'black']);
export const pairsIn = t => [...outside(t).matchAll(PAIR)].filter(m => ![m[1], m[2]].some(w => STOP.has(w.toLowerCase()) || PAIR_STOP.has(w.toLowerCase())) && m[1].toLowerCase() !== m[2].toLowerCase() && /^[a-z]/.test(m[1]) && /^[a-z]/.test(m[2])).map(m => `${m[1]} and ${m[2]}`);
// 3.13.8 (her "warm and cozy"): two stock comfort or heat words joined by and are caught once, anywhere, in
// narration or speech, whatever comes before them.
const STOCK_WORDS = 'warm|cozy|cosy|soft|slow|safe|sweet|hot|heavy|deep|low|rough|quiet|still|dark|slick|wet|tight|solid|easy|steady|gentle|tender|long|sharp|clean|cool|thick|sticky|sugary|lazy|golden|lush|languid|hard|fast|dirty|filthy|messy|sloppy|perfect';
const STOCK_PAIR = new RegExp(`\\b(${STOCK_WORDS}) and (${STOCK_WORDS})\\b`, 'gi');
export const stockPairsIn = t => [...String(t).matchAll(STOCK_PAIR)].filter(m => m[1].toLowerCase() !== m[2].toLowerCase()).map(m => `${m[1]} and ${m[2]}`);
const TRIAD = /\b([a-z]+(?: [a-z]+)?), ([a-z]+(?: [a-z]+)?),? and ([a-z]+(?: [a-z]+)?)\b/gi;
const REFLECT = /\b(?:it occurs to me|i (?:think about|wonder (?:if|whether|what)|realize|realise)|part of me|somewhere in the back of my|i file (?:that|it) away|i make a note)\b/i;
export const CRAFT_CHECKS = {
    prose_no_not_but: t => findContrasts([t], 2),
    prose_no_signposts: t => findContrasts([t], 2, TIC_RES),
    prose_no_similes: t => sentHits(outside(t), SIMILE),
    prose_unmannered: t => { const h = sentHits(outside(t), SIMILE, 3); return h.length >= 2 ? h.slice(0, 2) : []; },
    prose_no_em_dashes: t => sentHits(t, /\u2014|\u2013|\s-\s|--/),
    // 3.13.8: the body-has-opinions joke is caught in speech too ("My hip will have an opinion on that").
    prose_no_talking_body: t => { const said = outside(t), out = [];
        for (const m of t.matchAll(TALKING_BODY)) out.push(tidy(m[0]));
        for (const x of sentences(said)) { if (PAIN_CTX.test(x)) for (const m of x.matchAll(PAIN_TOUR)) out.push(clip(x, 120, new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'))); if (BODY_FILES.test(x)) out.push(clip(x, 120, BODY_FILES)); }
        return [...new Set(out)].slice(0, 2); },
    prose_no_fragments: t => paras(t).filter(p => !/^"[^"]*"$/.test(p) && sentences(p).length < 3 && words(p).length < 40).map(p => clip(p, 100)).slice(0, 2),
    prose_speech_in_paragraphs: t => paras(t).filter(p => /^"[^"]*"[.!?]?$/.test(p)).map(p => clip(p, 100)).slice(0, 2),
    prose_no_beat_lines: t => { const ss = sentences(outside(t)), out = []; ss.forEach((x, i) => { const w = words(x); if (w.length >= 2 && w.length <= 5 && BEAT_RE.test(x) && words(ss[i + 1] ?? '').length >= 9) out.push(tidy(x)); }); return out.slice(0, 2); },
    prose_no_assistant_voice: t => quotesIn(t).filter(q => ASSISTANT.test(q)).map(q => clip(q, 120, ASSISTANT)).slice(0, 2),
    prose_no_pointing_out: t => quotesIn(t).filter(q => POINTING.test(q)).map(q => clip(q, 100, POINTING)).slice(0, 2),
    prose_say_less: t => quotesIn(t).filter(q => words(q).length > 45).map(q => clip(q, 100)).slice(0, 2),
    prose_easy_flirt: t => quotesIn(t).filter(q => words(q).length > 45).map(q => clip(q, 100)).slice(0, 1),
    prose_no_therapy_speak: t => sentHits(t, THERAPY),
    prose_no_applause: t => sentHits(outside(t), APPLAUSE),
    prose_no_stock_gestures: t => sentHits(outside(t), GESTURE),
    prose_no_stock_senses: t => sentHits(outside(t), SENSES),
    prose_no_ai_tells: t => sentHits(t, AI_TELLS),
    prose_no_flourish_words: t => { const n = [...outside(t).matchAll(FLOURISH)].length; return n >= 2 ? sentHits(outside(t), new RegExp(FLOURISH.source, 'i')) : []; },
    prose_no_waiting_end: t => { const last = sentences(t).slice(-2).join(' '); return WAITING.test(last) || WRAP_UP.test(last) || NAMED_END.test(last) ? [clip(last, 120)] : sentHits(t.slice(-600), WRAP_UP, 1); },
    prose_no_kickers: t => { const last = sentences(t).at(-1) ?? ''; return words(last).length && words(last).length <= 6 && (sentences(t).at(-2) ?? '').length > 40 ? [tidy(last)] : []; },
    prose_no_tacked_pairs: t => { const stock = stockPairsIn(t), hits = pairsIn(t); return stock.length ? [...new Set([...stock, ...hits])].slice(0, 2) : hits.length >= 2 ? hits.slice(0, 2) : []; },
    prose_one_detail: t => { const hits = [...outside(t).matchAll(TRIAD)].filter(m => ![m[1], m[2], m[3]].some(x => x.toLowerCase().split(' ').some(w => STOP.has(w) || TRIAD_STOP.has(w)))); return hits.length >= 2 ? hits.slice(0, 2).map(m => tidy(m[0])) : []; },
    prose_no_reflection_breaks: t => { const h = sentHits(outside(t), REFLECT, 3); return h.length >= 2 ? h.slice(0, 2) : []; },
};
// texts: the character's replies, oldest first. said: the player's recent messages, so a quote of the player's own
// words never counts against the character. Returns Map(row id \u2192 { quotes, n: replies of the last 5 with it, recent }).
// 3.13.8: up to fifteen replies can be passed. n and recent still read the last five and three; a row seen anywhere
// in the fifteen comes back with lingering, so the end check keeps it in view after it drops out of the last five.
export function craftHits(texts, said = '') {
    const all = (texts ?? []).map(proseOf).slice(-15), hers = String(said ?? '').toLowerCase().replace(/[\u2019\u2018]/g, "'").replace(/[\u201c\u201d]/g, '"');
    const mine = q => { const core = q.replace(/\u2026/g, '').toLowerCase().trim().slice(0, 40); return core.length >= 12 && hers.includes(core); };
    const out = new Map();
    for (const [id, check] of Object.entries(CRAFT_CHECKS)) {
        const perAll = all.map(t => { try { return check(t).filter(q => q && !mine(q)); } catch { return []; } }), per = perAll.slice(-5);
        const n = per.filter(l => l.length).length, lingering = perAll.some(l => l.length); if (!lingering) continue;
        const recent = per.slice(-3).some(l => l.length);
        out.set(id, { quotes: [...new Set((n ? per : perAll).slice().reverse().flat())].slice(0, 2), n, recent, lingering });
    }
    return out;
}
