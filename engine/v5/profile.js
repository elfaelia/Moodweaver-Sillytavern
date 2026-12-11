// Moodweaver 5: the fuller profile (her picks, Dec 7). Everything here is set by the player and is about who someone
// is; things that happen to them in the story (a birthday, an injury) update it automatically, for both main
// characters, with undo. What anyone does, says or feels on the page is never written from here.
// - Background: class and schooling from short era-neutral lists, where they grew up, accent or first language.
// - What people call them: who (the narration, strangers, or someone known) and the name. The narration's name is
//   what the note and Claude call them.
// - Looks: hair, build, marks (eyes stay where they were). Health notes. Principles (bendable). Daily rhythm.
// - Hobby as coping: their hobbies count as a way they cope.
// - Birthday: the age goes up when the story's date passes it.
export const CLASSES = ['Poor', 'Working class', 'Middle class', 'Comfortable', 'Wealthy', 'Old money', 'New money', 'Drifted down', 'Climbed up'];
export const SCHOOLING = ['Little schooling', 'Left school early', 'Finished school', 'Trade or apprenticeship', 'Some college', 'Degree', 'Professional or doctorate', 'Self-taught'];
import { cleanFaces } from './faces.js';
const NEED_KEYS = ['hunger', 'energy', 'bladder', 'hygiene', 'comfort', 'social', 'fun', 'health'];
const txt = (v, max) => String(v ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const lines = (v, max) => String(v ?? '').replace(/[<>\r]/g, '').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 8).join('\n').slice(0, max);
const MD = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export function cleanProfile5(p = {}) {
    const b = p.background ?? {}, l = p.looks ?? {};
    return {
        background: { cls: CLASSES.includes(b.cls) ? b.cls : '', school: SCHOOLING.includes(b.school) ? b.school : '', grewUp: txt(b.grewUp, 80), accent: txt(b.accent, 60) },
        calls: (Array.isArray(p.calls) ? p.calls : []).map(c => ({ who: txt(c?.who, 40), name: txt(c?.name, 40) })).filter(c => c.who && c.name).slice(0, 8),
        looks: { hair: txt(l.hair, 60), build: txt(l.build, 60), marks: txt(l.marks, 120) },
        health: lines(p.health, 400), principles: lines(p.principles, 400), rhythm: txt(p.rhythm, 120),
        hobbyCopes: p.hobbyCopes === true, birthday: MD.test(String(p.birthday ?? '')) ? p.birthday : '',
        ageDay: Number.isInteger(p.ageDay) ? p.ageDay : null, faces: cleanFaces(p.faces),
        needsOff: (Array.isArray(p.needsOff) ? p.needsOff : []).filter((id, i, a) => NEED_KEYS.includes(id) && a.indexOf(id) === i),
        // 5.1.42: her needs seen to off-screen (on) or running down with story time (off, the default for her).
        ...(p.needsSelf === true ? { needsSelf: true } : {}),
    };
}
// The narration's name for them, if set: what the note and Claude call them.
export const narrationName = p => cleanProfile5(p).calls.find(c => /^(?:the )?narration$/i.test(c.who))?.name ?? '';
// Days since 1970 for a story date the board gave, or null.
export function dayOfDate(text) {
    const raw = String(text ?? '').split('|')[0].replace(/^\s*[a-z]+day,?\s*/i, '').replace(/(\d)(st|nd|rd|th)\b/gi, '$1').trim();
    const ms = raw && /\d{3,4}/.test(raw) ? Date.parse(raw) : NaN;
    return Number.isFinite(ms) ? Math.round(ms / 86400000) : null;
}
// How many birthdays (MM-DD) fall after day `from` and on or before day `to`.
export function birthdaysBetween(md, from, to) {
    if (!MD.test(String(md ?? '')) || !Number.isInteger(from) || !Number.isInteger(to) || to <= from) return 0;
    const [m, d] = md.split('-').map(Number), y0 = new Date(from * 86400000).getUTCFullYear(), y1 = new Date(to * 86400000).getUTCFullYear();
    let n = 0;
    for (let y = y0; y <= y1; y++) { const day = Math.round(Date.UTC(y, m - 1, d) / 86400000); if (day > from && day <= to) n++; }
    return n;
}
// The age now: the age she set, plus birthdays the story has passed since (ageDay is the story day it was set on).
export function ageNow(st, today) {
    const base = Number(st?.age), p = cleanProfile5(st?.profile5);
    if (!Number.isFinite(base) || !p.birthday || p.ageDay == null || today == null) return { age: Number.isFinite(base) ? base : null, up: 0 };
    const up = birthdaysBetween(p.birthday, p.ageDay, today);
    return { age: base + up, up };
}
// The lines for the note (inside the person's block). touched(words) says whether the scene is near something.
// Background and health go with the profile; looks, principles and rhythm when the scene touches them, or now and
// then so they don't fall out of the story in a long chat (the card alone is easy to lose).
const LOOK_WORDS = 'hair face body build tall short scar tattoo mark freckles beard glasses skin hands mirror looks';
const RHYTHM_WORDS = 'morning night sleep woke wake breakfast dinner late early tired bed coffee lunch';
export function profileLines5(st, n, touched = () => false, turn = 0, player = false) {
    const p = cleanProfile5(st?.profile5), out = [];
    const bg = [p.background.cls && p.background.cls.toLowerCase(), p.background.school && p.background.school.toLowerCase(), p.background.grewUp && `grew up ${/^(in|on|at|near|by|around|between)\b/i.test(p.background.grewUp) ? '' : 'in '}${p.background.grewUp}`, p.background.accent && `speaks with ${p.background.accent}`].filter(Boolean);
    if (bg.length) out.push(`Background: ${bg.join('; ')}.`);
    const looks = [p.looks.hair && `hair ${p.looks.hair}`, p.looks.build && `build ${p.looks.build}`, p.looks.marks].filter(Boolean);
    if (looks.length && (touched(LOOK_WORDS) || turn % 6 === 3)) out.push(`Looks: ${looks.join('; ')}.`);
    if (p.health) out.push(`Health: ${p.health.replace(/\n/g, '; ')}. It shapes what ${n}'s body can do and how it feels, without needing mention.`);
    if (p.principles && (touched(p.principles.toLowerCase()) || turn % 5 === 2)) out.push(player ? `Principles ${n} holds: ${p.principles.replace(/\n/g, '; ')}.` : `Principles ${n} holds: ${p.principles.replace(/\n/g, '; ')}. Enough pressure, the right person or a good enough reason can bend one, and bending it costs ${n} something.`);
    if (p.rhythm && touched(RHYTHM_WORDS)) out.push(`Daily rhythm: ${p.rhythm}.`);
    const others = p.calls.filter(c => !/^(?:the )?narration$/i.test(c.who));
    if (others.length) out.push(`What people call ${n}: ${others.map(c => `${c.who === 'strangers' ? 'strangers' : c.who}: "${c.name}"`).join('; ')}.`);
    return out;
}
// The guide line (cached, once): hobbies are part of free time, not only something touched.
export const HOBBY_RULE5 = 'Hobbies are what someone does with their own time: in quiet stretches, after a time skip or when they need to settle, they may be found at one, in their own way.';
