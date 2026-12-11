// Secrets and leverage (1.79), after Crusader Kings III's secrets and hooks. Each person keeps a few secrets, one a
// line on their profile card. A secret moves hidden \u2192 suspected \u2192 known (the other person knows: a hook they hold)
// \u2192 out (everyone knows), or "used" when someone plays it against them. The story moves it by naming it on the
// hidden line ("secrets: affair suspected"); you can also tap a state. The newer of the two wins. Read back from
// the chat each time, so swiping a reply takes its step with it. Data and pure functions.
import { keyName, pt } from './util.js';
export const SECRET_STATES = ['hidden', 'suspected', 'known', 'out', 'used', 'over'];
const STOP = new Set(['the', 'and', 'that', 'this', 'with', 'from', 'about', 'they', 'their', 'them', 'his', 'her', 'was', 'were', 'has', 'had', 'have', 'not', 'for', 'who', 'what', 'when', 'into', 'once', 'still']);
const wordsOf = t => String(t ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
// A stable key for a line, so a tap or a story step stays with the secret when other lines are edited.
export const secretKey = t => { let h = 7; for (const c of String(t).toLowerCase().replace(/\s+/g, ' ').trim()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
export const cleanSecrets = v => String(v ?? '').replace(/[<>]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim().slice(0, 600);
// A short name the hidden line can use: the first six words, without a dangling "with his" at the end.
const TAIL = /\s+(a|an|the|to|of|with|his|her|their|my|your|and|for|in|on|at|from|by|about)$/i;
function titleOf(text) { let t = text.split(/\s+/).slice(0, 6).join(' ').replace(/[,.;:]+$/, ''); while (TAIL.test(t)) t = t.replace(TAIL, ''); return t; }
export function secretList(st) {
    return cleanSecrets(st?.secrets).split(/\n+/).map(x => x.trim()).filter(Boolean).slice(0, 6)
        .map(text => ({ key: secretKey(text), text, title: titleOf(text), words: wordsOf(text) }));
}
// 5.1.33: the typed secrets plus the ones the story added (added: [{ text, pos }]), minus any you removed; six at most.
export function secretListAll(st, added = []) {
    const typed = secretList(st), drop = new Set(st?.secretDrop ?? []), out = [...typed];
    for (const a of added) {
        if (out.length >= 6) break;
        const key = secretKey(a.text), words = wordsOf(a.text);
        if (drop.has(key) || out.some(x => x.key === key || sameSecret(x.words, words))) continue;
        out.push({ key, text: a.text, title: titleOf(a.text), words, added: true, pos: a.pos });
    }
    return out;
}
// Two secrets are the same when most of the shorter one's words are in the other.
export const sameSecret = (a = [], b = []) => { const [x, y] = a.length <= b.length ? [a, b] : [b, a]; if (!x.length) return false; const hit = x.filter(w => y.some(v => v === w || (w.length > 4 && v.startsWith(w.slice(0, 5))))).length; return hit >= Math.max(1, Math.ceil(x.length * 0.6)); };
// "affair suspected" or "Ruth known" \u2192 { words, state }.
// 5.1.33: "new Easterman: sleeping with his patient" is a secret the story just made ({ state: 'new', owner, text });
// "affair over" is one no longer kept (it stops being sent and moves to Past on the page).
const NEW_RX = /^new\b(?:\s+secrets?)?(?:\s+(?:for|of))?\s*([^:]{0,40}?)\s*:\s*(.{3,})$/i;
export function secretStep(item) {
    const raw = String(item ?? '').trim(), nw = raw.match(NEW_RX);
    if (nw) { const text = cleanSecrets(nw[2]).replace(/\n/g, ' ').replace(/[.;]+$/, '').slice(0, 160); return text ? { state: 'new', owner: nw[1].replace(/['\u2019]s$/i, '').trim(), text, words: wordsOf(text) } : null; }
    const t = raw.toLowerCase(), m = t.match(/\b(suspected|suspects?|known|knows|found out|out|exposed|public|used|spent|hidden|over|ended|no longer kept)\.?$/);
    if (!m) return null;
    const s = m[1], state = /^suspect/.test(s) ? 'suspected' : /^(known|knows|found out)$/.test(s) ? 'known' : /^(out|exposed|public)$/.test(s) ? 'out' : /^(used|spent)$/.test(s) ? 'used' : /^(over|ended|no longer kept)$/.test(s) ? 'over' : 'hidden';
    return { words: wordsOf(t.slice(0, m.index)), state };
}
// The secret a step means, from either list: the most words in common, at least one.
export function matchSecret(step, lists) {
    let best = null, score = 0;
    for (const [who, list] of lists) for (const s of list) {
        const n = step.words.filter(w => s.words.some(x => x === w || (w.length > 4 && x.startsWith(w.slice(0, 5))))).length;
        if (n > score) { best = { who, key: s.key }; score = n; }
    }
    return best;
}
// steps: [{ pos, who: 'n'|'u', key, state }] from the chat; set: { key: { state, pos } } tapped by hand.
// who: { key: [names] } (2.4.0), the other people in the story who know the secret too.
export function secretStates(list, steps = [], set = {}, who = 'n', knows = {}) {
    return list.map(s => {
        const story = steps.filter(x => x.who === who && x.key === s.key).at(-1), hand = set?.[s.key];
        const pick = hand && (!story || hand.pos >= story.pos) ? { ...hand, by: 'you' } : story ? { ...story, by: 'story' } : { state: 'hidden', pos: -1, by: '' };
        return { ...s, state: pick.state, at: pick.pos, by: pick.by, knows: Array.isArray(knows?.[s.key]) ? knows[s.key] : [] };
    });
}
// 3.13.15: a secret that names the other main person is one they share (his affair WITH her): they're in on it, so
// it's never "kept from" them and never a hook between them. Kept from everyone else.
const firstWord = s => String(s ?? '').trim().split(/\s+/)[0];
const escRx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const sharedSecret = (text, other) => { const f = keyName(other); return f.length >= 2 && new RegExp(`\\b${escRx(f)}(?:'s|\u2019s)?\\b`, 'i').test(String(text ?? '')); };
// "Having an affair" reads "having an affair" mid-sentence; a name at the start keeps its capital.
export function lowerStart(text, names = []) {
    const t = String(text ?? '').trim(), w = firstWord(t).replace(/['\u2019]s$/, '').toLowerCase();
    if (!/^[A-Z][a-z]/.test(t) || names.some(n => firstWord(n).toLowerCase() === w || keyName(n) === w) || /^(I|I'm|I've)$/.test(firstWord(t))) return t;
    return t.charAt(0).toLowerCase() + t.slice(1);
}
// Lines Claude reads. n: the character, u: you. mine: the character's secrets, yours: yours. scene: recent text.
// Hidden secrets go only when the scene comes near them; a secret that's out stops after OUT_FOR messages.
const OUT_FOR = 16;
export const near = (s, scene) => { const t = ` ${String(scene ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ')} `; return s.words.filter(w => t.includes(` ${w}`)).length >= Math.min(2, s.words.length); };
// present (2.4.0): names of the other people in the scene. Someone else who knows can bring a hidden secret up just by
// being there; people present who don't know are who it's kept from.
const listNames = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
// 5.1.35: the every-so-often checks go by reply number (turn); now (the chat's length) is odd at every generation, so
// "every other reply" never came and "one in three" came every message and a half.
export function secretLines({ mine = [], yours = [], n, u, scene = '', now = 0, present = [], turn = Math.floor(now / 2) }) {
    const out = [], here = new Set(present.map(x => String(x).toLowerCase()));
    const also = s => s.knows.length ? ` ${pt(listNames(s.knows))} ${s.knows.length > 1 ? 'know' : 'knows'} it${s.state === 'hidden' ? '' : ' too'}.` : '';
    const keptFrom = s => { const from = present.filter(p => !s.knows.some(k => k.toLowerCase() === String(p).toLowerCase())); return from.length ? ` It's kept from ${pt(listNames(from))}.` : ''; };
    const knowerHere = s => s.knows.some(k => here.has(k.toLowerCase()));
    // Shared secrets first: the same line whoever wrote it down, sent when the scene is near it or someone is there.
    const together = [];
    for (const [list, other] of [[mine, u], [yours, n]]) for (const s of list) if (sharedSecret(s.text, other) && !together.some(t => t.key === s.key)) together.push(s);
    for (const s of together) {
        if (s.state === 'over') continue;
        const x = pt(lowerStart(s.text, [n, u]));
        if (['out', 'used'].includes(s.state)) { if (now - s.at <= OUT_FOR) out.push(`The secret ${pt(n)} and ${pt(u)} share is out: ${x}. They both live with what that costs.`); continue; }
        if (near(s, scene) || knowerHere(s) || (present.length && turn % 2 === 0)) out.push(`A secret ${pt(n)} and ${pt(u)} share, both in on it: ${x}.${also(s)}${keptFrom(s) || ' It\u2019s kept from everyone else.'}${s.state === 'suspected' ? ' Someone outside it may be starting to suspect.' : ''}`);
    }
    const apart = s => together.includes(s);
    for (const s of mine) {
        if (apart(s) || s.state === 'over') continue;
        const x = pt(s.text);
        if (s.state === 'hidden' && (near(s, scene) || knowerHere(s))) out.push(`${pt(n)}'s secret, which ${pt(u)} doesn't know: ${x}.${also(s)} The scene is close to it: ${pt(n)} guards it, deflects or lies, and it costs something to; hinting that there is a secret would give it away.`);
        // 5.1.37: a hidden secret the scene isn't near was never sent, so the story forgot he had one. Now and then (one
        // reply in ten) it sits underneath, to colour him, not to come up.
        else if (s.state === 'hidden' && turn % 10 === 3) out.push(`Underneath, ${pt(n)} keeps a secret ${pt(u)} doesn't know: ${x}. It needn't come up; it can colour what ${pt(n)} avoids or says too quickly.`);
        // 3.6.4: a suspected or known secret the scene isn't near goes one reply in three, so it stays a hook, not a refrain.
        else if (['suspected', 'known'].includes(s.state) && !near(s, scene) && turn % 3 !== 0) continue;
        else if (s.state === 'suspected') out.push(`${pt(u)} suspects ${pt(n)}'s secret (${x}) without being sure.${also(s)} ${pt(n)} can feel it and watches what ${pt(u)} knows.${keptFrom(s)}`);
        else if (s.state === 'known') out.push(`${pt(u)} knows ${pt(n)}'s secret (${x}): a hook ${pt(u)} holds over ${pt(n)}.${also(s)} ${pt(n)} knows it, and it shifts the balance between them.${keptFrom(s)}`);
        else if (['out', 'used'].includes(s.state) && now - s.at <= OUT_FOR) out.push(`${pt(n)}'s secret is out${s.state === 'used' ? `, played against ${pt(n)}` : ''}: ${x}. ${pt(n)} lives with what that costs.`);
    }
    for (const s of yours) {
        if (apart(s) || s.state === 'over') continue;
        const x = pt(s.text);
        if (s.state === 'hidden' && (near(s, scene) || knowerHere(s))) out.push(`True of ${pt(u)}, but ${pt(n)} doesn't know it: ${x}.${also(s)} ${pt(n)} only notices what anyone could.`);
        else if (['suspected', 'known'].includes(s.state) && !near(s, scene) && turn % 3 !== 0) continue;
        else if (s.state === 'suspected') out.push(`${pt(n)} suspects something about ${pt(u)} (${x}) without being sure, and is watching for proof.${also(s)}${keptFrom(s)}`);
        else if (s.state === 'known') out.push(`${pt(n)} knows ${pt(u)}'s secret (${x}): a hook ${pt(n)} holds over ${pt(u)}, to keep, hint at or use.${also(s)}${keptFrom(s)}`);
        else if (['out', 'used'].includes(s.state) && now - s.at <= OUT_FOR) out.push(`${pt(u)}'s secret is out${s.state === 'used' ? `, played against ${pt(u)}` : ''}: ${x}.`);
    }
    return out.slice(0, 4);
}
// Who else knows each secret (2.4.0): { key: [names] }, at most 12 secrets and 6 names each.
export function cleanSecretWho(v) {
    const out = {};
    for (const [k, list] of Object.entries(v && typeof v === 'object' ? v : {}).slice(0, 12)) {
        if (!/^[a-z0-9]{1,12}$/.test(k) || !Array.isArray(list)) continue;
        const names = [...new Set(list.map(x => String(x ?? '').replace(/[<>\n]/g, '').trim().slice(0, 40)).filter(Boolean))].slice(0, 6);
        if (names.length) out[k] = names;
    }
    return out;
}
// Tapped states: { key: { state, pos } }, at most 12.
export function cleanSecretSet(v) {
    const out = {};
    for (const [k, x] of Object.entries(v && typeof v === 'object' ? v : {}).slice(0, 12)) {
        if (/^[a-z0-9]{1,12}$/.test(k) && SECRET_STATES.includes(x?.state)) out[k] = { state: x.state, pos: Number.isFinite(x.pos) ? x.pos : -1 };
    }
    return out;
}
// Steps the story took this reply move the meters, when the line didn't move them itself. Their secret found
// out: they lose a little control and hide harder; out: shame. Yours found out: they know more and hold a hook.
export function secretNudges(steps = []) {
    const out = { p: 0, m: {} }, add = (k, v) => { out.m[k] = Math.max(out.m[k] ?? 0, v); };
    for (const s of steps) {
        if (s.who === 'n') { if (s.state === 'suspected') add('se', 2); if (['known', 'used'].includes(s.state)) { out.p = Math.min(out.p, -3); add('se', 2); } if (s.state === 'out') add('sh', 2); }
        else { if (s.state === 'suspected') add('kn', 2); if (['known', 'used'].includes(s.state)) { out.p = Math.max(out.p, 3); add('kn', 4); } }
    }
    return out;
}
// How much a step weighs on the character: their own secret slipping is strain.
// easy (2.0.62): secrets come easy to them (secretive, a good liar): being suspected costs nothing, found out half.
export const secretStrain = (steps, easy = false) => steps.filter(s => s.who === 'n').reduce((a, s) => Math.max(a, s.state === 'suspected' ? (easy ? 0 : 3) : ['known', 'out', 'used'].includes(s.state) ? (easy ? 3 : 6) : 0), 0);
