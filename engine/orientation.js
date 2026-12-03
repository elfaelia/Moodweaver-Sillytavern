// 3.5.0: sexuality on each profile. It decides who a person can feel attraction and romance toward, by gender:
// feelings of desire and romance the hidden line aims at someone outside it don't land, warm ones toward them read as
// friendship, and one plain line in the profile says it. Closeted: the attraction is real and kept hidden.
import { pt } from './util.js';

export const ORIENTS = [['', 'Not set'], ['straight', 'Straight'], ['gay', 'Gay'], ['bi', 'Bisexual'], ['pan', 'Pansexual']];
export const ORIENT_WORD = { straight: 'straight', gay: 'gay', bi: 'bisexual', pan: 'pansexual' };
export const cleanOrient = st => ORIENT_WORD[st?.orient] ? st.orient : '';
export const isCloseted = st => cleanOrient(st) !== '' && cleanOrient(st) !== 'straight' && st?.closeted === true;

// Feelings that are attraction or romance. Warm feelings outside this list (affectionate, devoted, caring) stay
// possible toward anyone and read as friendship toward someone a person isn't drawn to.
const ROMANCE_IDS = ['romantic', 'yearning', 'lovesick', 'worshipful', 'sweet_on_them', 'butterflies_kiss', 'melting', 'smitten', 'limerent',
    'new_relationship_energy', 'love_addiction', 'possessive_tenderness', 'wanting_to_belong_to'];
export const isRomance = m => Boolean(m) && (m.category === 'desire' || ROMANCE_IDS.includes(m.id));

// Gender from a relation word when a feeling is aimed at "her father", "his ex-wife" and so on.
const KIN_HE = /\b(father|dad|daddy|brother|son|husband|boyfriend|uncle|nephew|grandfather|grandpa|stepfather|stepson|stepbrother|king|prince|lord|sir|mr|man|boy|guy|bloke|gentleman|priest|monk)\b/i;
const KIN_SHE = /\b(mother|mum|mom|mommy|sister|daughter|wife|girlfriend|aunt|niece|grandmother|grandma|stepmother|stepdaughter|stepsister|queen|princess|lady|madam|mrs|miss|ms|woman|girl|gal|nun)\b/i;
export const kinGender = text => KIN_HE.test(text) && !KIN_SHE.test(text) ? 'he' : KIN_SHE.test(text) && !KIN_HE.test(text) ? 'she' : '';

// Is someone of this gender (he/she) inside who this person is drawn to? Unknown or non-binary on either side counts
// as yes, so nothing is blocked on a guess.
export function drawnTo(st, self, other) {
    const o = cleanOrient(st);
    if (!o || o === 'bi' || o === 'pan' || !['he', 'she'].includes(self) || !['he', 'she'].includes(other)) return true;
    return o === 'straight' ? self !== other : self === other;
}
// Attraction that a closeted person keeps hidden: toward their own gender (gay, bi or pan).
export const hiddenToward = (st, self, other) => isCloseted(st) && ['he', 'she'].includes(self) && self === other;

const NOUN = { he: ['men', 'women'], she: ['women', 'men'] };
// The profile line. Plain and short; the hidden attraction is written as what the person does with it.
export function orientLine(st, name, self) {
    const o = cleanOrient(st); if (!o) return '';
    const n = pt(name), [same, other] = NOUN[self] ?? ['their own gender', 'other genders'];
    const whom = o === 'straight' ? other : o === 'gay' ? same : o === 'pan' ? 'people of any gender' : `both ${same} and ${other}`;
    const friends = o === 'straight' ? same : o === 'gay' ? other : '';
    const base = friends ? `${n} is ${ORIENT_WORD[o]}: attraction and romance go only toward ${whom}, and warmth toward ${friends} is friendship.` : `${n} is ${ORIENT_WORD[o]}: drawn to ${whom}.`;
    return isCloseted(st) ? `${base} ${n} is closeted: the attraction to ${same} is real and hidden from everyone, and ${n} works to keep it hidden. It shows only in what slips past that guard.` : base;
}
