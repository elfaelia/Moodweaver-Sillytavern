import { sysMsg } from './util.js';
// 2.3.1: rewind on delete. After each new message the chat's whole Moodweaver state is checkpointed as the changes
// since the message before (old and new value for every field that moved). When messages are deleted from the end,
// those changes are put back, newest first, so moods, meters, dynamics, facts, skills and the scene go back to how
// they were after the last message still there. A field changed by hand since keeps the hand-set value.
const NONE = '\u0000none';
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// 3.14: saving drops fields at zero, so a value that went to 0 reads back as missing. Both mean "nothing" here, or a
// delete would think you had changed it by hand and leave it.
const nil = v => v === NONE || v === undefined || v === 0;
const sameish = (a, b) => same(a, b) || (nil(a) && nil(b));
const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));

// What moved between two snapshots: { '["path","to","field"]': [old, new] }. Arrays count as one value.
export function changes(base, cur, path = [], out = {}) {
    for (const k of new Set([...Object.keys(base ?? {}), ...Object.keys(cur ?? {})])) {
        const a = base?.[k], b = cur?.[k];
        if (isObj(a) && isObj(b)) changes(a, b, [...path, k], out);
        else if (!same(a, b)) out[JSON.stringify([...path, k])] = [a === undefined ? NONE : clone(a), b === undefined ? NONE : clone(b)];
    }
    return out;
}
const getPath = (obj, path) => path.reduce((o, k) => (o == null ? undefined : o[k]), obj);
function setPath(obj, path, value) {
    let o = obj;
    for (const k of path.slice(0, -1)) { if (!isObj(o[k])) o[k] = {}; o = o[k]; }
    if (value === NONE) delete o[path.at(-1)]; else o[path.at(-1)] = clone(value);
}
// A step counts as one message: its send time and which swipe, so a swipe or a regenerate is a new step.
export const msgKey = m => m ? `${m.send_date ?? ''}|${m.swipe_id ?? 0}|${m.is_user ? 'u' : m.name ?? ''}` : '';
// 5.1.30: not v5 either: version 5 is folded from the chat, and what's kept under it is the player's own edits
// (feelings she set, kept moments, removed links), which a delete must not take back.
const snap = meta => { const { rw, v5, ...rest } = meta; void rw; void v5; return clone(rest); };
const KEEP = 40;

// Call after the chat has settled. meta: the chat's Moodweaver metadata; chat: the real chat. Returns how many
// messages' changes were put back (0 if nothing was deleted).
export function rewind(meta, chat, on = true) {
    const live = chat.filter(m => !sysMsg(m)), keys = new Set(live.map(msgKey));
    const rw = meta.rw;
    if (!rw?.steps?.length || !rw.base) return 0;
    let back = 0;
    const shrank = live.length < (rw.n ?? 0);
    // Gone from the end: deleted (put back) or replaced by a swipe or regenerate (the settling already did that).
    while (rw.steps.length && !keys.has(rw.steps.at(-1).k)) {
        const step = rw.steps.pop();
        for (const [p, [old, now]] of Object.entries(step.d ?? {})) {
            const path = JSON.parse(p), here = getPath(meta, path);
            if (on && shrank && sameish(here === undefined ? NONE : here, now)) { setPath(meta, path, old); back++; }
            setPath(rw.base, path, old);
        }
    }
    // Deleted from the middle: the change is kept, folded into the step after it, so a later rewind still goes past it.
    for (let i = rw.steps.length - 2; i >= 0; i--) if (!keys.has(rw.steps[i].k)) {
        const gone = rw.steps.splice(i, 1)[0], next = rw.steps[i];
        for (const [p, [old, now]] of Object.entries(gone.d ?? {})) next.d[p] = next.d[p] ? [old, next.d[p][1]] : [old, now];
    }
    rw.n = live.length;
    return shrank && on ? back : 0;
}
// Records the newest message as a step, if it isn't one yet.
export function checkpoint(meta, chat) {
    const live = chat.filter(m => !sysMsg(m)), k = msgKey(live.at(-1));
    if (!k) return false;
    meta.rw ??= { steps: [], base: null, n: 0 };
    const rw = meta.rw;
    if (rw.steps.at(-1)?.k === k && rw.base) { rw.n = live.length; return false; }
    const cur = snap(meta);
    rw.steps.push({ k, d: rw.base ? changes(rw.base, cur) : {} });
    if (rw.steps.length > KEEP) rw.steps.splice(0, rw.steps.length - KEEP);
    rw.base = cur; rw.n = live.length;
    return true;
}
