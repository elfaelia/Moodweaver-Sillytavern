// Moodweaver 5: Faces, one system (her pick, Dec 7 20:41). The face someone shows depends on who is watching: the
// "everyone" face is the old act (Traits > Shows, the traits they show the world on purpose, with how well it holds);
// more faces can be added for one person or a kind of person, each with what it shows, what it keeps out of sight,
// why, and how well it holds. Faces are never broken by a rule: under strong feeling one is said to be hard to keep up
// and may show through, or hold. Pure functions.
import { BY_ID } from '../../data/catalogue.js';
import { sameName } from '../report.js';

const txt = (v, max) => String(v ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
export const FACE_HOLDS = [[15, 'Weak'], [55, 'Medium'], [90, 'Strong']];
export const holdStep = v => (Number(v) || 55) < 30 ? 0 : (Number(v) || 55) < 70 ? 1 : 2;
export const FACES_MAX = 6;
export function cleanFaces(list) {
    return (Array.isArray(list) ? list : []).map(f => ({ to: txt(f?.to, 40), shows: txt(f?.shows, 140), hides: txt(f?.hides, 140), why: txt(f?.why, 100), hold: [15, 55, 90].includes(Number(f?.hold)) ? Number(f.hold) : 55 }))
        .filter(f => f.to).slice(0, FACES_MAX);
}
const label = id => String(BY_ID[id]?.label ?? '').split('/')[0].replace(/ \(.*\)$/, '').trim().toLowerCase();
// 5.1.40: a face is what people see, so a type named by what it hides is said as what it shows ("comes across to
// people as charming predator" read as a visible predator).
const SHOWN = { charming_predator: 'charming' };
const shownAs = id => SHOWN[id] ?? label(id);
// Every face: the everyone face from the act (Traits > Shows), then the ones for someone in particular.
export function facesOf(st) {
    const ids = (st?.mask?.ids ?? []).filter(id => BY_ID[id]);
    const all = ids.length ? [{ to: 'everyone', shows: [...new Set(ids.map(shownAs))].join(', '), hides: '', why: '', hold: Number(st.mask?.hold) || 55, act: true }] : [];
    return [...all, ...cleanFaces(st?.profile5?.faces)];
}
const HOLD_LINE = ['It slips easily: small tells get through, more when tired, cornered or crossed.',
    'It holds, and slips only under real stress, anger or drink; a slip is a glimpse, then it is back.',
    'It almost never slips; only real pressure cracks it, briefly.'];
// The face lines for this reply. present: names in the scene (the player first). strain: { feel } when a strong
// feeling is hard to hide right now. off: the dark side in private is on (no face needed there).
// player: her character's faces, as what the others see (only she writes a slip). observer: who is looking.
export function faceLines5(st, n, { present = [], strain = null, off = false, player = false, observer = '' } = {}) {
    if (off) return [];
    const faces = facesOf(st);
    if (!faces.length) return [];
    const forSomeone = faces.filter(f => f.to !== 'everyone' && present.some(p => sameName(f.to, p) || sameName(p, f.to)));
    const pick = [...forSomeone.slice(0, 2), ...(forSomeone.length < 2 ? faces.filter(f => f.to === 'everyone') : [])].slice(0, 2);
    if (player) return pick.map(f => `${n} ${f.act ? 'comes across to people as' : `shows ${f.to}`} ${f.shows || 'a careful surface'}${f.hides ? `, keeping ${f.hides} out of sight` : ''}. ${observer || 'Others'} see${observer ? 's' : ''} that surface unless ${n} lets something slip.`);
    const out = pick.map(f => `Face${f.to === 'everyone' ? '' : ` with ${f.to}`}: on purpose, ${n} ${f.act ? 'comes across to people as' : 'shows'} ${f.shows || 'a careful surface'}${f.hides ? `, keeping ${f.hides} out of sight` : ''}${f.why ? ` (${f.why})` : ''}. ${HOLD_LINE[holdStep(f.hold)]} The real traits underneath still run ${n}'s thoughts and choices.`);
    if (out.length && strain?.feel) out.push(`Right now ${strain.feel} is hard to keep behind ${n}'s face. It may show through, in ${n}'s own way, or ${n} may hold it.`);
    return out;
}
// Whether a strong feeling is straining the face, on the v5 scale ("strongly" lands at 45): sad or angry at
// see the thresholds below; stress near breaking counts too. Returns { feel } or null.
export function faceStrain(st, stress = null) {
    const faces = facesOf(st); if (!faces.length) return null;
    const weakest = Math.min(...faces.map(f => holdStep(f.hold)));
    // 5.1.35: on the v5 scale "clearly" lands at 25, "strongly" at 45 and climbs to about 60, "overwhelmingly" at 85. The old
    // 41/61/81 meant a medium face never strained short of overwhelming. Fear strains a face too.
    const at = [25, 41, 60][weakest];
    const hot = Object.entries(st?.moods ?? {}).filter(([id, v]) => v >= at && ['sad', 'angry', 'scared'].includes(BY_ID[id]?.category) && BY_ID[id]?.kind === 'mood').sort((a, b) => b[1] - a[1])[0];
    if (hot) return { feel: label(hot[0]) };
    if ((stress?.value ?? 0) >= 80) return { feel: 'the stress' };
    return null;
}
