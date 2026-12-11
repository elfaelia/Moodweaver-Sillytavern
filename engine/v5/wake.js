// 5.1.49 (her ask: combos only when they make sense right now): the words that wake a combo. A combo's own words
// (a trait pair's, an opposite's) wake it only when a telling one turns up in the scene: everyday English (engine/
// everyday.js) and the words any roleplay uses all the time (look, feel, tell, smile, time, love) say nothing about
// what the scene is about, and before this they woke about nineteen trait pairs in an ordinary breakfast scene.
import { EVERYDAY_WORDS } from '../everyday.js';
// Said in every kind of scene in a roleplay, on top of plain English.
const EXTRA = ('look feel feels felt feeling feelings know want need needs time smile love mouth body lips night room said okay myself woman noticed explain '
    + 'deal test check focus attention remind decide forgot gentle proper nurse mood upset afraid honest moment eyes hands head thing things around after '
    + 'again better back face first small close keep stay take hold well good quick think play light book taste film read notice window laugh story '
    + 'please hurt hate lies lying careful safe jump home leave rest work wear drink sorry help plan quiet watch tell cold calm idea trust believe clean wrong touch '
    + 'call order real told change kind question past show catch hope high fall mean space care grow give choose picture where lady talk watching '
    + 'draw plain stare side worry noise soft must understand heavy train pain weight great below people different nothing tonight words done lean '
    + 'subject close reach smooth spend shop floor edge teach shape become observe scene language back cool drop broke pick behind carry busy forget '
    + 'used were once town miss before fine again should write never seen young sleep around trip street corner world late present follow save break '
    + 'say says ward wards bite strange alone study hide free song silence silent warm warmth bright loud trouble door dress kind doctor doctors whether').split(' ');
// Plain English, but in a combo's words they name the subject, so they still wake it.
const TELLING = new Set(['party', 'dream', 'dirty', 'crowd', 'paint', 'money', 'truth', 'danger', 'dance', 'gift', 'cruel', 'blood', 'wild', 'wine', 'cheap', 'rich', 'poor', 'family', 'tears', 'secret', 'kiss', 'scared', 'nervous']);
export const WAKE_EVERYDAY = new Set([...EVERYDAY_WORDS, ...EXTRA].filter(w => w && !TELLING.has(w)));
// A word as anyone writes it ("hides", "looked", "waiting") counts as everyday when its plain form is.
export const isEveryday = w => { w = String(w ?? '').toLowerCase(); if (WAKE_EVERYDAY.has(w)) return true;
    for (const [end, add] of [['ies', 'y'], ['es', ''], ['s', ''], ['ed', ''], ['ed', 'e'], ['d', ''], ['ing', ''], ['ing', 'e'], ['ly', '']]) if (w.endsWith(end) && w.length - end.length >= 2 && WAKE_EVERYDAY.has(w.slice(0, -end.length) + add)) return true;
    return /(.)\1(?:ed|ing)$/.test(w) && WAKE_EVERYDAY.has(w.replace(/(.)\1(?:ed|ing)$/, '$1')); };
const formsOf = w => [w, `${w}s`, `${w}es`, `${w}ed`, `${w}d`, `${w}ing`, `${w}y`, ...(w.endsWith('e') ? [`${w.slice(0, -1)}ing`] : []), ...(/[^aeiou][aeiou][bdgmnpt]$/.test(w) ? [`${w}${w.at(-1)}ed`, `${w}${w.at(-1)}ing`] : [])];
export const sceneText = s => ` ${String(s ?? '').toLowerCase().replace(/[\u2019]/g, "'").replace(/[^a-z']+/g, ' ')} `;
// The telling words of a combo's word list ("tell secret honest lies") found in the scene (from sceneText).
export function wakeHits(words, t) {
    return [...new Set(String(words ?? '').toLowerCase().split(/\s+/).filter(w => w.length >= 4 && !WAKE_EVERYDAY.has(w)))].filter(w => formsOf(w).some(f => t.includes(` ${f} `)));
}
export const wakes = (words, t) => wakeHits(words, t).length > 0;
// The telling words a list has at all (for the tests: every combo must be wakeable).
export const tellingWords = words => [...new Set(String(words ?? '').toLowerCase().split(/\s+/).filter(w => w.length >= 4 && !WAKE_EVERYDAY.has(w)))];
