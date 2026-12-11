// Moodweaver 5 (5.1.35, her ask): the Intimacy tab fills a little on its own. The hidden line's bed: field says what an
// intimate or sensual moment showed about someone ("likes to lead", "wants to be praised"); this finds the Intimacy
// entry it names. Pure: the app reads the chat and applies the caps (one new entry a reply, six at most per person).
import { INTIMACY_CATEGORIES, MOODS } from '../../data/catalogue.js';

const STOP = new Set(['the', 'and', 'with', 'for', 'her', 'his', 'their', 'them', 'him', 'she', 'they', 'likes', 'like', 'wants', 'want', 'being', 'to', 'be', 'of', 'a', 'an', 'in', 'on', 'it', 'is', 'who']);
const stem = w => w.replace(/(ing|ed|es|s)$/, '').slice(0, 6);
const SAME = { control: 'lead', contro: 'lead', charge: 'lead', command: 'lead', comman: 'lead', leads: 'lead', obey: 'told', obeys: 'told', yield: 'give', surren: 'give', submit: 'give', follow: 'follow', follow: 'follow' };
const norm = w => SAME[w] ?? SAME[stem(w)] ?? stem(w);
const words = t => String(t ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
let index = null;
function build() {
    index = MOODS.filter(m => INTIMACY_CATEGORIES.has(m.category)).map(m => ({ id: m.id, cue: new Set(words(m.cue).map(norm)), names: [...String(m.label ?? '').split('/'), m.id.replace(/_/g, ' ')].map(x => x.replace(/\(.*?\)/g, '').trim().toLowerCase()).filter(Boolean) }));
    return index;
}
// The entry a few words name, or null. A whole name in the words wins; else most of a name's words.
export function bedId(text) {
    const t = ` ${String(text ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ')} `, ws = new Set(words(text));
    let best = null, score = 0;
    for (const e of index ?? build()) for (const n of e.names) {
        if (n.length > 3 && t.includes(` ${n} `)) { const s = 2 + n.length / 100; if (s > score) { best = e.id; score = s; } continue; }
        const nw = words(n); if (!nw.length) continue;
        const hit = nw.filter(w => ws.has(w) || [...ws].some(x => x.length > 4 && (x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5))))).length / nw.length;
        if (hit >= 0.67 && hit > score) { best = e.id; score = hit; }
    }
    // Else its description: two or more of the words, and most of what the report said.
    if (!best) { const mine = [...ws].map(norm); for (const e of index) { const n = mine.filter(w => e.cue.has(w)).length, a = n / Math.max(1, mine.length), b = n / Math.max(1, e.cue.size), sc = a + b; if (n >= 2 && a >= 0.6 && b >= 0.4 && sc > score) { best = e.id; score = sc; } } }
    return best;
}
// reports: [[pos, [{ who, text }]]] oldest first. isWho(name) says if a report line is this person. have: ids already
// set (>0) by hand; drop: ids she took off. Returns [{ id, pos, text }], at most one new a reply, max in all.
export function storyBed(reports = [], isWho = () => false, { have = new Set(), drop = new Set(), max = 6 } = {}) {
    const out = [];
    for (const [pos, list] of reports) {
        if (out.length >= max) break;
        for (const x of list) {
            if (!isWho(x.who)) continue;
            const id = bedId(x.text); if (!id || have.has(id) || drop.has(id) || out.some(o => o.id === id)) continue;
            out.push({ id, pos, text: x.text }); break;
        }
    }
    return out;
}
// An intimate or sensual moment, from the scene's words: sex, undressing, kissing, and the sensual side too (a massage,
// hands on bare skin, a nightdress, someone's lap). Used to ask the bed: field and to let the Intimacy tab be sent.
export const SENSUAL_SCENE = /\b(massag\w*|rubb(?:ed|ing) (?:his|her|their|my|your)|rubs? (?:his|her|their|my|your)|caress\w*|strok(?:ed|ing) (?:his|her|their|my|your)|nightdress|nightgown|negligee|lingerie|garters?|stockings?|bare (?:skin|shoulders?|back|legs?|feet|chest|thighs?)|(?:in|on|into) (?:his|her|their|my|your) lap|neck (?:kiss\w*|bit\w*)|breath on (?:his|her|their) (?:neck|ear|skin))\b/i;
