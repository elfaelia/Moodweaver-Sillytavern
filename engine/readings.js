// 4.1.0 readings by trait: how this person tends to take what the other one just did (data/catalogue/reading-rules.js).
// A tendency, never a script: only when the player's newest message does one of the trigger things, at most two, and
// never a trigger that already fired in the player's previous two messages, so it can't become a habit in every reply.
import { RULES, TRIGGERS } from '../data/catalogue/reading-rules.js';
import { BY_ID } from '../data/catalogue.js';
import { inStory } from './ooc.js';

// 4.10.2: OOC notes and hypotheticals are not things the player did (engine/ooc.js).
const plain = t => inStory(String(t ?? '').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' '));
export const triggersIn = text => Object.keys(TRIGGERS).filter(k => TRIGGERS[k].re.test(plain(text)));
const fill = (t, n, u) => t.replace(/\{n\}/g, n).replace(/\{u\}/g, u);
const strong = moods => Object.entries(moods ?? {}).filter(([id, v]) => v >= 41 && RULES[id]).sort((a, b) => b[1] - a[1]);
// moods: the character's traits and feelings { id: value }. text: the player's newest message; before: their earlier
// messages, oldest first. Returns [{ trait, label, trigger, text }].
export function readingsNow(moods, text, before = [], n = 'they', u = 'the other', max = 2) {
    const now = triggersIn(text); if (!now.length) return [];
    const recent = new Set(before.slice(-2).flatMap(triggersIn)), fresh = now.filter(t => !recent.has(t)), out = [];
    for (const t of fresh) for (const [id] of strong(moods)) {
        if (!RULES[id][t] || out.some(o => o.trait === id || o.trigger === t)) continue;
        out.push({ trait: id, label: BY_ID[id]?.label ?? id, trigger: t, text: fill(RULES[id][t], n, u) });
    }
    return out.slice(0, max);
}
// Every rule this person's strong traits carry, for the panel: [{ trait, label, rules: [{ trigger, label, text }] }].
export function rulesFor(moods, n = 'they', u = 'the other') {
    return strong(moods).map(([id]) => ({ trait: id, label: BY_ID[id]?.label ?? id,
        rules: Object.entries(RULES[id]).map(([t, text]) => ({ trigger: t, label: TRIGGERS[t]?.label ?? t, text: fill(text, n, u) })) }));
}
// The note's line.
export const readingLine = (list, n, u) => list.length ? `How ${n} tends to take what ${u} just did, from who ${n} is (a lean, not a script; the moment can still go another way): ${list.map(r => r.text).join('; ')}.` : '';
