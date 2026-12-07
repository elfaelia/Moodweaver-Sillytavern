// 3.11.0 evidence (her idea): the real things a crime leaves behind, one box each, so the story has something to
// hide, find, move or destroy. Typed on the Crime page or logged by the story on the hidden line ("evidence: left
// photos of Kate / the Dark Room"; "found photos"; "destroyed the knife"). Read back from the chat each time, so a
// swipe takes it with it. No dice: nobody finds anything by chance; how well it's hidden says what search could.
// Data and pure functions; app/replies.js feeds them.
import { pt } from './util.js';
import { secretKey } from './secrets.js';
import { crimeName } from './crimes.js';
import { spotHere } from './inventory.js';

// [id, label, how much finding it tells: 'suspects' or 'knows', words that name it]
export const EVIDENCE_TYPES = [
    ['photos', 'Photos or recordings', 'knows', /\b(?:photo\w*|polaroids?|pictures?|snapshots?|negatives?|film|tapes?|videos?|recordings?|footage|camera roll)\b/i],
    ['weapon', 'Weapon', 'suspects', /\b(?:knife|knives|gun|pistol|revolver|rifle|blade|razor|hammer|rope|wire|bat|weapon|syringe|needle)\b/i],
    ['trophy', 'Trophy or keepsake', 'suspects', /\b(?:trophy|trophies|keepsakes?|souvenirs?|necklace|ring|locket|bracelet|earrings?|lock of hair|hair|clothes|panties|underwear|shoes?|scarf|wallet|purse)\b/i],
    ['remains', 'Remains', 'knows', /\b(?:body|bodies|remains|bones?|skull|corpse|teeth|ashes|grave)\b/i],
    ['papers', 'Papers or records', 'suspects', /\b(?:papers?|letters?|diary|journal|notebook|ledger|files?|records?|receipts?|documents?|list|notes?|passport|licen[cs]e)\b/i],
    ['tools', 'Tools or paraphernalia', 'suspects', /\b(?:tools?|chloroform|drugs?|pills|vials?|chains?|cuffs|handcuffs|tape|duct tape|zip ties|gloves|tarps?|shovel|bleach|kit|paraphernalia)\b/i],
    ['traces', 'Traces', 'suspects', /\b(?:blood|stains?|fibres?|fibers?|prints?|fingerprints?|smell|scent|residue|traces?|footprints?|tyre tracks|tire tracks)\b/i],
];
export const TYPE_BY = Object.fromEntries(EVIDENCE_TYPES.map(t => [t[0], t]));
export const evidenceLabel = id => TYPE_BY[id]?.[1] ?? 'Evidence';
// Where it stands. Found: the player's character came across it. Taken: she has it now (a hold over him).
export const EV_STATES = [['hidden', 'Hidden'], ['found', 'Found'], ['taken', 'Taken'], ['destroyed', 'Destroyed'], ['police', 'With the police']];
// How well it's hidden, which says what kind of search could find it (realistic, never by chance).
export const HIDES = [['deep', 'Well hidden', 'somewhere only he goes; only a deliberate search of that exact place could turn it up'],
    ['hidden', 'Hidden', 'put away; a real search of where it is could turn it up'],
    ['careless', 'Careless', 'left where someone in that place could notice it']];
// Traces fade: blood washes out and a smell clears. Chat messages, about twelve replies. Photos and bones never do.
export const FADE_AFTER = 24;
const LIVE = new Set(['hidden', 'found', 'taken']);
export const isLive = e => LIVE.has(e.state) && !e.faded;

