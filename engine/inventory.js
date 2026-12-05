// 2.0.30: what someone owns, by kind and by where it is kept, and when each item is worth sending.
// Kinds and places are guessed from the item's name and note until the player taps their own.
// Weapons go in danger or violence; substances only when the scene touches them; things kept
// at home or in the car only when the scene is there. Data and pure functions.
export const INV_KINDS = [
    ['weapon', 'Weapon', '\u2694'], ['substance', 'Substance', '\u2668'], ['everyday', 'Everyday', '\u26b7'],
    ['tool', 'Tool', '\u2692'], ['keepsake', 'Keepsake', '\u2709'],
];
export const INV_PLACES = [['on', 'Carried'], ['car', 'Car'], ['home', 'Home'], ['else', 'Elsewhere']];
// 3.12.0: their own places (the academy, his office, the bunker): an item kept at one is at hand only when the scene
// is there. Stored per person as names; where: 'spot' with place: the name.
export const cleanPlaces = list => [...new Set((Array.isArray(list) ? list : []).map(x => String(x ?? '').replace(/[<>\n:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean))].slice(0, 12);
const PLACE_STOP = new Set(['the', 'his', 'her', 'their', 'my', 'our', 'room', 'place', 'old', 'new', 'at', 'in', 'of']);
const placeWords = name => String(name ?? '').toLowerCase().split(/[^a-z]+/).filter(w => w.length >= 4 && !PLACE_STOP.has(w));
// 3.13.13: lorebook places (Scene \u203a Lorebook, kind Place) lend their keys, so a place named after one is found by any
// of its keys, and the Info board's Location counts as part of the scene. Set by app/note.js before each note.
const LORE = { keys: new Map(), at: '' };
export function setPlaceContext(places = [], location = '') {
    LORE.keys = new Map(places.map(p => [String(p.name ?? '').trim().toLowerCase(), (p.keys ?? []).map(k => String(k).toLowerCase()).filter(k => k.length >= 3)]));
    LORE.at = String(location ?? '');
}
const keysOf = name => { const n = String(name ?? '').trim().toLowerCase().replace(/^(?:at|in) /, ''); return LORE.keys.get(n) ?? LORE.keys.get(n.replace(/^the /, '')) ?? LORE.keys.get(`the ${n}`) ?? []; };
const esc = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function placeHere(name, scene) {
    const t = `${String(scene ?? '')} ${LORE.at}`; if (!t.trim()) return false;
    if (keysOf(name).some(k => new RegExp(`\\b${esc(k)}\\b`, 'i').test(t))) return true;
    if (/\b(home|house)\b/i.test(name) && HERE.home.test(t)) return true;
    return placeWords(name).some(w => new RegExp(`\\b${w}s?\\b`, 'i').test(t));
}
const GUESS = [
    ['weapon', /\b(guns?|pistols?|revolvers?|rifles?|shotguns?|handguns?|glock|colt|beretta|smith|magnum|\.?(22|38|45|357|9mm)|ammo|bullets?|rounds|ammo clips?|holster|knife|knives|blade|switchblade|pocketknife|pocket knife|razor|machete|bat|crowbar|brass knuckles|knuckle dusters?|taser|pepper spray|mace|club|baton|axe|hatchet|garrote|sword)\b/i],
    ['substance', /\b(cigs?|cigarettes?|smokes?|cigars?|tobacco|pack of|marlboros?|camels?|luckies|newports?|vapes?|weed|pot|joints?|blunts?|spliffs?|grass|reefer|stash|baggies?|bags? of|coke|cocaine|blow|heroin|pills?|xanax|oxy|percs?|tabs|acid|molly|vials?|powder|bottle of|flask|whiske?y|bourbon|vodka|gin|rum|beers?|booze|liquor|wine|lean|syrup|needles?|syringes?|rolling papers|papers|lighter|matches|zippo)\b/i],
    ['tool', /\b(tools?|toolbox|wrench|hammer|screwdriver|pliers|flashlight|torch|rope|duct tape|zip ties?|tape|shovel|jack|jumper cables|lockpicks?|crowbar|camera|radio|walkie|first aid|med kit|binoculars|map|cuffs|handcuffs)\b/i],
    ['keepsake', /\b(photos?|photographs?|pictures?|letters?|notes?|rings?|necklace|locket|chain|bracelet|watch|dog tags?|medals?|journal|diary|teddy|ribbon|charm|rosary|cross|pendant|keepsake|memento)\b/i],
];
export const guessKind = text => (GUESS.find(([, re]) => re.test(String(text ?? ''))) ?? ['everyday'])[0];
const PLACE_WORDS = {
    car: /\b(truck|car|cab|pickup|van|jeep|glove ?box|glove compartment|dash(board)?|trunk|bed of the truck|truck bed|under the seat|passenger seat|back seat|console|motorcycle|bike|saddlebags?)\b/i,
    home: /\b(home|apartment|flat|house|place|kitchen|bedroom|closet|drawer|nightstand|dresser|cabinet|safe|basement|garage|attic|shelf|under the bed|under the mattress|freezer|fridge|bathroom|medicine cabinet|living room|room)\b/i,
    on: /\b(on (him|her|them)|pocket|jacket|coat|waistband|belt|holster|boot|sock|wallet|purse|bag|backpack|sleeve|hand|neck|wrist|finger|always carries)\b/i,
};
// A place guessed from the note the player wrote (where / details). '' when it says nothing about a place.
export function guessPlace(note) {
    const t = String(note ?? '');
    for (const k of ['car', 'home', 'on']) if (PLACE_WORDS[k].test(t)) return k;
    return '';
}
export const kindOf = item => INV_KINDS.some(([k]) => k === item?.kind) ? item.kind : guessKind(`${item?.text ?? ''} ${item?.note ?? ''}`);
// Tapped place first, then where the story last put it, then the note's guess, then on them.
export const placeOf = item => item?.where === 'spot' && item.place ? 'spot' : INV_PLACES.some(([k]) => k === item?.where) ? item.where : item?.at || guessPlace(item?.note) || 'on';
export const placeName = item => placeOf(item) === 'spot' ? item.place : (INV_PLACES.find(([k]) => k === placeOf(item))?.[1] ?? 'Carried');
// Whether it's at hand in this scene: on them, or the scene is where it's kept.
export function atHand(item, scene) {
    const where = placeOf(item);
    if (where === 'on') return true;
    if (where === 'else') return false;
    if (where === 'spot') return placeHere(item.place, scene);
    return HERE[where].test(scene);
}
// 3.13.9 (her ask): Things and Evidence share one list of places: on them, the car, home and the person's own places
// (Things \u203a Places). Evidence keeps the words it is sent with; spotHere reads either kind against the scene.
export const SHARED_SPOTS = [['carried', 'On them'], ['in the car', 'Car'], ['at home', 'Home']];
export function spotHere(where, scene) {
    const w = String(where ?? '').toLowerCase(), t = `${String(scene ?? '')} ${LORE.at}`;
    if (!w || !t.trim() || w === 'carried') return false;
    if (/\b(?:car|truck|van)\b/.test(w) && HERE.car.test(t)) return true;
    if (/\b(?:home|house|apartment)\b/.test(w) && HERE.home.test(t)) return true;
    return placeHere(where, t);
}
// The scene is somewhere the thing could be reached: in or by the car, or at home.
const HERE = {
    car: /\b(truck|car|cab|pickup|van|jeep|glove ?box|trunk|passenger seat|back seat|driv(e|es|ing|en)|drove|parked|parking lot|engine|steering wheel|windshield|dashboard|road|highway|motorcycle|bike)\b/i,
    home: /\b(home|apartment|flat|house|his place|her place|their place|kitchen|bedroom|living room|couch|sofa|bathroom|hallway|front door|porch|garage|basement|bed)\b/i,
};
export const DANGER_SCENE = /\b(guns?|pistols?|shotguns?|rifles?|knife|knives|switchblade|weapons?|armed|shoot(s|ing|er)?|shot (him|her|them|you|me|at|dead)|fir(e|es|ed|ing) (at|a shot|off)|gunfire|gunshots?|bullets?|bleed(s|ing)|bled|stab\w*|fist ?fights?|fights? (him|her|them|you|me|back|off)|fighting (him|her|them|you|me|back|off)|punch(es|ed|ing)?|throws? a punch|brawl\w*|attack\w*|threat(en|ens|ened|ening)?|kill\w*|murder\w*|hurt (him|her|them|you|me)|beat\w* (him|her|them|you|me|up)|chok(e|es|ed|ing) (him|her|them|you|me)|strangl\w*|intruder|break-in|broke in|breaking in|burglar\w*|robb(ed|ing|ery|er)|mugg\w*|ambush\w*|chas(e|ed|es|ing) (him|her|them|you|me|after)|in danger|cops?|police|sirens?|gangs?|hostage|kidnap\w*|cornered|reach\w* for (his|her|their|the) (gun|knife|waistband|belt))\b/i;
const SUBST_SCENE = {
    smoke: /\b(cigs?|cigarettes?|smok(e|es|ed|ing)|a light|light (it|one|up)|lighter|tobacco|ashtray|drag|nicotine|vap(e|es|ing))\b/i,
    drug: /\b(weed|pot|joint|blunt|spliff|high|stoned|get high|getting high|roll (one|a joint|up)|stash|dealer|score|coke|cocaine|blow|line|bump|pills?|drugs?|fix|using|xanax|oxy|molly|acid|trip\w*|vial|powder|baggie|needle)\b/i,
    drink: /\b(drink\w*|drank|booze|liquor|beer|whiske?y|bourbon|vodka|gin|rum|wine|bottle|flask|shot|bar|thirsty|pour\w*)\b/i,
};
const words = t => String(t ?? '').toLowerCase().split(/[^a-z]+/).filter(w => w.length >= 3 && !/^(the|and|his|her|their|old|new|small|big|pack|bag|box|some|one|two)$/.test(w));
const named = (item, scene) => words(item.text).some(w => new RegExp(`\\b${w}(s|es)?\\b`, 'i').test(scene));
// Which substance talk an item answers to: a pack of cigarettes answers "got a light?", a flask answers drinks.
const substKind = item => SUBST_SCENE.smoke.test(item.text) || /\b(marlboro|camel|luck|newport|zippo|matches|papers)/i.test(item.text) ? 'smoke'
    : /\b(flask|bottle|whiske?y|bourbon|vodka|gin|rum|beer|booze|liquor|wine)\b/i.test(item.text) ? 'drink' : 'drug';
// Whether one carried item belongs in this reply's note. scene: the recent messages; gate.danger: danger or violence;
// refresh: the occasional reminder reply. Things named in the scene always go.
// 3.12.0: nothing is sent just for being there. Named in the scene: always (if it's at hand or on them). Weapons in
// danger, substances when the scene touches them, tools in danger. Other things on them go only on the occasional
// reminder reply, and things kept somewhere only through the rare moment (gate.cycle) while the scene is there.
export function invSent(item, scene, gate = {}) {
    if (!item?.carried || !item.text) return false;
    if (gate.cycle === item.id) return true;
    const here = atHand(item, scene);
    if (named(item, scene)) return true;
    if (!here) return false;
    const kind = kindOf(item);
    if (kind === 'weapon') return !!gate.danger;
    if (kind === 'substance') return SUBST_SCENE[substKind(item)].test(scene);
    if (kind === 'tool' && gate.danger) return true;
    return placeOf(item) === 'on' && !!gate.refresh;
}
// The rare moment (her ask): now and then one fitting thing at hand gets a chance to come up naturally. Never weapons
// or substances, which have their own moments. mode: 'off', 'rare' (one reply in ten), 'some' (one in five).
// seed: the chat length. Returns the item's id or ''.
export function cyclePick(items = [], scene = '', seed = 0, mode = 'rare') {
    const every = mode === 'some' ? 5 : mode === 'rare' ? 10 : 0, reply = Math.floor(seed / 2);
    if (!every || reply % every !== 0) return '';
    const ok = items.filter(i => i?.carried && i.text && !['weapon', 'substance'].includes(kindOf(i)) && atHand(i, scene));
    return ok.length ? ok[Math.floor(reply / every) % ok.length].id : '';
}
const PLACE_LINE = { on: 'on them', car: 'kept in the car', home: 'kept at home', else: 'kept elsewhere' };
// One line per item, saying where it is when that isn't on them. owner: whose things these are, for the wording.
export function invLine(item) {
    const where = placeOf(item), note = item.note ? item.note : '';
    const at = where === 'on' ? note : [where === 'spot' ? `kept at ${item.place}` : PLACE_LINE[where], note].filter(Boolean).join(', ');
    return `${item.text}${at ? ` (${at})` : ''}`;
}
// Where the story moves a thing in his own sentences: left in the truck, put in a drawer, pocketed. Returns
// { id: place } for items whose name and a place share one of his sentences.
const PUT = /\b(leaves?|left|stash\w*|stows?|stowed|tucks?|tucked|puts?|shoves?|shoved|tosses|tossed|throws?|threw|drops?|dropped|locks?|locked|hides?|hid|keeps?|kept|stores?|stored|slips?|slipped|slides?|slid|sets?|stuffs?|stuffed|returns?|returned)\b/i;
const TAKE = /\b(grabs?|grabbed|takes?|took|pockets?|pocketed|picks? up|picked up|pulls? out|pulled out|brings?|brought|fetch\w*|retriev\w*|snatch\w*|straps? on|strapped on|holsters?|holstered)\b/i;
export function placesFrom(sentences, items) {
    const out = {};
    for (const s of sentences) for (const item of items) {
        if (!named(item, s)) continue;
        const into = /\b(in|into|inside|under|on|at|back in|back into|back at)\b/i.test(s);
        if (PUT.test(s) && into) { const k = ['car', 'home'].find(p => PLACE_WORDS[p].test(s)); if (k) { out[item.id] = k; continue; } }
        if (TAKE.test(s) || /\b(into|in) (his|her|their) (pocket|jacket|waistband|belt|boot|wallet|bag)\b/i.test(s)) out[item.id] = 'on';
    }
    return out;
}
