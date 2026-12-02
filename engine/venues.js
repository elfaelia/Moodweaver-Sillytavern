// Venue music (1.88.1): places where music is playing in the room (a club, a jazz bar, a cocktail bar, a dance, a party,
// a gig) switch the music from film score to what the characters can hear. Songs come from your playlists when their
// Spotify genres fit, then from Spotify search (by genre and the story's era, or the band named at a gig).
import { plainStory } from './scene-words.js';
import { KIND_BY_ID, VENUE_KINDS } from '../data/catalogue/venue-kinds.js';
import { VENUE_ARTISTS } from '../data/catalogue/venue-artists.js';
export { KIND_BY_ID };

// id: { label for Claude, place facts, words, genres that fit (matched inside Spotify's genre names), search genres }
export const VENUES = [
    { id: 'jazz', label: 'the band in the jazz club', places: ['jazz_club'], words: /\b(?:jazz (?:club|bar|band|trio|quartet|singer|joint)|speakeasy|piano bar|supper club|lounge singer|torch singer)\b/i,
        genres: ['jazz', 'swing', 'blues', 'bebop', 'big band', 'lounge', 'bossa nova', 'torch', 'crooner', 'adult standards', 'standards', 'easy listening', 'traditional pop', 'vocal'], search: ['jazz', 'vocal jazz', 'swing', 'blues', 'cool jazz', 'bossa nova'], clash: ['pop', 'dance', 'k-pop', 'indie', 'dream pop', 'synth', 'electro', 'electronic', 'minimal', 'alternative', 'rock', 'punk', 'metal', 'noise', 'grunge', 'hip hop', 'rap', 'trap', 'edm', 'techno', 'house', 'emo', 'industrial', 'hardcore', 'dubstep'] },
    { id: 'club', label: 'the DJ in the club', places: [], words: /\b(?:night ?club|the club\b|dance ?floor|rave|the dj\b|dj booth|strobe lights?|bass (?:thumps|pounds|drops))\b/i,
        genres: ['dance', 'house', 'techno', 'electro', 'edm', 'disco', 'trance', 'club', 'electronic', 'synthpop', 'eurodance'], search: ['dance', 'house', 'electronic', 'disco', 'techno', 'dance pop'], clash: ['folk', 'country', 'classical', 'doo-wop', 'noise', 'singer-songwriter', 'bluegrass', 'opera'] },
    { id: 'cocktail', label: 'the bar\u2019s playlist', places: [], words: /\b(?:cocktail (?:bar|lounge)|rooftop bar|wine bar|hotel bar)\b/i,
        genres: ['pop', 'dance pop', 'indie pop', 'synthpop', 'disco', 'r&b', 'neo soul', 'funk'], search: ['pop', 'dance pop', 'indie pop', 'disco', 'r&b'], clash: ['metal', 'noise', 'hardcore', 'grindcore', 'industrial', 'screamo'] },
    { id: 'dance', label: 'the band at the dance', places: ['dance_hall'], words: /\b(?:dance hall|ballroom|sock hop|prom\b|school dance|homecoming dance|the dance\b|slow dance|wedding reception)\b/i,
        genres: ['rock-and-roll', 'rockabilly', 'doo-wop', 'swing', 'big band', 'soul', 'motown', 'pop', 'rhythm and blues'], search: ['rock-and-roll', 'doo-wop', 'soul', 'motown', 'swing', 'pop'], clash: ['metal', 'punk', 'noise', 'hip hop', 'trap', 'edm', 'techno', 'grunge', 'industrial', 'emo'] },
    { id: 'party', label: 'the music at the party', places: ['party'], words: /\b(?:house party|frat party|(?:the|a|this) party\b|keg|vortex club)\b/i,
        genres: ['pop', 'dance', 'hip hop', 'rap', 'indie', 'rock', 'electro', 'punk'], search: ['pop', 'dance', 'hip hop', 'indie rock', 'electro'], clash: ['classical', 'opera', 'noise', 'drone'] },
    { id: 'gig', label: 'the band on stage', places: [], words: /\b(?:concert|gig\b|the show\b|mosh pit|crowd surf\w*|on stage|the stage\b|the band (?:plays|played|kicks|launches|tears)|front row|encore|soundcheck)\b/i,
        genres: ['rock', 'punk', 'indie', 'alternative', 'metal', 'grunge'], search: ['rock', 'punk', 'alternative rock', 'indie rock'] },
    // 1.95: the in-story radio and a jukebox use the same line-up (your songs that fit, then Spotify search), but are
    // never found by place: the story switches them on (engine/scene-words.js radioIn).
    { id: 'radio', label: 'the radio', places: [], words: /(?!)/, genres: ['pop', 'rock', 'soul', 'indie', 'r&b', 'country', 'funk', 'motown', 'singer-songwriter'], search: ['pop', 'rock', 'soul', 'indie rock', 'classic rock'] },
    { id: 'jukebox', label: 'the jukebox', places: [], words: /(?!)/, genres: ['rock', 'classic rock', 'country', 'soul', 'blues', 'pop', 'punk', 'grunge', 'motown'], search: ['classic rock', 'rock', 'soul', 'country', 'pop'] },
];
export const VENUE_BY_ID = Object.fromEntries(VENUES.map(v => [v.id, v]));
const LEFT = /\b(?:(?:leave|left|leaving|walk(?:s|ed)? out of|step(?:s|ped)? out of|outside) the (?:club|bar|party|venue|concert|gig|show|dance|pub|tavern|lounge|diner|coffee ?house|festival|rave|disco|opera|hall|church)|the (?:music|band|show|set|concert) (?:stops|stopped|ends|ended|is over)|last song)\b/i;

