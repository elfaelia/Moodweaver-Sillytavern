// 4.4.0: one Moodweaver intervention a reply. An intervention is something Moodweaver itself brings in from outside
// the scene (a pressure from their life, a wildcard, a clock it lands on its own). Claude's own consequences, the
// player's asks (a clock she lands, a payoff she taps) and everything about how people feel are never counted.
// At most one goes a reply. One that loses waits, and is re-checked against what is happening when it gets its turn:
// it goes only if its own conditions still hold, within WAIT replies, and otherwise it is dropped.
export const WAIT = 4;
const RANK = { clock: 0, outside: 1, wild: 2 };
// cands: [{ kind, text, valid }] fresh this reply (valid is ignored for fresh ones).
// prev: the record of the reply before (its waiting item), or null. stillValid(kind): whether a waiting kind's
// conditions hold now. pos: this reply's position.
// Returns { send: { kind, text, from: 'fresh' | 'waited' } | null, waiting: { kind, text, at } | null, left: [{ kind, text, why }] }.
export function pickIntervention(cands = [], prev = null, pos = 0, stillValid = () => true) {
    const left = [], fresh = cands.filter(c => c?.text).sort((a, b) => (RANK[a.kind] ?? 9) - (RANK[b.kind] ?? 9));
    let waited = prev?.waiting && pos - prev.waiting.at <= WAIT && pos > prev.waiting.at ? prev.waiting : null;
    if (waited && !stillValid(waited.kind)) { left.push({ kind: waited.kind, text: waited.text, why: 'waited its turn, but no longer fits what is happening' }); waited = null; }
    // A clock that lands on its own always takes the turn; otherwise what waited goes first.
    const clock = fresh.find(c => c.kind === 'clock');
    const order = clock ? [clock, ...(waited ? [{ ...waited, waited: true }] : []), ...fresh.filter(c => c !== clock)] : [...(waited ? [{ ...waited, waited: true }] : []), ...fresh];
    const [first, ...rest] = order;
    if (!first) return { send: null, waiting: null, left };
    // The first one that lost (fresh, not a clock) waits; a waited item that loses again to a clock waits on.
    const next = rest.find(c => c.kind !== 'clock' && !fresh.some(f => f.kind === c.kind && f !== c && f.text === c.text));
    for (const c of rest) left.push({ kind: c.kind, text: c.text, why: c === next ? 'one thing from outside a reply; this waits its turn' : 'one thing from outside a reply' });
    return { send: { kind: first.kind, text: first.text, from: first.waited ? 'waited' : 'fresh' }, waiting: next ? { kind: next.kind, text: next.text, at: next.waited ? next.at : pos } : null, left };
}
