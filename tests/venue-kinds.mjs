// Kinds of place (2.3.8): the story's words find the right kind, everyday words find none, and clashes hold.
// usage: node tests/venue-kinds.mjs
import { clashesVenue, fitsVenue, venueNow, kindIn } from '../engine/venues.js';
import { radioIn } from '../engine/scene-words.js';
import { KIND_BY_ID, VENUE_KINDS, clashesKind } from '../data/catalogue/venue-kinds.js';
let bad = 0; const want = (got, exp, what) => { if (got !== exp) { bad++; console.log(`✗ ${what}: got ${got}, wanted ${exp}`); } };
const place = { 'They push through the door of the goth club.': 'goth', 'He takes her to a dive bar off Route 9.': 'dive', 'The orchestra tunes up at the philharmonic.': 'classical',
    'At the frat party someone starts a keg stand.': 'frat', 'A cover band grinds through the hits.': 'barband', 'They hang out with the goth kids behind the cemetery.': 'goth',
    'The drag queens strut across the gay bar.': 'gaybar', 'They sit in the pub.': 'pub', 'The go-go dancers shimmy in their cages.': 'gogo', 'Bodies slam in the circle pit at the metal show.': 'metal' };
for (const [t, k] of Object.entries(place)) want(venueNow(new Set(), [t])?.kind ?? '', k, t);
for (const t of ['He walks into the kitchen and pours coffee.', 'What is happening to me?', 'She squats down by the fire.', 'He reads her medical charts.', 'She has a twist in her plot.', 'Deep cuts on his arm.']) want(venueNow(new Set(), [t])?.id ?? '', '', t);
want(kindIn(['He flips the dial to the oldies station.'], 'radio'), 'oldies', 'oldies'); want(kindIn(['They sit at the counter of the diner.'], 'jukebox'), 'diner', 'diner');
for (const t of ['She switches the radio on.', 'He tunes the radio to an oldies station.', 'She turns on the radio.']) want(radioIn(t), 'on', t);
for (const t of ['She turns off the radio.', 'He switches the radio off.']) want(radioIn(t), 'off', t);
want(clashesKind(['dance pop'], KIND_BY_ID.goth), true, 'pop at goth'); want(clashesKind(['synthpop'], KIND_BY_ID.goth), false, 'synthpop at goth');
// 2.4.3: a waitress, a coffee or a band in a jazz bar keeps it the jazz bar.
want(venueNow(new Set(), ['The waitress sets two drinks down at their table.', 'They slide into a booth at the jazz bar.'])?.id ?? '', 'jazz', 'waitress at the jazz bar');
want(venueNow(new Set(), ['They grab a coffee at the cafe counter by the stage.', 'The jazz club is smoky.'])?.id ?? '', 'jazz', 'cafe counter in a jazz club');
want(clashesVenue(['indie pop', 'dream pop'], 'jazz'), true, 'The xx at a jazz bar'); want(fitsVenue(['adult standards'], 'jazz'), true, 'crooner at a jazz bar');
want(new Set(VENUE_KINDS.map(k => k.heard)).size, VENUE_KINDS.length, 'unique Heard in names');
console.log(bad ? `${bad} problems` : `All passed (${VENUE_KINDS.length} kinds).`); process.exit(bad ? 1 : 0);
