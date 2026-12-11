// 4.0: the Story log. Each reply's hidden line, read as a short list of what happened, in plain words, with how much
// it mattered. It is read from the reply itself (the swipe on show), so a swipe, an edit or a delete changes it with
// nothing to undo, and reading it never changes anything.
//   k: the kind (feeling, bond, power, fact, secret, crime, evidence, hold, clock, turning, planted, paid, cast, web,
//      arc, want, stress, dynamic, skill, you, need, desire)
//   sig: 'major' | 'notable' | 'small'
//   text: one line, for the page
//   who: whose it is, when it's one person's
import { BY_ID, sectionOf } from '../data/catalogue.js';
const signed = d => d > 0 ? `+${d}` : String(d);
const DIAL = { d: 'desire', a: 'attachment', g: 'regard', t: 'trust', x: 'fear' };
const bigness = d => Math.abs(d) >= 20 ? 'major' : Math.abs(d) >= 8 ? 'notable' : 'small';
const MAJOR_SECRET = new Set(['known', 'out', 'used']);

export function eventsOf(w, n = '', u = '') {
    if (!w) return [];
    const out = [], add = (k, sig, text, who = '') => { if (text) out.push({ k, sig, text: String(text).slice(0, 200), who }); };
    if (w.remember) add('turning', 'major', w.remember);
    // 5.0 the report: the moment itself, what each meant, and what is live going on (engine/report.js).
    if (w.moment) add('moment', 'notable', w.moment);
    for (const x of w.meant ?? []) add('meant', 'small', `${x.who || n} meant to ${x.aim.replace(/^to\s+/i, '')}`, x.who || n);
    for (const x of w.stirred ?? []) add('stirred', 'small', `${x.who || n}: ${x.what}`, x.who || n);
    for (const x of w.wantSteps ?? []) add('want', ['acted', 'dropped', 'planning'].includes(x.stage) ? 'notable' : 'small', `${x.who || n} wants ${x.want}: ${x.stage}`, x.who || n);
    // The player's character, as Claude read her own message (5.1.2: applied to her feelings).
    for (const x of w.herReadings ?? []) add('reading', 'small', `${u} seemed ${x.feeling}${x.about ? ` at ${x.about}` : ''} (from what you wrote)`, u);
    if (w.dynamic) add('dynamic', 'major', `the dynamic became ${w.dynamic}`);
    if (w.arc) add('arc', w.arc === 'next' ? 'major' : 'notable', w.arc === 'next' ? 'the arc moved on a stage' : w.arc === 'away' ? 'the story turned away from the arc' : `an arc began: ${w.arc}`);
    for (const c of w.crimes ?? []) add('crime', 'major', `crime: ${c}`, n);
    for (const s of w.secrets ?? []) add('secret', MAJOR_SECRET.has(s.state) ? 'major' : 'notable', s.state === 'new' ? `a new secret${s.owner ? ` (${s.owner}'s)` : ''}: ${s.text}` : `a secret (${(s.words ?? []).join(' ')}) is now ${s.state === 'over' ? 'no longer kept' : s.state}`);
    for (const e of w.evidence ?? []) add('evidence', 'notable', `evidence: ${e}`);
    for (const s of w.strings ?? []) add('hold', 'notable', `${s.who} ${s.act === 'hold' ? 'gained a hold' : 'spent a hold'}: ${s.text}`, s.who);
    for (const c of w.clock ?? []) add('clock', 'notable', `clock: ${c.name} ${signed(c.step)}`);
    // Feelings: the biggest moves first, merged into one line when there are many small ones.
    const moods = [...(w.moods ?? [])].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
    const word = x => `${x.name} ${x.delta <= -100 ? 'off' : signed(x.delta)}${x.about ? ` at ${x.about}` : ''}${x.cause ? ` (${x.cause})` : ''}`;
    const big = moods.filter(x => bigness(x.delta) !== 'small'), small = moods.filter(x => bigness(x.delta) === 'small');
    for (const x of big) add('feeling', x.delta <= -100 ? 'notable' : bigness(x.delta), word(x), n);
    if (small.length) add('feeling', 'small', small.map(word).join(', '), n);
    for (const s of w.sides ?? []) { const steps = Object.entries(s.steps ?? {}).filter(([, v]) => v); if (steps.length) add('bond', steps.some(([, v]) => Math.abs(v) >= 8) ? 'notable' : 'small', `${s.who}: ${steps.map(([k, v]) => `${DIAL[k] ?? k} ${signed(v)}`).join(', ')}`, s.who); }
    if (w.pRaw) add('power', 'notable', `control: ${w.pRaw}`);
    if (w.lRaw) add('power', 'notable', `pull: ${w.lRaw}`);
    for (const x of w.toward ?? []) add('bond', bigness(x.delta), `${n} toward ${u}: ${word(x)}`, n);
    for (const f of w.facts ?? []) add('fact', 'small', `${n}: ${f.name}${f.off ? ' (over)' : ''}`, n);
    if (w.you?.length) add('you', 'small', `${u}: ${w.you.join(', ')}`, u);
    if (w.seems?.length) add('you', 'small', `${u} seems ${w.seems.join(', ')}`, u);
    for (const c of w.cast ?? []) add('cast', 'small', `${c.name}: ${(c.items ?? []).map(i => i.delta === null || i.delta === undefined ? i.name : `${i.name} ${signed(i.delta)}`).join(', ')}`, c.name);
    for (const e of w.web ?? []) add('web', 'small', `${e.a} \u2192 ${e.b}: ${Object.keys(e.marks ?? {}).join(', ') || 'tie'} ${signed(e.size ?? 1)}`);
    for (const x of w.wants ?? []) add('want', x.status === 'done' ? 'notable' : 'small', `want: ${x.text} ${x.status}`, n);
    if (w.newWant) add('want', 'notable', `new want: ${w.newWant}`, n);
    if (w.stress) add('stress', Math.abs(w.stress) >= 10 ? 'notable' : 'small', `stress ${signed(w.stress)}${w.coped ? `, coped by ${w.coped}` : ''}${w.chose ? ', chose restraint' : ''}`, n);
    for (const c of w.cleared ?? []) add('stress', 'notable', `cleared: ${c}`, n);
    for (const p of w.planted ?? []) add('planted', 'small', `planted: ${p}`);
    for (const p of w.paid ?? []) add('paid', 'notable', `paid off: ${p}`);
    for (const x of w.used ?? []) add('skill', 'small', `used: ${x}`);
    if (w.desire?.release) add('desire', 'notable', `${n}: release`, n);
    for (const [k, v] of Object.entries(w.needs ?? {})) if (v <= 30) add('need', 'small', `${n}: ${k} low`, n);
    // 4.1: people in depth.
    const whoOr = x => x.who || n;
    for (const x of w.unresolved ?? []) add('unresolved', 'notable', `${whoOr(x)}: ${x.feeling}${x.at ? ` at ${x.at}` : ''}, unresolved${x.why ? ` (${x.why})` : ''}`, whoOr(x));
    for (const x of w.resolved ?? []) add('resolved', 'notable', `${whoOr(x)}: ${x.feeling}${x.at ? ` at ${x.at}` : ''}, resolved`, whoOr(x));
    for (const x of w.expects ?? []) add('expects', x.broken ? 'notable' : 'small', `${whoOr(x)} expects ${x.text}${x.broken ? ', broken' : ''}`, whoOr(x));
    for (const x of w.self ?? []) add('self', 'notable', `${whoOr(x)}: \u201c${x.text}\u201d`, whoOr(x));
    for (const x of w.motives ?? []) add('motive', 'small', `${whoOr(x)}: ${x.label}${x.against?.length ? ` (against ${x.against.join(', ')})` : ''}`, whoOr(x));
    for (const x of w.faces ?? []) add('face', 'small', `${whoOr(x)} to ${x.to}: ${x.shows.join(', ')}`, whoOr(x));
    for (const x of w.offscreen ?? []) add('offscreen', 'small', `offscreen: ${x}`);
    for (const x of w.other ?? []) add('other', 'small', x.who ? `${x.who}: ${x.text}` : x.text, x.who || '');
    for (const x of w.stays ?? []) add('stays', 'notable', x.free ? `${whoOr(x)} is free of what kept them` : `${whoOr(x)} stays: ${x.why}${x.choice ? `, ${x.choice}` : ''}${x.can ? `, ${x.can.replace('_', ' ').replace('cant', 'can\u2019t')}` : ''}`, whoOr(x));
    for (const x of w.handled ?? []) add('handled', 'small', `${whoOr(x)}: ${x.felt} -> ${x.did}`, whoOr(x));
    for (const x of w.things ?? []) add('thing', x.state ? 'notable' : 'small', `${x.name}: ${[x.where, x.state].filter(Boolean).join(', ')}`, '');
    for (const x of w.knows ?? []) add('belief', x.wrong || x.from ? 'notable' : 'small', `${whoOr(x)} ${x.stance} ${x.claim}${x.wrong ? ' (wrong)' : ''}${x.from ? ` (told by ${x.from})` : x.how ? ` (${x.how})` : ''}`, whoOr(x));
    const rank = { major: 0, notable: 1, small: 2 };
    return out.map((e, i) => [e, i]).sort((a, b) => rank[a[0].sig] - rank[b[0].sig] || a[1] - b[1]).map(([e]) => e);
}

// The values a reply left behind, kept small (about 300 bytes) so every swipe can carry its own: the strongest
// feelings each way, both sides' dials, control and pull, stress, and the dynamic's name.
const isFeeling = id => BY_ID[id]?.kind === 'mood' && sectionOf(BY_ID[id]) === 'mood';

export function pointOf({ his = {}, yours = {}, sides = null, control = null, pull = null, stress = null, dynamic = '', fits = [], under = '', at = 0 }) {
    const top = (moods, k) => Object.entries(moods ?? {}).filter(([id, v]) => v > 0 && isFeeling(id)).sort((a, b) => b[1] - a[1]).slice(0, k).map(([id, v]) => [id, Math.round(v)]);
    const dials = s => s ? Object.fromEntries(Object.entries(s).filter(([k]) => DIAL[k]).map(([k, v]) => [k, Math.round(v)])) : undefined;
    return { v: 1, at, c: top(his, 8), u: top(yours, 6), sc: dials(sides?.c), su: dials(sides?.u), p: control === null ? undefined : Math.round(control), l: pull === null ? undefined : Math.round(pull), s: stress === null ? undefined : Math.round(stress), dy: dynamic || undefined, df: fits.filter(x => x && x !== dynamic).slice(0, 3), du: under && under !== dynamic ? under : undefined };
}

// Two points side by side: what's different between them, for swipe compare.
export function pointDiff(a, b) {
    if (!a || !b) return [];
    const out = [], map = list => new Map(list ?? []);
    // Points keep only the strongest few feelings. A feeling missing from a full list wasn't recorded, so it is
    // only counted as 0 when that list had room (it really was below the others or gone).
    const feel = (la, lb, cap, k) => {
        const ma = map(la), mb = map(lb), floor = (m, list) => (list?.length ?? 0) >= cap ? null : 0;
        for (const id of new Set([...ma.keys(), ...mb.keys()])) {
            const x = ma.has(id) ? ma.get(id) : floor(ma, la), y = mb.has(id) ? mb.get(id) : floor(mb, lb);
            if (x === null || y === null || !isFeeling(id)) continue;
            if (Math.abs(x - y) >= 5) out.push({ k, id, a: x, b: y });
        }
    };
    feel(a.c, b.c, 8, 'feeling'); feel(a.u, b.u, 6, 'you');
    for (const side of ['sc', 'su']) for (const d of Object.keys(DIAL)) { const x = a[side]?.[d] ?? 0, y = b[side]?.[d] ?? 0; if (Math.abs(x - y) >= 3) out.push({ k: side === 'sc' ? 'dial' : 'your dial', id: DIAL[d], a: x, b: y }); }
    for (const [k, label] of [['p', 'control'], ['l', 'pull'], ['s', 'stress']]) { const x = a[k] ?? 0, y = b[k] ?? 0; if (Math.abs(x - y) >= 3) out.push({ k: label, id: label, a: x, b: y }); }
    if ((a.dy ?? '') !== (b.dy ?? '')) out.push({ k: 'dynamic', id: 'dynamic', a: a.dy ?? '', b: b.dy ?? '' });
    return out;
}
