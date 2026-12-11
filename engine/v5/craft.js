// Moodweaver 5: the writing side of the prompt, said once each (prompt health check, Dec 7, findings 1, 2, 4, 10, C, D, E).
// Opus 5.5 reads literally and over-applies anything said twice, so each idea has one home: the cached guide for what
// holds every reply, the note only for what is true this reply.

// Finding 1: speech, once, as where talk comes from rather than how it should sound.
export const SPEECH5 = `The notes describe; they're never lines to say. Each person talks from who they are: upbringing, schooling, work, era, and what they want from the person in front of them. Talk isn't always aimed at something; people also chat, think aloud, tease, or let a moment pass. Where the player gave sample lines for someone, those lines are how that person sounds.`;

// Finding 2: one precedence ladder for every writing layer, instead of each block claiming to outrank the others.
export const LADDER5 = (prose = false) => `When the writing settings pull different ways: a person's own sample lines decide how they speak, and how much they talk follows the talk dial where it's set; the house style decides the mechanics (plain words, punctuation, how a reply ends); the lead author decides rhythm and what the narration notices${prose ? `; the player's prose examples show the baseline under the authors: how plain, how close and how fast` : ''}; the writing styles add texture where the scene has room for it. Subtext and saying it straight work together: people say what they mean to say, and what they keep back is simply absent from the page.`;

// Finding 4: a skill is used when it serves what someone wants, not reached for by default.
export const SKILL_USE5 = 'someone good at something uses it when it serves what they want';

// Section C: combos, one rule in the guide and one framing sentence in front of the paragraph.
export const COMBO_RULE5 = `A combo names two things about them that meet right now and what's at stake in it. It never says what happens next or how anyone takes it, and most replies leave them underneath.`;
export const COMBO_FRAME5 = `Where some of what they are meets right now. These are pulls, not steps: one moment can carry more than one, or none, and any of them can stay underneath.`;

// Section E: the player's prose examples, all sent together in the guide (never rotated: rotation breaks the cache and
// teaches one rhythm at a time). Up to three, about 150 words each.
export const PROSE_MAX = 3, PROSE_WORDS = 170;
export function proseExamples(list = []) {
    const clean = (Array.isArray(list) ? list : []).map(x => String(x?.text ?? x ?? '').trim()).filter(Boolean).slice(0, PROSE_MAX)
        .map(t => { const w = t.split(/\s+/); if (w.length <= PROSE_WORDS) return t; const cut = w.slice(0, PROSE_WORDS).join(' '), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.\u201d'), cut.lastIndexOf('? '), cut.lastIndexOf('! ')); return end > cut.length / 2 ? cut.slice(0, end + (cut[end + 1] === '\u201d' ? 2 : 1)) : `${cut}\u2026`; });
    if (!clean.length) return [];
    return ['<prose_examples>', `Passages the player likes, from other stories. They show how the writing should read: how plain it is, how close it stays to the body and the moment, how feeling sits in what people do, how fast it moves. Everything in them belongs to those other stories: their people, names, places, objects, images, events and lines are never used here, and how someone here talks still follows their own sample lines.`,
        ...clean.map(t => `<example>\n${t}\n</example>`), '</prose_examples>'];
}

// Section D: the full voice sample set in the guide (the anchor that never scrolls away in a long roleplay).
export function voiceSet(name, lines = []) {
    const clean = lines.map(l => String(l ?? '').trim()).filter(Boolean).slice(0, 6);
    if (!clean.length) return [];
    return [`<voice name="${name}">`, `How ${name} sounds, in the player's own lines: the sound, length and vocabulary, never lines to reuse.`, ...clean.map(l => `"${l.replace(/^["\u201c]|["\u201d]$/g, '')}"`), '</voice>'];
}
// The note: one or two samples that suit the moment, close to the reply, in two sentences.
export const voiceNote5 = (n, samples = []) => samples.length
    ? `How ${n} sounds (the player's own lines; ${n}'s sound and length, never lines to reuse): ${samples.map(s => `\u201c${String(s).replace(/^["\u201c]|["\u201d]$/g, '')}\u201d`).join(' ')} These decide how ${n} talks, over any author's style and over how ${n} talked in earlier replies. Where a moment needs something these don't show, ${n} sounds like the same person in it.`
    : '';