// The band or artist named at a gig: "a Descendents show", "seeing the Descendents", "the Misfits concert".
const NAMED = [
    /\b(?:see(?:ing)?|saw|watch(?:ing|ed)?|at|to|for) (?:a |an |the )?((?:[A-Z][\w'\u2019&.!-]*)(?: (?:[A-Z][\w'\u2019&.!-]*|of|the|and|&)){0,4}) (?:concert|gig|show|set)\b/,
    /\b(?:concert|gig|show|set) (?:by|from|of) (?:the )?((?:[A-Z][\w'\u2019&.!-]*)(?: (?:[A-Z][\w'\u2019&.!-]*|of|the|and|&)){0,4})/,
    /\b((?:[A-Z][\w'\u2019&.!-]*)(?: (?:[A-Z][\w'\u2019&.!-]*|of|the|and|&)){0,4}) (?:take|took|takes|hit|hits) the stage\b/,
];
const NOT_NAMES = /^(?:The|A|An|His|Her|Their|This|That|Friday|Saturday|Sunday|Monday|Tuesday|Wednesday|Thursday|Tonight|Last|First|School|Prom|Halloween|Christmas|New Year)$/;
export function artistIn(text) {
    const t = plainStory(text);
    for (const re of NAMED) { const m = t.match(re); if (m && m[1] && !NOT_NAMES.test(m[1].trim())) return m[1].replace(/^the\s+/i, '').trim(); }
    return '';
}

