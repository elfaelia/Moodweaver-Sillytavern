// 4.0: dynamic discovery, weighed rather than counted. Each reply leaves a point (app/storylog.js) that says which
// dynamic the scene read as (dy), the others that fitted (df) and the slower one underneath (du). Here every reply
// is evidence, weighed by:
//   significance  how much happened in that reply (major events weigh most; a quiet reply weighs a little)
//   recency       newer replies count more; how fast old ones fade follows the pair's pace
//   persistence   whether it keeps coming back across the story, not only in one scene
//   against       replies that read as a different kind of dynamic altogether
// There are no fixed sign counts and nothing here is treated as certain: the result is a state and a few plain
// words, and the replies that weighed most (so the page can show where it was seen).
//   rows: [{ pos, point, events }] oldest first (the Story log). groupOf(name): the dynamic's group, or ''.
//   Returns [{ name, group, state, words, share, spread, against, moments: [pos..] }], strongest first.
//   state: 'active' (the scene's now) | 'emerging' | 'secondary' | 'underlying' | 'fading'
const HALF = { slow: 24, steady: 16, quick: 10, volatile: 6 };
const BUCKET = 8;
const WEIGHT = { dy: 1, df: [0.5, 0.3, 0.2], du: 0.6 }, HELD = 0.3;

export function significance(events = []) {
    if (!events.length) return 0.6;
    const major = events.filter(e => e.sig === 'major').length, notable = events.filter(e => e.sig === 'notable').length;
    return Math.min(2.5, 1 + 0.5 * major + 0.2 * notable);
}

export function discover(rows = [], groupOf = () => '', pace = 'steady') {
    const use = rows.filter(r => r.point && (r.point.dy || r.point.du || r.point.df?.length) && !r.out);
    if (!use.length) return [];
    const half = HALF[pace] ?? HALF.steady, N = use.length, buckets = Math.max(1, Math.ceil(N / BUCKET));
    const ev = new Map(), possible = { now: 0 };
    const get = name => { if (!ev.has(name)) ev.set(name, { name, group: groupOf(name) || '', recent: 0, total: 0, spread: new Set(), against: 0, first: Infinity, last: -1, top: [] }); return ev.get(name); };
    use.forEach((r, j) => {
        const p = r.point, decay = 0.5 ** ((N - 1 - j) / half), sig = significance(r.events) * (p.bf ? 0.6 : 1);
        possible.now += decay * sig;
        const here = new Map();
        const add = (name, w) => { if (name && w > (here.get(name) ?? 0)) here.set(name, w); };
        // 4.10.0: a dynamic only held over from the reply before (the no-flicker hold, dh) is the engine's own past
        // pick, not something this reply showed: it counts for little.
        add(p.dy, p.dh ? HELD : WEIGHT.dy); (p.df ?? []).forEach((name, i) => add(name, WEIGHT.df[i] ?? 0.15)); add(p.du, WEIGHT.du);
        for (const [name, w] of here) {
            const e = get(name), c = w * sig;
            e.recent += c * decay; e.total += c;
            if (c >= 0.3) e.spread.add(Math.floor(j / BUCKET));
            e.first = Math.min(e.first, j); e.last = Math.max(e.last, j);
            e.top.push([c * (0.5 + 0.5 * decay), r.pos]);
        }
        // A reply that read as a different kind of dynamic, with nothing of this one in it, counts against it.
        // 4.10.0: not when this kind still runs underneath it: a sweet scene in a dark relationship isn't evidence
        // against the dark one, and a held-over pick isn't evidence of anything.
        const shownGroup = p.dh ? '' : groupOf(p.dy), underGroup = groupOf(p.du);
        if (shownGroup) for (const e of ev.values()) if (!here.has(e.name) && e.group && e.group !== shownGroup && e.group !== underGroup) e.against += 0.3 * sig * decay;
    });
    const last = use.at(-1).point, out = [];
    for (const e of ev.values()) {
        const share = e.recent / Math.max(0.001, possible.now), spread = e.spread.size / buckets, against = e.against / Math.max(0.001, possible.now);
        const young = e.first >= N - half, gone = N - 1 - e.last;
        let state = '';
        if (e.name === last.dy) state = 'active';
        else if (e.name === last.du && (e.spread.size >= 2 || share >= 0.25)) state = 'underlying';
        else if (gone >= half / 2 && e.total >= 3 && (e.spread.size >= 2 || share < 0.12)) state = 'fading';
        else if (share >= 0.22 && e.spread.size >= 2) state = 'secondary';
        else if (share >= 0.1 && young) state = 'emerging';
        else if (share >= 0.16) state = 'secondary';
        if (!state) continue;
        out.push({ name: e.name, group: e.group, state, words: wordsFor(state, share, spread, against, e.spread.size, buckets), share: +share.toFixed(3), spread: +spread.toFixed(3), against: +against.toFixed(3),
            moments: e.top.sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, pos]) => pos) });
    }
    const order = { active: 0, underlying: 1, secondary: 2, emerging: 3, fading: 4 };
    return out.sort((a, b) => order[a.state] - order[b.state] || b.share - a.share).slice(0, 8);
}

function wordsFor(state, share, spread, against, seen, buckets) {
    const many = buckets >= 3 && spread >= 0.5, pushed = against >= 0.25 ? ', though the story has also pulled the other way' : '';
    if (state === 'fading') return 'Was strong earlier, rarely seen lately';
    if (state === 'underlying') return many ? `Runs under most of the story${pushed}` : `Runs under the recent scenes${pushed}`;
    if (state === 'active') {
        if (share < 0.3 && spread < 0.4) return `The scene reads this way now, with little behind it yet${pushed}`;
        return many ? `Clear, and it keeps coming back${pushed}` : `Clear in this stretch${pushed}`;
    }
    if (state === 'emerging') return seen <= 1 ? `A hint so far${pushed}` : `Starting to show${pushed}`;
    return many ? `Comes up across the story${pushed}` : `Also there lately${pushed}`;
}
