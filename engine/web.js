// 3.2: the web. Everyone in the story who knows someone, and how each feels toward the others they know, on light
// sides: w want (desire and need together), g regard, t trust, x fear. Plus ties that bind (married, engaged, dating,
// lovers), kin, who protects whom, who harms whom, and who suspects what.
// There are no lines between strangers: a link exists only once two people have a feeling or a tie between them.
// Sources, oldest first: the relationship sliders on each person's page, the character's opinions of others, the
// character and player's two sides, and the hidden line's "web" field ("Jake wants Ellie +3; Mara suspects Damien").
// Shapes the web makes by itself (triangle, chain, square, affair, rivals, jealous watcher, protector and threat,
// drama triangle) become one line each, at most two a reply, only with a third person in the scene.
// Data and pure functions; app/web.js gathers the inputs.
import { pt } from './util.js';

export const WANT = 30;
const first = s => String(s ?? '').trim().split(/\s+/)[0].toLowerCase().replace(/[\u2019']s$/, '');
export const nodeKey = first;
const clampV = (v, lo = -100) => Math.max(lo, Math.min(100, Math.round(v)));

// Relationship slider ids, as web marks: dial steps (at full strength) and flags.
export const TAG_WEB = {
    loves: { w: 60 }, in_love: { w: 70 }, crush: { w: 40 }, smitten: { w: 50 }, lusts_after: { w: 50 }, longs_for: { w: 50 }, obsessed: { w: 70 }, possessive: { w: 50 },
    finds_attractive: { w: 30 }, finds_hot: { w: 35 }, fantasises: { w: 35 }, cant_let_go: { w: 60 }, cant_live_without: { w: 70 }, theyre_mine: { w: 60 }, idolises: { w: 40, g: 40 },
    misses: { w: 30 }, devoted: { w: 40, g: 30 }, cherishes: { w: 40, g: 30 }, jealous: { w: 30, jealous: 1 }, envies: { g: -10, rival: 1 }, rival: { rival: 1 },
    admires: { g: 50 }, respects: { g: 40 }, thinks_kind: { g: 20 }, believes_in: { g: 40, t: 20 }, despises: { g: -60 }, hates: { g: -70 }, looks_down: { g: -40 }, disgusted_by: { g: -50 },
    resents: { g: -40 }, cant_stand: { g: -50 }, trusts: { t: 50 }, confides_in: { t: 50 }, safe_with: { t: 50, x: -20 }, distrusts: { t: -50 }, suspicious_of: { t: -30, suspects: 1 },
    thinks_liar: { t: -50 }, fears: { x: 60 }, intimidated_by: { x: 40 }, threatened_by: { x: 40, rival: 1 }, thinks_dangerous: { x: 40 }, walks_on_eggshells: { x: 40 },
    protects: { protects: 1 }, would_die_for: { protects: 1, w: 30 }, watches_over: { protects: 1 }, shows_protecting: { protects: 1 }, guardian_of: { protects: 1 }, bodyguard: { protects: 1 },
    wants_to_hurt: { harms: 1, g: -30 }, wants_to_torment: { harms: 1 }, wants_to_ruin: { harms: 1 }, wants_kill: { harms: 1 }, captor_of: { harms: 1 }, stalks: { w: 50, harms: 1 }, wants_to_expose: { harms: 1 },
    married: { bound: 1 }, engaged: { bound: 1 }, dating: { bound: 1 }, lovers: { bound: 1, w: 40 }, long_term_partners: { bound: 1 }, courting_pair: { bound: 1 }, arranged_marriage: { bound: 1 },
    affair: { involved: 1, w: 40 }, secret_relationship: { involved: 1, w: 40 }, friends_with_benefits: { involved: 1, w: 30 }, situationship: { involved: 1, w: 30 },
    siblings: { kin: 1 }, step_siblings: { kin: 1 }, cousins: { kin: 1 }, family: { kin: 1 }, parent_of: { kin: 1 }, child_of: { kin: 1 }, older_sibling_of: { kin: 1 }, younger_sibling_of: { kin: 1 },
    rivals: { rival: 1 }, enemies: { g: -40, rival: 1 }, friends: { g: 20, t: 20 }, best_friends: { g: 30, t: 40 },
};
// The hidden line's "web" field: "Jake wants Ellie +3; Mara suspects Damien; Jake married to Ellie".
const VERBS = [
    [/^(?:wants|desires|loves|needs|longs for|misses|is drawn to|falls for)$/i, { w: 1 }], [/^(?:stops wanting|cools on|goes off|is over)$/i, { w: -1 }],
    [/^(?:admires|respects|warms to|likes)$/i, { g: 1 }], [/^(?:scorns|despises|hates|resents|loathes|looks down on|is disgusted by)$/i, { g: -1 }],
    [/^(?:trusts|confides in|relies on)$/i, { t: 1 }], [/^(?:distrusts|doubts|stops trusting)$/i, { t: -1 }], [/^(?:fears|dreads|is afraid of|is scared of)$/i, { x: 1 }],
    [/^(?:suspects|is onto|is suspicious of|questions)$/i, { suspects: 1, t: -0.5 }], [/^(?:protects|guards|shields|defends|covers for)$/i, { protects: 1 }],
    [/^(?:threatens|hurts|harms|hits|stalks|hunts|blackmails)$/i, { harms: 1 }], [/^(?:is married to|marries|is engaged to|is dating|is with|is back with)$/i, { bound: 1 }],
    [/^(?:sleeps with|kisses|is seeing|is involved with|cheats with)$/i, { involved: 1, w: 1 }], [/^(?:leaves|breaks up with|divorces|dumps)$/i, { bound: -1, involved: -1 }],
    [/^(?:is jealous of|watches)$/i, { jealous: 1 }], [/^(?:competes with|is rivals with|undermines)$/i, { rival: 1, g: -0.5 }],
];
const VERB_RE = new RegExp(`^(.{1,40}?)\\s+(${VERBS.map(([re]) => re.source.slice(4, -2)).join('|')})\\s+(.{1,40}?)(?:\\s*([+\\-\u2212]\\s*\\d+))?\\.?$`, 'i');
export function readWeb(raw) {
    const out = [];
    for (const part of String(raw ?? '').split(';')) {
        const m = part.trim().replace(/\s+/g, ' ').match(VERB_RE); if (!m) continue;
        const marks = VERBS.find(([re]) => re.test(m[2]))?.[1]; if (!marks) continue;
        const size = m[4] ? Math.min(10, Math.abs(Number(m[4].replace(/[\s\u2212]/g, '').replace('-', '')))) * (/[-\u2212]/.test(m[4]) ? -1 : 1) : 3;
        out.push({ a: m[1].trim().replace(/^the\s+/i, ''), b: m[3].trim().replace(/^the\s+/i, ''), marks, size });
    }
    return out.slice(0, 4);
}

// Build the web. people: [{ key, name, kind ('n'|'u'|'cast'|'other'), inScene }]; links: [{ a, b, marks, size, pos }]
// oldest first (size scales the dial marks: a slider at 60 is size 0.6 on its tag, a hidden-line step is its +n).
// seen: { key: last pos named }. Returns { nodes, edges } with edges keyed `a>b`.
export function buildWeb(people = [], links = [], seen = {}) {
    const nodes = new Map();
    for (const p of people) if (p.key && !nodes.has(p.key)) nodes.set(p.key, { ...p, seen: seen[p.key] ?? -1 });
    const edges = new Map(), edge = (a, b) => { const k = `${a}>${b}`; if (!edges.has(k)) edges.set(k, { a, b, w: 0, g: 0, t: 0, x: 0, flags: {} }); return edges.get(k); };
    for (const l of links) {
        const a = first(l.a), b = first(l.b); if (!a || !b || a === b) continue;
        for (const [k, name] of [[a, l.a], [b, l.b]]) if (!nodes.has(k)) nodes.set(k, { key: k, name: String(name).trim().split(/\s+/)[0].replace(/^./, c => c.toUpperCase()), kind: 'other', inScene: false, seen: seen[k] ?? -1 });
        const e = edge(a, b), s = l.size ?? 1;
        for (const [k, v] of Object.entries(l.marks)) {
            if (['w', 'g', 't', 'x'].includes(k)) e[k] = clampV(e[k] + v * s * (l.scale ?? 1), k === 'x' ? 0 : -100);
            else if (k === 'bound' || k === 'kin' || k === 'involved') { const on = v * s > 0; for (const x of [e, edge(b, a)]) if (on) x.flags[k] = 1; else delete x.flags[k]; }
            else if (v * s > 0) e.flags[k] = 1; else delete e.flags[k];
        }
    }
    return { nodes, edges };
}
const get = (web, a, b) => web.edges.get(`${a}>${b}`);
export const wants = (web, a, b) => (get(web, a, b)?.w ?? 0) >= WANT;
const together = (web, a, b) => Boolean(get(web, a, b)?.flags.bound || get(web, a, b)?.flags.involved || (wants(web, a, b) && wants(web, b, a)));
// Everyone linked to someone (a feeling or a tie), for the panel.
export const linkedTo = (web, a) => [...web.edges.values()].filter(e => e.a === a && (Object.keys(e.flags).length || ['w', 'g', 't', 'x'].some(k => Math.abs(e[k]) >= 10))).map(e => e.b);

// Shapes the web makes. Each: { kind, people: [keys], key, text (for the panel), clock: [label, size] | null }.
export const WEB_SHAPES = [['triangle', 'Triangle'], ['chain', 'Chain'], ['square', 'Two couples crossing'], ['affair', 'Affair'], ['rivals', 'Rivals'], ['watcher', 'Jealous watcher'], ['protector', 'Protector and threat'], ['drama', 'Drama triangle']];
export const WEB_CLOCKS = { affair: ['Found out', 6], triangle: ['Forced to choose', 6], rivals: ['Someone gets hurt', 6] };
export function webShapes(web, off = {}) {
    const keys = [...web.nodes.keys()], name = k => web.nodes.get(k)?.name ?? k, out = [], seen = new Set();
    const add = (kind, people, text) => { const key = `${kind}:${[...people].sort().join('+')}`; if (off[kind] || seen.has(key)) return; seen.add(key); out.push({ kind, people, key, text, clock: WEB_CLOCKS[kind] ?? null }); };
    for (const z of keys) {
        const wanters = keys.filter(x => x !== z && wants(web, x, z));
        for (let i = 0; i < wanters.length; i++) for (let j = i + 1; j < wanters.length; j++) {
            const [x, y] = [wanters[i], wanters[j]], lean = (get(web, z, x)?.w ?? 0) - (get(web, z, y)?.w ?? 0), win = lean >= 0 ? x : y, lose = win === x ? y : x;
            const blind = !get(web, lose, win)?.flags.suspects && !get(web, lose, z)?.flags.suspects;
            const rival = get(web, x, y)?.flags.rival || get(web, y, x)?.flags.rival || (get(web, x, y)?.g ?? 0) <= -20 || (get(web, y, x)?.g ?? 0) <= -20;
            const leans = Math.abs(lean) < 10 ? `${name(z)} is torn` : `${name(z)} leans toward ${name(win)}`;
            if (rival) { add('rivals', [x, y, z], `${name(x)} and ${name(y)} are rivals over ${name(z)}; ${leans}`); continue; }
            add('triangle', [x, y, z], `${name(x)} and ${name(y)} both want ${name(z)}; ${Math.abs(lean) < 10 ? `${name(z)} is torn` : `${name(z)} leans toward ${name(win)}`}; ${name(lose)} is losing${blind ? ' and doesn\u2019t know it yet' : ''}`);
        }
    }
    for (const a of keys) for (const b of keys) {
        if (a === b) continue; const ab = get(web, a, b);
        // Affair: bound to one, involved with another.
        if (ab?.flags.bound) for (const c of keys) if (c !== a && c !== b && (get(web, a, c)?.flags.involved || (wants(web, a, c) && wants(web, c, a))) && !get(web, a, c)?.flags.bound) {
            const knows = keys.filter(k => k !== a && k !== c && (get(web, k, a)?.flags.suspects || get(web, k, c)?.flags.suspects)).map(name);
            add('affair', [a, c, b], `${name(a)} is with ${name(c)} while bound to ${name(b)}; ${knows.length ? `${knows.join(' and ')} suspect${knows.length > 1 ? '' : 's'}` : 'no one suspects yet'}`);
        }
        // Chain: a wants b, b doesn't want a back, b wants c.
        if (wants(web, a, b) && (get(web, b, a)?.w ?? 0) < 10) for (const c of keys) if (c !== a && c !== b && wants(web, b, c) && (get(web, c, b)?.w ?? 0) < WANT) add('chain', [a, b, c], `${name(a)} wants ${name(b)}, who wants ${name(c)}`);
        // Jealous watcher: a wants b, and b is with someone else.
        if ((wants(web, a, b) || ab?.flags.jealous) && !ab?.flags.kin) for (const c of keys) if (c !== a && c !== b && together(web, b, c) && !together(web, a, b)) add('watcher', [a, b, c], `${name(a)} is watching ${name(b)} with ${name(c)}`);
        // Protector and threat, or a drama triangle when the one being guarded doesn't want it.
        if (ab?.flags.protects) for (const c of keys) if (c !== a && c !== b && (get(web, c, b)?.flags.harms || (get(web, b, c)?.x ?? 0) >= WANT)) {
            const flips = (get(web, b, a)?.g ?? 0) <= -15 || (get(web, b, a)?.t ?? 0) <= -15 || (get(web, a, b)?.g ?? 0) <= -15;
            if (flips) add('drama', [c, b, a], `${name(c)} is the persecutor, ${name(b)} the victim and ${name(a)} the rescuer, for now`);
            else add('protector', [a, b, c], `${name(a)} guards ${name(b)} from ${name(c)}`);
        }
    }
    // Two couples crossing: a-b together, c-d together, a wants c.
    const couples = [...web.edges.values()].filter(e => e.a < e.b && together(web, e.a, e.b)).map(e => [e.a, e.b]);
    for (const [a, b] of couples) for (const [c, d] of couples) if (new Set([a, b, c, d]).size === 4)
        for (const [p, q] of [[a, c], [a, d], [b, c], [b, d]]) if (wants(web, p, q)) add('square', [a, b, c, d], `${name(a)} and ${name(b)}, ${name(c)} and ${name(d)}: ${name(p)} wants ${name(q)}`);
    return out;
}
// Who's in this shape's line, by kind, for the note (about 30 tokens each).
const SHAPE_ASK = {
    triangle: 'Let it show in how each of them acts around the other two.',
    chain: 'Let the unrequited link nearest the scene show.',
    square: 'Let it show which pair is the real danger.',
    affair: 'Let it show in what is hidden and how close it comes to being found out.',
    rivals: 'Let it show in the tactic each is using right now.',
    watcher: 'Let it show in what they notice and what they do with it.',
    protector: 'Let it show in where the line is.',
    drama: 'Let it show in who flips role next.',
};
// The lines for this reply: shapes with two of their people present, or one present and the rest named in the
// scene; at most two, and only with a third person in the scene. present: keys in the scene; named: keys named.
export function webLines(shapes = [], present = new Set(), named = new Set(), cap = 2) {
    if (present.size < 3) return [];
    const near = s => { const here = s.people.filter(k => present.has(k)).length; return here >= 2 || (here >= 1 && s.people.every(k => present.has(k) || named.has(k))); };
    const rank = s => s.people.filter(k => present.has(k)).length * 10 + (['affair', 'triangle', 'rivals'].includes(s.kind) ? 2 : 0);
    return shapes.filter(near).sort((a, b) => rank(b) - rank(a)).slice(0, cap).map(s => `In the web around them: ${pt(s.text)}. ${SHAPE_ASK[s.kind]}`);
}
// Dormant: people not named for `quiet` replies who aren't in the scene. They keep their feelings.
export const isDormant = (node, now, quiet = 30) => node.kind === 'cast' || node.kind === 'other' ? !node.inScene && now - (node.seen ?? -1) > quiet : false;
// Focus: around one person (them and everyone they know), or everyone.
export function focusOn(web, center) {
    if (!center) return [...web.nodes.keys()];
    const near = new Set([center, ...linkedTo(web, center), ...[...web.edges.values()].filter(e => e.b === center && (Object.keys(e.flags).length || ['w', 'g', 't', 'x'].some(k => Math.abs(e[k]) >= 10))).map(e => e.a)]);
    return [...near];
}
// Light words for one edge, for the panel chips.
export function edgeWords(e) {
    if (!e) return [];
    const out = [];
    if (e.flags.bound) out.push('together'); if (e.flags.involved && !e.flags.bound) out.push('involved'); if (e.flags.kin) out.push('family');
    if (e.w >= 60) out.push('needs'); else if (e.w >= WANT) out.push('wants'); else if (e.w <= -30) out.push('cold to');
    if (e.g >= 40) out.push('admires'); else if (e.g <= -40) out.push('scorns');
    if (e.t <= -30) out.push('distrusts'); else if (e.t >= 40) out.push('trusts');
    if (e.x >= 40) out.push('fears'); if (e.flags.suspects) out.push('suspects'); if (e.flags.protects) out.push('protects'); if (e.flags.harms) out.push('threatens');
    if (e.flags.jealous) out.push('jealous'); if (e.flags.rival) out.push('rival');
    return out.slice(0, 3);
}

// Offscreen lives: at a time skip, people out of the scene go on living, in code. Only feelings and clocks move;
// no one is brought into a scene. mode: 'subtle' (1 item, from the next day on) or 'lively' (2 items, from a few
// hours). Returns [{ text, links: [{ a, b, marks, size }], clock: label | null }], picked by a seed from the reply.
export function offscreenAt(web, shapes, present, { mode = 'subtle', hours = 0, seed = 1, quiet = 30, now = 0 } = {}) {
    if (mode === 'off' || hours < (mode === 'lively' ? 3 : 9)) return [];
    const name = k => web.nodes.get(k)?.name ?? k, away = k => !present.has(k) && !isDormant(web.nodes.get(k) ?? {}, now, quiet), out = [];
    const big = hours >= 48 ? 2 : 1;
    for (const s of shapes) {
        const [a, b, c] = s.people;
        if (s.kind === 'affair' && away(c)) out.push({ text: `${name(c)} has had time to notice what doesn\u2019t add up about ${name(a)}`, links: [{ a: c, b: a, marks: { suspects: 1, t: -1 }, size: 4 * big }], clock: 'Found out' });
        if (s.kind === 'triangle' || s.kind === 'watcher') { const lone = s.kind === 'triangle' ? s.people.find(k => away(k) && k !== c) : a, them = s.kind === 'triangle' ? c : b;
            if (lone && away(lone)) out.push({ text: `${name(lone)} has spent the time apart thinking about ${name(them)}`, links: [{ a: lone, b: them, marks: { w: 1 }, size: 4 * big }], clock: s.kind === 'triangle' ? 'Forced to choose' : null }); }
        if (s.kind === 'rivals' && (away(a) || away(b))) { const mover = away(a) ? a : b, other = mover === a ? b : a; out.push({ text: `${name(mover)} made a move against ${name(other)} while no one was looking`, links: [{ a: mover, b: other, marks: { g: -1 }, size: 4 * big }], clock: 'Someone gets hurt' }); }
    }
    // Quieter lives: someone away who wants or resents someone grows on it.
    for (const e of [...(web.edges?.values?.() ?? [])]) if (away(e.a) && !present.has(e.a) && (e.w >= WANT || e.g <= -30) && !out.some(o => o.links[0].a === e.a)) out.push(e.w >= WANT
        ? { text: `${name(e.a)} has been missing ${name(e.b)}`, links: [{ a: e.a, b: e.b, marks: { w: 1 }, size: 3 * big }], clock: null }
        : { text: `${name(e.a)} has been stewing over ${name(e.b)}`, links: [{ a: e.a, b: e.b, marks: { g: -1 }, size: 3 * big }], clock: null });
    // Picked by the seed, so the same chat always gives the same news.
    let s = Math.max(1, seed % 2147483647); const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
    const pool = [...out], pick = [];
    while (pool.length && pick.length < (mode === 'lively' ? 2 : 1)) pick.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    return pick;
}
export const awayLine = items => items.length ? `Offscreen since the last scene: ${items.map(i => pt(i.text)).join('; ')}. It colours how they are when they next turn up on their own; they stay where they are for now.` : '';