// Which venue the scene is in: a place fact first, else the newest of the last few messages to name one. A message that
// has them leaving (or the music stopping) ends it. texts: newest first. Returns { id, artist } or null.
// 2.3.8: and what kind of place it is (a goth club, a dive bar, an orchestra), from data/catalogue/venue-kinds.js.
const DEVICE = ['radio', 'jukebox'];
// The kind the newest of these texts names: of a venue (of), or of any place (not a radio or jukebox's station).
export function kindIn(texts = [], of = '') {
    for (const t of texts.slice(0, 4)) { const k = VENUE_KINDS.find(x => (of ? x.of === of : !DEVICE.includes(x.of)) && x.words.test(t)); if (k) return k.id; }
    return '';
}
const BACKGROUND = new Set(['cafe', 'shop', 'restaurant', 'gym']);
export function venueNow(places = new Set(), texts = []) {
    for (const v of VENUES) if (v.places.some(p => places.has(p))) return { id: v.id, kind: kindIn(texts, v.id), artist: v.id === 'gig' ? texts.slice(0, 4).map(artistIn).find(Boolean) ?? '' : '' };
    const recent = texts.slice(0, 4);
    for (const [i, t] of recent.entries()) {
        if (LEFT.test(t)) return null;
        const k = VENUE_KINDS.find(x => !DEVICE.includes(x.of) && x.words.test(t)), v = k ? VENUE_BY_ID[k.of] : VENUES.find(x => x.words.test(t)); if (!v) continue;
        // 2.3.9: "the band plays" says only that a band is playing. When an earlier message put them somewhere (a jazz
        // bar, a goth club), the band is that place's band, not a rock gig.
        if (v.id === 'gig' && !k && !artistIn(t)) {
            for (const u of texts.slice(i + 1)) {
                if (LEFT.test(u)) break;
                const k2 = VENUE_KINDS.find(x => !DEVICE.includes(x.of) && x.words.test(u)), v2 = k2 ? VENUE_BY_ID[k2.of] : VENUES.find(x => x.id !== 'gig' && x.words.test(u));
                if (v2) return { id: v2.id, kind: k2?.id ?? '', artist: '' };
            }
        }
        // 2.4.3: a caf\u00e9, shop, restaurant or gym named in passing (a coffee at the bar) doesn't move them out of a
        // music venue an earlier message put them in: the jazz bar stays the jazz bar.
        if (k && BACKGROUND.has(k.id)) for (const u of texts.slice(i + 1)) {
            if (LEFT.test(u)) break;
            const k2 = VENUE_KINDS.find(x => !DEVICE.includes(x.of) && !BACKGROUND.has(x.id) && x.words.test(u)), v2 = k2 ? VENUE_BY_ID[k2.of] : VENUES.find(x => x.words.test(u));
            if (v2) return { id: v2.id, kind: k2?.id ?? '', artist: '' };
        }
        const kind = k?.id || kindIn(texts, v.id);
        const artist = artistIn(t) || (v.id === 'gig' ? texts.slice(0, 4).map(artistIn).find(Boolean) ?? '' : '');
        return { id: artist ? 'gig' : v.id, kind: artist ? '' : kind, artist };
    }
    return null;
}
// What Claude is told is playing there.
export const venueLabel = v => (v.artist ? `${v.artist}, live on stage,` : KIND_BY_ID[v.kind]?.label ?? VENUE_BY_ID[v.id]?.label ?? 'the music in the room');
// 2.3.9: a song whose Sound clashes with the venue (noise rock in a jazz bar) never plays there, unless it also fits.
export const clashesVenue = (genres = [], venue) => { const v = VENUE_BY_ID[venue]; return Boolean(v?.clash) && (genres ?? []).some(g => v.clash.some(x => String(g).toLowerCase().includes(x))) && !fitsVenue(genres, venue); };
// Your songs whose Spotify genres fit the venue.
export const fitsVenue = (genres = [], venue) => (genres ?? []).some(g => VENUE_BY_ID[venue]?.genres.some(x => String(g).toLowerCase().includes(x)));
// Spotify search lines: the artist, or the venue's genres within the story's era.
// 2.4.3: led by well-known artists of that kind of place who had started by the story's era (data/catalogue/
// venue-artists.js), four of them, then two genre searches whose results are checked against the place.
// Returns [{ q, seed }]: seed is true for an artist search, whose songs count as fitting without a check.
export function searchesFor(venue, artist = '', eraEnd = 0, kind = '') {
    if (artist) return [{ q: `artist:"${artist}"`, seed: true }, { q: artist, seed: true }];
    const years = eraEnd ? ` year:${Math.max(1900, eraEnd - 25)}-${eraEnd}` : '';
    const seeds = (VENUE_ARTISTS[kind] ?? VENUE_ARTISTS[venue] ?? []).map(x => x.split(':')).filter(([, y]) => !eraEnd || Number(y) <= eraEnd);
    // start: the year they began, so a long-gone artist's songs count in the era even on a later reissue.
    const picks = seeds.map(a => [Math.random(), a]).sort((p, q) => p[0] - q[0]).slice(0, 4).map(([, [a, y]]) => ({ q: `artist:"${a}"`, seed: true, artist: a, start: Number(y) }));
    const genres = (KIND_BY_ID[kind]?.search ?? VENUE_BY_ID[venue]?.search ?? []).slice(0, picks.length >= 3 ? 2 : 5).map(g => ({ q: `genre:"${g}"${years}`, seed: false }));
    return [...picks, ...genres];
}
// Search results that are never what a place would play: karaoke and tribute versions, study-and-sleep filler.
export const JUNK_TRACK = /\b(?:karaoke|in the style of|tribute|made famous|originally performed|backing track|instrumental version|lullaby|lullabies|8-bit|nightcore|sped up|slowed|for (?:studying|study|sleep|sleeping|relaxing|relaxation|work|dogs|babies)|white noise|music box)\b/i;
// Whether a searched song's artist genres suit the place: they fit the kind (or the venue) and don't clash with it.
export function genresSuit(genres = [], venue, kind = null) {
    if (!genres?.length) return false;
    return kind ? kind.fit.some(f => genres.some(g => g.includes(f))) && !genres.some(g => (kind.clash ?? []).some(c => g.includes(c)) && !kind.fit.some(f => g.includes(f)))
        : fitsVenue(genres, venue) && !clashesVenue(genres, venue);
}
// The same artist, loosely: "the Descendents" and "Descendents", any of a track's artists.
const bare = x => String(x ?? '').toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
export const artistMatch = (artists, name) => { const n = bare(name); return Boolean(n) && String(artists ?? '').split(/,\s*/).some(a => bare(a) === n); };

