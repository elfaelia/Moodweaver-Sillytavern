// Moodweaver 5.1.44: combos, rebuilt (her picks on the combos review, Dec 11). A combo names two things about the
// people that meet in this moment and what is charged between them. It never says what happens next, how anyone
// reacts, or which way it goes, so Claude stays free to take it anywhere (her rule: lines set it up, never lock a
// route in). The rules, in order:
// 1. Something has to happen: every candidate comes in woken by this reply or her message (a turn-on lit, a skill
//    called on, a feeling that just landed, the scene's words touching it). Both halves merely being true never counts.
// 2. One half has to be quiet: a pairing whose every half was already in the last replies adds nothing.
// 3. The theme guard: every line carries themes (control, possession, desire, tenderness...). Nothing goes whose theme
//    already landed in this reply, or went out in a combo in the last few replies, and two picks never share one.
//    This is what keeps several lines from pushing one way (the "case" stack in the review).
// 4. The freshest wins: no kind outranks another. Among what's left, the pairing whose halves have gone longest
//    unused goes first, so the whole profile gets explored instead of the same corner.
// 5. Once per meeting: a pairing that went out rests for MEET_REST replies.
// 6. How many: Off, Some (at most one, never two replies running), More (up to two, the default) or Most (up to three),
//    set per character. Several only go when the moment woke several, each with its own theme.
import { BY_ID } from '../../data/catalogue.js';

export const MEET_REST = 15;
export const THEME_REST = 3;
export const COMBO_LEVELS = [['off', 'Off'], ['some', 'Some'], ['more', 'More'], ['most', 'Most']];
// 5.1.49 (her ask): More (up to two) is the default now, and Most allows three.
export const comboLevel = v => COMBO_LEVELS.some(([k]) => k === v) ? v : 'more';
const CAPS = { some: 1, more: 2, most: 3 };

// Feeling families to themes. A few feelings are named on their own, where the family would say the wrong thing.
const CAT_THEME = { desire: 'desire', headspace: 'desire', bed_roles: 'desire', closeness: 'tenderness', love: 'tenderness', happy: 'tenderness', warmth: 'tenderness',
    attachment: 'possession', cold: 'distance', sad: 'hurt', scared: 'fear', angry: 'anger', cruel: 'cruelty', masks: 'secrecy', bold: 'control' };
const ID_THEME = { possessive: 'possession', jealous: 'possession', jealous_fury: 'possession', territorial: 'possession', staking_a_claim: 'possession', obsessed: 'possession', fixated: 'possession',
    controlling: 'control', commanding: 'control', in_control: 'control', taking_charge: 'control', demanding: 'control', domspace: 'control', paternalistic_control: 'control', power_drunk: 'control',
    clinical: 'clinical', curious: 'clinical', fascinated: 'clinical', detached: 'clinical', caretaker: 'care', protective: 'care', watching_over: 'care', keeping_vigil: 'care', possessive_tenderness: 'care',
    proud_of_them: 'pride', pleased: 'pride', smug: 'pride', ashamed: 'shame', guilty: 'shame', guilt_sick: 'shame', self_loathing: 'shame', contrite: 'shame', playful: 'play', amused: 'play', teasing_them: 'play' };
export const themeOf = id => ID_THEME[id] ?? CAT_THEME[BY_ID[id]?.category] ?? '';
// The dynamic kinds the trait pairs and mood meetings lean (engine/nature.js, engine/links.js) as themes.
const KIND_THEME = { romance: ['tenderness'], power: ['control'], roles: ['care'], distance: ['distance'], society: ['status'], mind: ['mind'], obsess: ['possession'],
    toxic: ['anger'], heat: ['desire'], allies: ['play'], captor: ['control', 'possession'], secret: ['secrecy'], clinic: ['clinical'] };
export const kindThemes = kind => KIND_THEME[kind] ?? [];
// Period line categories as themes.
const PERIOD_THEME = { bed: ['desire'], tastes: ['desire'], affairs: ['secrecy'], body: ['body'], mind: ['clinical'], temper: ['temper'], vices: ['vice'], pair: ['status'], seen: ['manners'],
    power: ['control'], home: ['status'], money: ['status'], dating: ['tenderness'], name: ['status'], world: ['status'], queer: ['secrecy'], scene: ['status'], crime: ['vice'] };
export const periodThemes = cat => PERIOD_THEME[cat] ?? ['period'];

