// 3.10.0 voice lines by mood (her idea): each example line is its own box, tied to any mood, one mood group, or
// specific moods. Each reply sends at most two that fit how the character feels now, rotating among the matches, so
// a cold scene gets the cold lines and a soft one the soft lines. Lines are for the sound only, never reused.
import { BY_ID, MOODS, analysed } from '../data/catalogue.js';
import { cleanWords } from './turns.js';

export const VOICE_MAX = 12;
const GROUPS = new Set(MOODS.filter(m => m.kind === 'mood').map(m => m.category));
// [{ t: text, g: mood group id or '', m: [mood ids] }]. Old single box (speechLines) becomes Any mood lines.
export function cleanVoice(list, old = '') {
    const src = Array.isArray(list) ? list : String(old ?? '').split(/\n+/).map(t => ({ t }));
    return src.map(x => {
        const t = cleanWords(x?.t, 1200).replace(/\n+/g, ' ');
        const m = [...new Set((Array.isArray(x?.m) ? x.m : []).filter(id => BY_ID[id] && analysed(BY_ID[id]) && BY_ID[id].kind === 'mood'))].slice(0, 6);
        const g = !m.length && GROUPS.has(x?.g) ? x.g : '';
        return { t, g, m };
    }).filter(x => x.t).slice(0, VOICE_MAX);
}
export const voiceText = x => x.t.trim().replace(/^["\u201c]+|["\u201d]+$/g, '');
// Which lines fit now. shown: [[id, value]] of the feelings the character shows, strongest first.
// A line for a specific mood fits when that mood is strong (61+) or leads; a group line when the strongest shown
// feeling is in that group; Any mood lines fill the rest. Up to two, rotating by the reply seed.
export function pickVoice(list, shown, seed = 0, max = 2) {
    const lines = list.filter(x => voiceText(x));
    if (!lines.length) return { picked: [], why: '' };
    const top = shown[0], val = Object.fromEntries(shown);
    const spin = arr => arr.length ? arr.map((x, i) => [x, (i + seed) % arr.length]).sort((a, b) => a[1] - b[1]).map(([x]) => x) : arr;
    const strongIn = x => x.m.filter(id => (val[id] ?? 0) >= 61 || (top && top[0] === id && top[1] >= 21));
    const specific = spin(lines.filter(x => x.m.length && strongIn(x).length));
    const group = top && top[1] >= 21 ? spin(lines.filter(x => !x.m.length && x.g && x.g === BY_ID[top[0]]?.category)) : [];
    const any = spin(lines.filter(x => !x.m.length && !x.g));
    const picked = [...specific, ...group, ...any].slice(0, max);
    // What the matching lines were picked for, said in plain words: the specific mood, else the group's lead feeling.
    const lead = specific.length && picked.includes(specific[0]) ? strongIn(specific[0])[0] : group.length && picked.includes(group[0]) ? top[0] : '';
    return { picked, why: lead ? String(BY_ID[lead].label).toLowerCase().replace(' / ', ' or ') : '' };
}