const STOP = new Set(['the', 'and', 'a', 'an', 'of', 'from', 'with', 'his', 'her', 'their', 'to', 'in', 'at', 'on', 'for', 'by', 'some', 'all', 'it', 'its', 'that', 'this']);
export const evWords = t => String(t ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
const STEP = /^(left|leaves|kept|keeps|hid|hides|hidden|found|finds|took|takes|taken|destroyed|destroys|burned|burnt|burns|dumped|dumps|got rid of|gets rid of|cleaned|cleans|moved|moves|police|seized|handed in|turned in|visited|visits|checked on|checks on)\b/i;
const ACT = [[/^(found|finds)/i, 'found'], [/^(took|takes|taken)/i, 'taken'], [/^(destroyed|destroys|burned|burnt|burns|dumped|dumps|got rid of|gets rid of|cleaned|cleans)/i, 'destroyed'],
    [/^(moved|moves)/i, 'moved'], [/^(police|seized|handed in|turned in)/i, 'police'], [/^(visited|visits|checked on|checks on)/i, 'visited'], [/^(left|leaves|kept|keeps|hid|hides|hidden)/i, 'left']];
export const typeOf = text => EVIDENCE_TYPES.find(t => t[3].test(text))?.[0] ?? 'traces';

// One hidden-line item: "left photos of Kate / the Dark Room", "found the photos, he knows", "moved photos to the
// bunker", "destroyed the knife". Returns { act, text, where, heKnows } or null.
export function parseEvidence(item) {
    const raw = String(item ?? '').trim(); const m = raw.match(STEP); if (!m) return null;
    const act = ACT.find(([re]) => re.test(m[1]))[1];
    let rest = raw.slice(m[0].length).replace(/^[\s:,-]+/, '');
    const heKnows = /\b[a-z]+ knows\b|\bseen\b|\bcaught (her|him|them)\b/i.test(rest);
    rest = rest.replace(/,?\s*\b[a-z]+ knows\b.*$|,?\s*\bseen\b.*$|,?\s*\bcaught (her|him|them)\b.*$/i, '').trim();
    let [text, where = ''] = rest.split('/').map(s => s.trim());
    if (act === 'moved') { const to = text.match(/^(.*?)\s+(?:to|into|in)\s+(.+)$/i); if (to) { text = to[1]; where = where || to[2]; } }
    if (evWords(text).length < 1) return null;
    return { act, text: text.slice(0, 100), where: where.slice(0, 60), heKnows };
}
// Typed items: [{ t, type, crime, where, hide, trophy }], at most 20.
export function cleanEvidence(v) {
    return (Array.isArray(v) ? v : []).map(x => ({ t: String(x?.t ?? '').replace(/[<>\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100),
        type: TYPE_BY[x?.type] ? x.type : typeOf(x?.t), crime: /^[a-z0-9]{1,12}$/.test(x?.crime ?? '') ? x.crime : '',
        where: String(x?.where ?? '').replace(/[<>\n]/g, ' ').trim().slice(0, 60), hide: HIDES.some(h => h[0] === x?.hide) ? x.hide : 'hidden', trophy: x?.trophy === true })).filter(x => x.t).slice(0, 20);
}
// Your taps: { key: { state, pos, heKnows, knowsAt, hide, trophy, type, crime, where, gone } }, at most 40.
export function cleanEvidenceSet(v) {
    const out = {};
    for (const [k, x] of Object.entries(v && typeof v === 'object' ? v : {}).slice(0, 40)) {
        if (!/^[a-z0-9]{1,12}$/.test(k) || !x || typeof x !== 'object') continue;
        const y = { state: EV_STATES.some(s => s[0] === x.state) ? x.state : undefined, pos: Number.isFinite(x.pos) ? x.pos : undefined,
            heKnows: typeof x.heKnows === 'boolean' ? x.heKnows : undefined, knowsAt: Number.isFinite(x.knowsAt) ? x.knowsAt : undefined,
            hide: HIDES.some(h => h[0] === x.hide) ? x.hide : undefined, trophy: typeof x.trophy === 'boolean' ? x.trophy : undefined,
            type: TYPE_BY[x.type] ? x.type : undefined, crime: /^[a-z0-9]{1,12}$/.test(x.crime ?? '') ? x.crime : undefined,
            where: typeof x.where === 'string' ? x.where.replace(/[<>\n]/g, ' ').trim().slice(0, 60) : undefined,
            note: typeof x.note === 'string' ? x.note.replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300) : undefined, gone: x.gone === true || undefined };
        out[k] = Object.fromEntries(Object.entries(y).filter(([, v2]) => v2 !== undefined));
    }
    return out;
}
// The crime an item belongs to: the one sharing most words, else the newest at or before it.
function crimeFor(text, crimes, pos) {
    // The crime logged in the same reply wins a tie, so a later crime naming the same person doesn't take it over.
    const ws = evWords(text); let best = null, score = 0;
    for (const c of crimes) { const n = ws.filter(w => c.words.some(y => y === w || (w.length > 4 && y.startsWith(w.slice(0, 5))))).length + (pos >= 0 && (c.pos === pos || c.chainAt?.includes(pos)) ? 0.5 : 0); if (n > score) { best = c; score = n; } }
    return best?.key ?? [...crimes].filter(c => c.pos <= pos).sort((a, b) => b.pos - a.pos)[0]?.key ?? '';
}
const matchItem = (text, items) => { const ws = evWords(text); let best = null, score = 0;
    for (const x of items) { const n = ws.filter(w => x.words.includes(w) || x.words.some(y => w.length > 4 && y.startsWith(w.slice(0, 5)))).length; if (n > score) { best = x; score = n; } }
    return best; };

// How well someone covers up: from who they are (skills and traits, crimes.js coverOf), who has their back, and
// whether they're rushed (real heat). No dice: the same person in the same spot always gets the same result.
export function coverUp(cover, support = 'none', heatLevel = 0) {
    const score = (1 - cover.factor) * 10 + (support === 'strong' ? 2 : support === 'some' ? 1 : 0) - (heatLevel >= 2 ? 1.5 : 0);
    return score >= 1 ? 'clean' : 'traces';
}
// logged: [{ pos, item }] from the chat, oldest first; typed: cleanEvidence; set: cleanEvidenceSet; crimes: crimeList;
// cover: coverOf(st); support: crimeCover; heatAt: pos -> heat level then; now: newest chat position.
export function evidenceList({ logged = [], typed = [], set = {}, crimes = [], cover = { factor: 1 }, support = 'none', heatAt = () => 0, now = 0 } = {}) {
    const out = [], byKey = new Map();
    const add = (x) => { if (byKey.has(x.key)) return byKey.get(x.key); byKey.set(x.key, x); out.push(x); return x; };
    const make = (t, pos, by, extra = {}) => ({ key: secretKey(`ev ${t}`), t, words: evWords(t), type: typeOf(t), crime: crimeFor(t, crimes, pos), where: '', hide: 'hidden', trophy: false,
        state: 'hidden', pos, at: pos, by, heKnows: false, knowsAt: -1, cover: '', coverAt: -1, visited: -1, ...extra });
    typed.forEach((x, i) => add({ ...make(x.t, -1, 'you'), type: x.type, crime: x.crime || crimeFor(x.t, crimes, now), where: x.where, hide: x.hide, trophy: x.trophy || x.type === 'trophy', line: i }));
    for (const { pos, item } of logged) {
        const e = parseEvidence(item); if (!e) continue;
        let x = e.act === 'left' ? null : matchItem(e.text, out);
        if (!x) { if (!['left', 'found', 'taken', 'police'].includes(e.act)) continue; x = add({ ...make(e.text, pos, 'story'), trophy: typeOf(e.text) === 'trophy' }); }
        if (e.where) x.where = e.where;
        if (e.act === 'found' || e.act === 'taken' || e.act === 'police') { x.state = e.act; x.at = pos; }
        if (e.heKnows && !x.heKnows) { x.heKnows = true; x.knowsAt = pos; }
        if (e.act === 'visited') x.visited = pos;
        if (e.act === 'destroyed' || e.act === 'moved') {
            const how = coverUp(cover, support, heatAt(pos));
            if (e.act === 'destroyed') { x.state = 'destroyed'; x.at = pos; }
            x.cover = how; x.coverAt = pos;
            // A rushed or clumsy clean-up leaves traces of its own where it happened.
            if (how === 'traces') add({ ...make(`traces of getting rid of ${x.t}`, pos, 'cover'), type: 'traces', crime: x.crime, where: x.where });
        }
    }
    return out.filter(x => !set[x.key]?.gone).map(x => {
        const mine = set[x.key] ?? {}, later = (mine.pos ?? -2) >= x.at;
        const y = { ...x, note: mine.note ?? '', type: mine.type ?? x.type, crime: mine.crime ?? x.crime, where: mine.where ?? x.where, hide: mine.hide ?? x.hide, trophy: mine.trophy ?? x.trophy,
            state: mine.state && later ? mine.state : x.state, at: mine.state && later ? mine.pos : x.at,
            heKnows: mine.heKnows ?? x.heKnows, knowsAt: mine.heKnows === true ? (mine.knowsAt ?? -1) : x.knowsAt };
        y.faded = y.type === 'traces' && y.state === 'hidden' && y.pos >= 0 && now - y.pos > FADE_AFTER;
        return y;
    });
}
// What the player's character finding things does to a crime: the most telling find decides (never lowers).
const HER_RANK = { unaware: 0, suspects: 1, knows: 2, helped: 3 };
export function raiseHer(her, items) {
    let best = her;
    for (const e of items) if (['found', 'taken', 'police'].includes(e.state)) { const tells = TYPE_BY[e.type]?.[2] ?? 'suspects'; if (HER_RANK[tells] > HER_RANK[best]) best = tells; }
    return best;
}
// Who finds comfort in keepsakes: collectors, the obsessive, fixated or sadistic, and the narcissistic who like proof.
const KEEPERS = ['obsessive', 'obsessive_personality', 'fixated', 'collector', 'sadistic_personality', 'sadistic', 'narcissistic', 'high_functioning_narcissist', 'grandiose_narcissist', 'malignant_narcissism', 'psychopathic', 'sentimental', 'nostalgic', 'possessive', 'voyeur', 'monomania'];
export const keepsTrophies = (st, pick = 'auto') => pick === 'yes' ? true : pick === 'no' ? false : KEEPERS.some(id => (st?.moods?.[id] ?? 0) >= 41);

const nearText = (words, text) => { const t = ` ${String(text ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ')} `; return words.length && words.filter(w => t.includes(` ${w}`)).length >= Math.min(2, words.length); };
export const evidenceNear = (e, text) => nearText(e.words, text) || nearText(evWords(e.where), text) || spotHere(e.where, text);
const RECENT = 4;
// The lines Claude reads, at most three. Nothing unless the player's words or the newest replies touch an item, it
// just moved, or (rarely) a keeper's keepsakes call under strain. said: the player's newest message.
export function evidenceLines({ items = [], crimes = [], n, u, said = '', scene = '', now = 0, stressLevel = 0, keeper = false }) {
    const out = [], N = pt(n), U = pt(u), crimeOf = e => crimes.find(c => c.key === e.crime);
    const what = e => `${pt(e.t)}${e.note ? ` (${pt(e.note)})` : ''}${e.where ? `, ${pt(e.where)}` : ''}${crimeOf(e) ? `, from the ${pt(crimeName(crimeOf(e)).toLowerCase())} (${pt(crimeOf(e).what)})` : ''}`;
    const hideLine = e => ` It is ${HIDES.find(h => h[0] === e.hide)[2].replace('he goes', `${N} goes`)}.`;
    const seen = new Set(), push = (e, line) => { if (seen.has(e.key) || out.length >= 3) return; seen.add(e.key); out.push(line); };
    for (const e of items) {
        if (e.coverAt >= 0 && now - e.coverAt <= RECENT) push(e, e.cover === 'clean' ? `${N} dealt with ${pt(e.t)}, and it was clean: nothing of it is left to find.` : `${N} dealt with ${pt(e.t)}, but in a hurry: it left traces${e.where ? ` at ${pt(e.where)}` : ''} that ${N} may not have noticed.`);
        else if (['found', 'taken'].includes(e.state) && now - e.at <= RECENT) push(e, `${U} has ${e.state === 'taken' ? 'taken' : 'found'} evidence: ${what(e)}. ${e.heKnows ? `${N} knows, and it changes how ${N} watches and handles ${U}, the way ${N} would.` : `${N} doesn't know yet, so ${N} acts as if it is still safe.`}`);
        else if (e.heKnows && e.knowsAt >= 0 && now - e.knowsAt <= RECENT) push(e, `${N} has worked out ${U} found ${what(e)}. It changes how ${N} watches and handles ${U}, the way ${N} would.`);
        else if (e.state === 'police' && now - e.at <= RECENT) push(e, `The police have ${what(e)}. It brings them closer, at the pace the story sets.`);
    }
    for (const e of items.filter(isLive)) {
        if (seen.has(e.key)) continue;
        // Hidden items come near only by the player's own words (the scene also holds his replies, and a callback
        // shouldn't feed itself); found or taken ones by the newest replies too.
        if (!(evidenceNear(e, said) || (e.state !== 'hidden' && evidenceNear(e, scene)))) continue;
        push(e, e.state === 'hidden' ? `Evidence the scene comes near: ${what(e)}, hidden.${hideLine(e)} ${N} knows exactly where it is.`
            : `Evidence the scene comes near: ${what(e)}. ${U} ${e.state === 'taken' ? 'has it' : 'found it'}; ${e.heKnows ? `${N} knows.` : `${N} doesn't know.`}`);
    }
    // Keepsakes as comfort, for someone it would comfort: now and then under strain, never two replies running.
    const keeps = items.filter(e => isLive(e) && e.state === 'hidden' && e.trophy);
    if (keeper && keeps.length && stressLevel >= 1 && out.length < 3 && Math.floor(now / 2) % 6 === 0) {
        const e = keeps[Math.floor(now / 12) % keeps.length];
        out.push(`When the strain builds, ${N} is drawn to ${N}'s keepsakes (${pt(e.t)}${e.where ? `, ${pt(e.where)}` : ''}); going to them settles ${N}. It happens only if the scene lets ${N} get away to them.`);
    }
    return out;
}
