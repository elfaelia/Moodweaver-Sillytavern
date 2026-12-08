// 3.13.10 (her ask: Mark in the Dark Room still fatherly and nice). Off-stage: when someone with a dark side is
// somewhere that side lives (a place their evidence or crimes are kept, a lair word, a captor scene), the face they
// show people steps back and the real traits and Mind lead. An act can still be put on, but only on purpose, as a
// tool. Pure functions.
import { spotHere } from './inventory.js';
const DARK = ['psychopathic', 'sociopathic', 'sociopathic_label', 'sadistic_personality', 'soft_spoken_sadist', 'serial_killer', 'yuppie_killer', 'vigilante_killer',
    'mask_of_sanity', 'cold_blooded', 'pragmatic_villain', 'malignant_narcissism', 'sexual_psychopath', 'manipulator', 'cold_calculator', 'predator', 'groomer', 'captor', 'obsessive_stalker'];
const LAIR = /\b(?:dark ?room|basement|cellar|bunker|dungeon|lair|crawl ?space|panic room|safe ?house|storage unit|lock-?up|warehouse|abandoned \w+|back room|hidden room|secret room|soundproof\w*|the cage|chained|cuffed to|tied to (?:a|the) (?:chair|bed))\b/i;
const STOP = new Set(['the', 'his', 'her', 'their', 'my', 'room', 'place', 'old', 'new', 'at', 'in', 'of', 'home', 'car', 'carried', 'on', 'them']);
// 3.14: things carried or furniture (a coat pocket, a drawer) aren't places, so "coat" in a scene doesn't count as
// being at the evidence. A place counts when all of its own words are in the scene ("old mill", "lake house").
const CARRIED = new Set(['coat', 'pocket', 'pockets', 'jacket', 'wallet', 'purse', 'handbag', 'glovebox', 'glove', 'trunk', 'drawer', 'drawers', 'desk', 'briefcase', 'suitcase', 'shoe', 'shoes', 'boot', 'boots', 'sleeve', 'inside', 'under', 'behind', 'pillow', 'mattress', 'shelf', 'closet', 'wardrobe', 'cupboard', 'cabinet']);
const placeWords = p => String(p ?? '').toLowerCase().split(/[^a-z]+/).filter(w => w.length >= 4 && !STOP.has(w) && !CARRIED.has(w));
// st: the character. scene: the newest reply and her message. places: where their evidence and crimes are kept.
// captor: the dynamic right now is a captor or captive one. Returns { on, where }.
export function offstage(st, { scene = '', places = [], captor = false, crimes = 0 } = {}) {
    const dark = DARK.some(id => (st?.moods?.[id] ?? 0) >= 41) || crimes > 0;
    if (!dark) return { on: false, where: '' };
    const t = String(scene).toLowerCase();
    const own = places.find(p => { const ws = placeWords(p); if (!ws.length && !/\b(?:car|truck|van)\b/i.test(p)) return false; return (ws.length && ws.every(w => new RegExp(`\\b${w}s?\\b`).test(t))) || spotHere(p, scene); });
    if (own) return { on: true, where: own };
    const lair = t.match(LAIR)?.[0];
    if (lair) return { on: true, where: lair };
    return captor ? { on: true, where: 'with someone held against their will' } : { on: false, where: '' };
}
// The line for the note. masked: they keep an act (Traits \u203a Shows).
export const offstageLine = (o, n, masked) => !o?.on ? '' : `Off-stage: ${n} is ${/^with /.test(o.where) ? o.where : `in ${o.where.replace(/^(?:at|in) /i, '')}`}, where ${n}'s dark side lives. Here the face ${n} shows people${masked ? ' (the act)' : ''} steps back: the warm, kind, fatherly or charming sides are not ${n}'s default here, and the real traits and Mind settings, the hardest ones included, lead what ${n} says, does and notices. ${n} can still put warmth or charm on, but only on purpose, as a tool for what it gets ${n}, and it reads as calculated underneath. Back among people, the usual face returns.`;
