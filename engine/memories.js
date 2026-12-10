// 5.1.16 Memories (her ask, Dec 10): things a character can bring up when the scene touches them: something they
// said, something that happened to them, something they know. One a line on their profile. A memory is offered only
// when the player's message or the last reply uses one of its telling words, at most one a reply, as something they
// *can* bring up; after it's offered it rests, longer once a reply has used it. Code decides when it's in reach,
// Claude decides whether he'd say it.
const STOP = new Set(('about above after again against also always another anything around because been before being below between both but came '
    + 'cannot come could does doing done down each even ever every from going gone have having here himself herself into just know like made make '
    + 'many might more most much must never only other over said same says should since some something still such than that their them then there '
    + 'these they thing things think this those though through thought told under until upon very want were what when where which while will with '
    + 'turn turned turns look looked looks back away take took give gave hand hands face eyes room door time night little feel felt keep kept left right still around head voice smile smiled moment while into onto against close closer tell asked asks answer open opened walk walked stand stood sits hold held reach reached watch watched sound slow slowly quiet quietly long last first next good well much knew seem seemed '
    + 'would your yours ours mine shall once said whose whom isn\'t wasn\'t didn\'t don\'t can\'t won\'t he\'d she\'d they\'d i\'ve you\'re').split(' '));
export const MEMORY_CHANCE = { rare: 0.3, some: 0.6, often: 0.9 };
export const MEMORY_REST = 6, MEMORY_USED_REST = 20;
const stem = w => w.replace(/'s$/, '').replace(/(?:ing|ed|es|s|ly)$/, '').slice(0, 6);
export const memoryWords = text => [...new Set((String(text ?? '').toLowerCase().match(/[a-z']{4,}/g) ?? []).filter(w => !STOP.has(w)).map(stem).filter(w => w.length >= 4))];
// 5.1.16 (her ask): Memories have their own page and kinds, because the list will get big. Each one is
// { id, k: kind, t: text, w: extra words that bring it up (optional) }. The kind only changes how the note introduces it.
export const MEMORY_KINDS = [['dialogue', 'Dialogue', 'something said to them or by them'], ['event', 'Events', 'something that happened'], ['document', 'Documents', 'a letter, record, report or anything written'], ['other', 'Other', 'anything else they know or carry']];
const KIND = new Set(MEMORY_KINDS.map(k => k[0]));
export const MEMORY_MAX = 120, MEMORY_LEN = 2000;
const clip = (x, n) => String(x ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
export function cleanMemories(list, old) {
    const out = (Array.isArray(list) ? list : []).filter(m => m && typeof m === 'object').map(m => ({ id: clip(m.id, 24) || newMemId(), k: KIND.has(m.k) ? m.k : 'other', t: clip(m.t, MEMORY_LEN), w: clip(m.w, 160) })).filter(m => m.t);
    // An older free-text box (test builds only) becomes rows; a line in quotes reads as dialogue.
    if (!out.length && old) for (const [i, l] of String(old).split(/\n+/).map(x => x.trim().replace(/^[-*\u2022]\s*/, '')).filter(Boolean).entries()) out.push({ id: `o${i}`, k: /^["\u201c]/.test(l) ? 'dialogue' : 'other', t: clip(l, MEMORY_LEN), w: '' });
    return out.slice(0, MEMORY_MAX);
}
let memSeq = 0;
export const newMemId = () => `m${Date.now().toString(36)}${(memSeq++).toString(36)}`;
export const memoriesOf = st => cleanMemories(st?.memoryList, st?.memories);
const hashOf = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
// text: what the scene says now (her message and the last reply). shown: { [memory]: { at, used } } by turn.
export function pickMemory(st, text, { turn = 0, shown = {}, chance = 'some' } = {}) {
    const said = new Set(memoryWords(text)), p = MEMORY_CHANCE[chance] ?? MEMORY_CHANCE.some;
    const hits = memoriesOf(st).map(m => {
        const last = shown[m.id], rest = last ? (last.used ? MEMORY_USED_REST : MEMORY_REST) : 0;
        if (last && last.at !== turn && turn - last.at < rest) return null;
        const own = memoryWords(m.t).filter(w => said.has(w)), extra = memoryWords(m.w).filter(w => said.has(w) && !own.includes(w));
        return own.length || extra.length ? { ...m, text: m.t, words: [...own, ...extra], score: own.length + 2 * extra.length } : null;
    }).filter(Boolean).sort((a, b) => b.score - a.score);
    if (!hits.length) return null;
    // Swipe-stable chance: the same turn always rolls the same way.
    if ((hashOf(`${turn}|offer`) % 1000) / 1000 >= p) return null;
    // 5.1.18 (her ask): memories that share words or a theme take turns instead of the best match winning every time.
    // Every touched memory can be picked; a closer match weighs more, one offered lately (not yet rested out of the
    // 60-reply record) weighs a third as much.
    const weight = h => h.score * (shown[h.id] ? 1 / 3 : 1), total = hits.reduce((s, h) => s + weight(h), 0);
    let roll = ((hashOf(`${turn}|pick`) % 10000) / 10000) * total;
    for (const h of hits) { roll -= weight(h); if (roll <= 0) return h; }
    return hits[0];
}
// Did a reply use the memory? Two or more of its telling words in the reply (or all of them, if it has fewer).
export function memoryUsed(memory, reply) {
    const words = memoryWords(memory?.t ?? memory), said = new Set(memoryWords(reply)), hit = words.filter(w => said.has(w)).length;
    return words.length > 0 && hit >= Math.min(2, words.length);
}
const OPENER = { dialogue: n => `Words from ${n}'s past that this moment touches`, event: n => `Something that happened in ${n}'s past that this moment touches`, document: n => `Something written that ${n} knows of (a letter, record or paper) that this moment touches`, other: n => `Something ${n} knows or carries from the past that this moment touches` };
export const memoryLine = (n, m) => `${(OPENER[m.k] ?? OPENER.other)(n)}, for ${n} to bring up only if ${n} would, in ${n}'s own way; it can just as well stay unsaid: ${String(m.t ?? m.text).replace(/\.?$/, '.')}`;
// The star on a sample line (Profile): is this line already a memory? Quotes and spacing don't count.
const bare = t => String(t ?? '').replace(/["\u201c\u201d]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
export const voiceIsMemory = (line, memory) => { const a = bare(line), b = bare(memory); return !!a && !!b && (a === b || (b.length > 20 && a.includes(b))); };