// What landed in this reply, as themes: the newest moment's feelings for the character (the hidden report's landed).
export function landedThemes(moment, who) {
    const out = new Set();
    for (const f of moment?.feelings ?? []) if (!(f.delta < 0) && (!who || f.who === who)) { const id = feelingIdOf(f.feeling); const t = id ? themeOf(id) : ''; if (t) out.add(t); }
    return out;
}
const LABEL_ID = new Map(); for (const [id, m] of Object.entries(BY_ID)) for (const w of String(m.label ?? '').toLowerCase().split('/')) LABEL_ID.set(w.trim(), id);
export const feelingIdOf = name => { const s = String(name ?? '').toLowerCase().trim(); return BY_ID[s.replace(/\s+/g, '_')] ? s.replace(/\s+/g, '_') : LABEL_ID.get(s) ?? ''; };

// A half is loud when its words were in the last replies (it's already being played) or it went out in a combo lately.
const stem = w => String(w ?? '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(x => x.length >= 4).map(x => x.slice(0, Math.max(4, x.length - 2)));
export const loudIn = (label, recent = '') => { const t = ` ${String(recent).toLowerCase()} `, s = stem(label); return s.length > 0 && s.every(x => t.includes(x)); };

// A small seeded number per key, so ties go a different way from one reply to the next but a swipe repeats them.
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

// cands: [{ key, kind, text, themes: [], halves: [{ id, label }] }] (all already woken by this moment).
// meta: { shown: { key: turn }, halves: { id: turn }, themes: { theme: turn }, last: turn of the last combo }.
// Returns the picks, each with why (what woke it), for the Scene page.
export function pickMeetings(cands = [], { level = 'some', turn = 0, meta = {}, landed = new Set(), recent = '', retired = [] } = {}) {
    if (level === 'off') return [];
    const cap = CAPS[level] ?? 2, ago = at => (Number.isFinite(at) && at !== turn ? turn - at : Infinity);
    if (level === 'some' && ago(meta.last) < 2) return [];
    const gone = new Set(retired);
    const ok = cands.filter(c => c?.text && c.key && !gone.has(c.key)
        && ago(meta.shown?.[c.key]) >= MEET_REST
        && (c.halves ?? []).some(h => !loudIn(h.label, recent) && ago(meta.halves?.[h.id]) >= MEET_REST)
        && !(c.themes ?? []).some(t => landed.has(t) || ago(meta.themes?.[t]) < THEME_REST));
    // 5.1.49: the most sensible first: what this reply woke most directly (a turn-on lit, a feeling that landed: 3; a skill
    // the scene called on, a Mind that shows, a 1960s line the reply woke: 2; words the scene touched: 1), then the freshest.
    const fresh = c => Math.min(...(c.halves ?? [{}]).map(h => ago(meta.halves?.[h.id])));
    ok.sort((a, b) => (b.strength ?? 1) - (a.strength ?? 1) || fresh(b) - fresh(a) || hash(`${b.key}|${turn}`) - hash(`${a.key}|${turn}`));
    // 5.1.49 (her ask: only when it makes sense, and none is fine): the limit is a ceiling, never a quota. Nothing woke,
    // nothing goes; and only one of the weakest kind (woken by the scene's words alone) a reply, so a second or third
    // place goes only to something the moment woke directly.
    const out = [], themes = new Set(), halves = new Set();
    let weak = 0;
    for (const c of ok) {
        if (out.length >= cap) break;
        if ((c.strength ?? 1) <= 1 && weak >= 1) continue;
        if ((c.themes ?? []).some(t => themes.has(t)) || (c.halves ?? []).some(h => halves.has(h.id))) continue;
        if ((c.strength ?? 1) <= 1) weak++;
        out.push(c); for (const t of c.themes ?? []) themes.add(t); for (const h of c.halves ?? []) halves.add(h.id);
    }
    return out;
}
// The meta after a reply went out with these picks.
export function meetMeta(meta = {}, picks = [], turn = 0) {
    const keep = obj => Object.fromEntries(Object.entries(obj ?? {}).filter(([, at]) => turn - at < 60));
    if (!picks.length) return { ...meta, shown: keep(meta.shown), halves: keep(meta.halves), themes: keep(meta.themes) };
    return { shown: { ...keep(meta.shown), ...Object.fromEntries(picks.map(p => [p.key, turn])) },
        halves: { ...keep(meta.halves), ...Object.fromEntries(picks.flatMap(p => (p.halves ?? []).map(h => [h.id, turn]))) },
        themes: { ...keep(meta.themes), ...Object.fromEntries(picks.flatMap(p => (p.themes ?? []).map(t => [t, turn]))) }, last: turn };
}
const sentence = t => { const s = String(t ?? '').trim().replace(/[.;:,\s]+$/, ''); return s ? s[0].toUpperCase() + s.slice(1) + '.' : ''; };
export const MEET_FRAME5 = 'What meets in them right now (background, and it says nothing about what happens next):';
export const meetPara5 = picks => picks.length ? [`${MEET_FRAME5} ${picks.map(p => sentence(p.text)).join(' ')}`] : [];
