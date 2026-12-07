// 4.8.0 what keeps happening between them: the active behavioural patterns layer. Read from each reply's side steps
// and their reasons (engine/sides.js), so it is history, never a plan: a pattern is something that has already
// happened again and again, it fades when it stops, and the note says patterns break too. Nothing here escalates
// anything; the story decides whether the next round comes.
//
// steps: [{ i, pos, c: { d, a, g, t, x }, u: {...}, why: { c: { key: text }, u: {...} } }] oldest first, one per
// reply that moved either side (i = the reply's index among the character's replies, so gaps are in replies).
import { reasonWords, overlap } from './sides.js';
import { originsOfText } from './origins.js';

// 4.9.1: what someone DID, not what they felt. Pursuit is read from behaviour: Kenny pushing her away while his
// attachment rises is retreat, her reaching for him while disappointed is reaching. From the hidden-line `handled`
// (who, and a way) and from reasons that name the one who acted ("Kenny pushed her away").
const REACH_WAYS = new Set(['cling', 'beg', 'open', 'comfort', 'sweet']), RETREAT_WAYS = new Set(['pushaway', 'withdraw', 'cold', 'indifferent']);
const REACH_DID = /\b(reach(ed|es)? (for|out)|came (back|after|to (her|him|them))|called|kissed|held on|clung|begg|plead|followed|went after|waited (up )?for|asked (her|him|them) to stay|chased|sought (her|him|them)|confided|opened up|wouldn'?t let (her|him|them) go)/i;
const RETREAT_DID = /\b(push(ed|es)? (her|him|them) away|pulled away|backed off|withdr[ae]w|avoid(ed|s)|ignor(ed|es)|walked out|went cold|shut (her|him|them) out|kept (his|her|their) distance|turned away|wouldn'?t look at|left (her|him|them)|drove (her|him|them) off|stayed away|stepped (away|back)|kept away)/i;
const first = n => String(n ?? '').trim().split(/\s+/)[0].toLowerCase();
const actOf = text => RETREAT_DID.test(text) ? 'retreat' : REACH_DID.test(text) ? 'reach' : '';
// step: { hd: [{ who, did, way }], why: { c: {k: text}, u: {...} } }; names: { c, u }. -> { c: 'reach'|'retreat'|'', u }
export function actsOf(step, names = {}) {
    const out = { c: '', u: '' }, fc = first(names.c), fu = first(names.u);
    for (const h of step?.hd ?? []) {
        const w = !h.who || first(h.who) === fc ? 'c' : first(h.who) === fu ? 'u' : ''; if (!w) continue;
        const a = RETREAT_WAYS.has(h.way) ? 'retreat' : REACH_WAYS.has(h.way) ? 'reach' : actOf(h.did);
        if (a) out[w] = a;
    }
    // In the reasons: the one who acted, by first name, or by pronoun where theirs differ (he/she, never they).
    const subj = { c: [fc], u: [fu] };
    if (names.cp && names.up && names.cp !== names.up) { if (names.cp !== 'they') subj.c.push(names.cp); if (names.up !== 'they') subj.u.push(names.up); }
    for (const t of [...Object.values(step?.why?.c ?? {}), ...Object.values(step?.why?.u ?? {})]) for (const w of ['c', 'u']) {
        if (out[w]) continue;
        for (const f of subj[w].map(x => String(x ?? '').replace(/[^a-z0-9]/g, '')).filter(Boolean)) {
            for (const m of String(t).toLowerCase().matchAll(new RegExp(`\\b${f}\\b((?:\\s+[a-z']+){1,5})`, 'g'))) { const a = actOf(m[1]); if (a) { out[w] = a; break; } }
            if (out[w]) break;
        }
    }
    return out;
}
// Hurt between them and mending between them: the reasons have to be about each other, so a storm's fear and the
// relief after it isn't "it hurts, then it mends". Steps without reasons (before 4.5.0) are read by the numbers.
const HURT_FROM = new Set(['harm', 'threat', 'betrayal', 'rejection', 'jealousy', 'captivity']), MEND_FROM = new Set(['repair', 'care', 'protection', 'vulnerability']);
const fromWhy = (s, p, keys, kinds) => { const why = s.why?.[p] ?? {}; if (!Object.keys(why).length) return true; return keys.some(k => why[k] && originsOfText(why[k]).some(o => kinds.has(o))); };
// A ritual is something with a time, place or object that comes round again, not a feeling that keeps coming back
// ("missing her but avoiding her" is not a ritual).
const ANCHOR = /\b(every|each|always|nightly|morning|evening|night|sunday|saturday|friday|weekend|dinner|breakfast|lunch|supper|coffee|tea|drink|cigarette|song|record|radio|dance|walk|drive|letter|call(ed|s)?|bed|window|porch|table|chair|car|gift|flowers|the same|again at|ritual|routine|habit|after work|before (bed|sleep))\b/i;
const AVOID = /\b(avoid|miss(es|ed|ing)?|away from|ignor|distance|won'?t see|without (her|him|them)|apart)\b/i;

const warm = s => Math.max(0, s?.a ?? 0) + Math.max(0, s?.d ?? 0) + Math.max(0, s?.g ?? 0) / 2;
const cool = s => Math.max(0, -(s?.a ?? 0)) + Math.max(0, -(s?.d ?? 0)) + Math.max(0, -(s?.g ?? 0)) / 2;
const hurt = s => Math.max(0, s?.x ?? 0) + Math.max(0, -(s?.t ?? 0)) + Math.max(0, -(s?.g ?? 0));
const mend = s => Math.max(0, s?.t ?? 0) + Math.max(0, s?.a ?? 0) + Math.max(0, -(s?.x ?? 0));
const OTHER = { c: 'u', u: 'c' }, WINDOW = 30;
// One pattern in plain words for the note and the page, with the names in.
export function patternText(x, n, u) {
    const me = x.who === 'c' ? n : x.who === 'u' ? u : '', them = x.who === 'c' ? u : x.who === 'u' ? n : '';
    const times = x.state === 'fading' ? ' (not lately)' : x.count >= 2 && !x.id.startsWith('further') && !x.id.startsWith('thaw') && !x.id.startsWith('cool') ? ` (${x.count} times lately)` : '';
    if (x.id === 'pushpull') return `${n} and ${u}: push and pull, both ways${times}`;
    if (x.id.startsWith('pursue')) return `${me} reaches, ${them} pulls back${times}`;
    if (x.id.startsWith('mend')) return `${me}: ${x.label}${times}`;
    if (x.id.startsWith('same')) return `${me} keeps coming back to ${x.about}${times}`;
    if (x.id.startsWith('ritual')) return `for ${me}, something of a ritual: ${x.about}${times}`;
    if (x.id.startsWith('thaw') || x.id.startsWith('cool')) return `${me} toward ${them}: ${x.label}`;
    return x.label;
}
// state from how many times and how lately: forming (twice), active (three times or more), fading (not for a while).
const stateOf = (count, since, need = 3, fade = 14) => count < need - 1 ? '' : since > fade ? 'fading' : count >= need ? 'active' : 'forming';

export function recurring(steps = [], { now = steps.at(-1)?.i ?? 0, cycles = null } = {}) {
    const out = [];
    // Counted over the last WINDOW replies, so a long chat doesn't turn everything that ever happened into a pattern;
    // the all-time count is kept as total. Something that was a pattern and stopped shows as fading for a while.
    const push = (id, label, who, hits, extra = {}) => {
        if (!hits.length) return;
        const recent = hits.filter(i => i > now - WINDOW), since = now - hits.at(-1), need = extra.need ?? 3;
        let state = recent.length ? stateOf(recent.length, since, need, extra.fade) : '';
        if (!state && hits.length >= need && since <= WINDOW + 10) state = 'fading';
        if (state) out.push({ id, label, who, count: state === 'fading' ? hits.length : recent.length, total: hits.length, first: (recent[0] ?? hits[0]), last: hits.at(-1), since, state, ...extra });
    };
    // Pursuit and retreat: one side reaches as the other pulls back, in the same reply.
    // When both do it about as often, it's one pattern of its own (push and pull, both ways), not two.
    const acts = steps.map(s => ({ i: s.i, a: s.acts ?? { c: '', u: '' } }));
    const near = (i, p, kind) => acts.some(x => Math.abs(x.i - i) <= 1 && x.a[p] === kind);
    const reach = Object.fromEntries(['c', 'u'].map(p => [p, acts.filter(x => x.a[p] === 'reach' && near(x.i, OTHER[p], 'retreat')).map(x => x.i)]));
    const lately = p => reach[p].filter(i => i > now - WINDOW).length;
    if (lately('c') >= 3 && lately('u') >= 3 && Math.max(lately('c'), lately('u')) < 2 * Math.min(lately('c'), lately('u'))) push('pushpull', 'push and pull, both ways', '', [...reach.c, ...reach.u].sort((a, b) => a - b));
    else for (const p of ['c', 'u']) if (lately(p) >= 2 * lately(OTHER[p]) || lately(p) < 3) push(`pursue:${p}`, 'one reaches, the other pulls back', p, reach[p]);
    // Hurt, then mending: a hurt on one side followed within three replies by mending on the same side. With the
    // trauma-bond cycle running for that side (engine/cycle.js), that is what it is called instead.
    for (const p of ['c', 'u']) {
        const hits = [];
        let open = null;
        for (const s of steps) {
            if (hurt(s[p]) >= 5 && fromWhy(s, p, ['x', 't', 'g', 'a'], HURT_FROM)) { open = s.i; continue; }
            if (open !== null && mend(s[p]) >= 4 && s.i - open <= 3 && fromWhy(s, p, ['t', 'a', 'x', 'g'], MEND_FROM)) { hits.push(s.i); open = null; }
        }
        const cyc = cycles?.[p];
        push(`mend:${p}`, cyc?.on ? 'hurt, then making up, then calm, and round again' : 'it hurts, then it mends', p, hits, { need: 2, cycle: Boolean(cyc?.on) });
    }
    // Coming back to the same thing: a reason with the same words, with a step down, in replies that aren't next to
    // each other (an echo of the note in the very next reply isn't a pattern).
    for (const p of ['c', 'u']) {
        const neg = steps.flatMap(s => Object.entries(s.why?.[p] ?? {}).filter(([k]) => (s[p]?.[k] ?? 0) < 0 || (k === 'x' && (s[p]?.x ?? 0) > 0)).map(([, t]) => ({ i: s.i, t, w: reasonWords(t) })));
        const groups = [];
        for (const r of neg) {
            const g = groups.find(g => overlap(g.w, r.w) >= 0.5 && r.i - g.hits.at(-1) >= 3);
            if (g) { g.hits.push(r.i); g.t = r.t; } else if (!groups.some(g => overlap(g.w, r.w) >= 0.5)) groups.push({ w: r.w, t: r.t, hits: [r.i] });
        }
        for (const g of groups) push(`same:${p}:${[...g.w].slice(0, 3).join('-')}`, `keeps coming back to ${g.t}`, p, g.hits, { about: g.t, fade: 20 });
    }
    // Rituals of sorts: the same warm thing again, spread out (every few replies or more), carrying feeling.
    for (const p of ['c', 'u']) {
        const pos = steps.flatMap(s => Object.entries(s.why?.[p] ?? {}).filter(([k]) => (s[p]?.[k] ?? 0) >= 2 && k !== 'x').map(([, t]) => ({ i: s.i, t, w: reasonWords(t) })));
        const groups = [];
        for (const r of pos) {
            const g = groups.find(g => overlap(g.w, r.w) >= 0.5);
            if (g) { (g.all ??= []).push(r.t); if (r.i - g.hits.at(-1) >= 4) { g.hits.push(r.i); g.t = r.t; } } else groups.push({ w: r.w, t: r.t, hits: [r.i], all: [r.t] });
        }
        for (const g of groups.filter(g => ANCHOR.test(g.t) && !g.all?.some(t => AVOID.test(t)) && !AVOID.test(g.t))) push(`ritual:${p}:${[...g.w].slice(0, 3).join('-')}`, `something of a ritual: ${g.t}`, p, g.hits, { about: g.t, fade: 24 });
    }
    // Going further: how hard things move, rising window over window (three windows of six replies). Warm and hurt
    // are counted apart, so going further in tenderness isn't read as going further in harm.
    const win = (from, to, f) => steps.filter(s => s.i > now - to && s.i <= now - from).reduce((t, s) => t + f(s.c) + f(s.u), 0);
    for (const [kind, f, label] of [['hurt', hurt, 'each round of hurt has gone a little further'], ['warm', warm, 'each time it has gone a little further']]) {
        const a = win(12, 18, f), b = win(6, 12, f), c = win(0, 6, f);
        if (a >= 4 && b > a * 1.25 && c > b * 1.25) out.push({ id: `further:${kind}`, label, who: '', count: 3, first: now - 18, last: now, since: 0, state: 'active', kind });
    }
    // Thawing or cooling: one side's regard and trust moving the same way for most of their last ten moves.
    // 4.9.1: only moves inside the window count, and it fades once the moves stop (it stayed "active" for a hundred
    // quiet replies before). Warming is warming, nothing more: it says nothing about anything being fixed.
    for (const p of ['c', 'u']) {
        const moves = steps.filter(s => s.i > now - WINDOW).map(s => ({ i: s.i, v: (s[p]?.g ?? 0) + (s[p]?.t ?? 0) })).filter(x => x.v).slice(-10);
        if (moves.length >= 6) {
            const up = moves.filter(x => x.v > 0).length, down = moves.filter(x => x.v < 0).length, since = now - moves.at(-1).i;
            const state = since <= 14 ? 'active' : 'fading';
            if (up >= moves.length * 0.8) out.push({ id: `thaw:${p}`, label: 'warming, a little at a time', who: p, count: up, first: moves[0].i, last: moves.at(-1).i, since, state });
            else if (down >= moves.length * 0.8) out.push({ id: `cool:${p}`, label: 'cooling, a little at a time', who: p, count: down, first: moves[0].i, last: moves.at(-1).i, since, state });
        }
    }
    // Newest-moving first; fading ones last.
    const rank = { active: 0, forming: 1, fading: 2 };
    return out.sort((a, b) => rank[a.state] - rank[b.state] || a.since - b.since);
}
