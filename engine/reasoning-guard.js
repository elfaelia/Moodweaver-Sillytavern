// 5.1.53 (her report, Dec 12: Continue on Opus 5.5 stopped before it started, "restrictions on reverse engineering or
// duplicating model outputs"). Anthropic's newer models refuse a request whose earlier assistant turns carry the
// model's own thinking as plain text: their docs name "earlier assistant turns ... that show reasoning in tags" as a
// trigger, and front ends hit it when an interrupted reply's thinking is sent back as text (an unsigned thinking block
// turned into words). SillyTavern can do that two ways: Reasoning > "Add to Prompts" (each old reply's thinking pasted
// in front of it between <think> tags), and on Continue, the cut-off reply's thinking passed back with it.
// This takes old thinking out of every assistant turn of the outgoing request. It never touches the story text, and
// a reply's thinking is not needed to write the next one. Pure.

const TAGS = ['think', 'thinking', 'reasoning', 'thought', 'scratchpad'];
const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A thinking block at the very start of a turn: <think>...</think>, or the player's own prefix and suffix.
function leadingThought(text, prefix = '', suffix = '') {
    const t = String(text ?? '');
    for (const tag of TAGS) {
        const m = t.match(new RegExp(`^\\s*<${tag}>[\\s\\S]*?</${tag}>\\s*`, 'i'));
        if (m) return m[0].length;
    }
    const p = String(prefix ?? '').trim(), s = String(suffix ?? '').trim();
    if (p && s && p !== s) {
        const m = t.match(new RegExp(`^\\s*${esc(p)}[\\s\\S]*?${esc(s)}\\s*`));
        if (m) return m[0].length;
    }
    return 0;
}
const THINK_PART = new Set(['thinking', 'redacted_thinking', 'reasoning', 'reasoning_text']);
const THINK_KEYS = ['reasoning', 'reasoning_content', 'reasoning_details', 'thinking', 'signature'];
// messages: the outgoing chat-completion messages (changed in place). Returns how many turns lost thinking.
export function dropOldThinking(messages, { prefix = '', suffix = '' } = {}) {
    let n = 0;
    for (const m of Array.isArray(messages) ? messages : []) {
        if (!m || m.role !== 'assistant') continue;
        let hit = false;
        for (const k of THINK_KEYS) if (k in m) { delete m[k]; hit = true; }
        if (typeof m.content === 'string') {
            const cut = leadingThought(m.content, prefix, suffix);
            if (cut && m.content.slice(cut).trim()) { m.content = m.content.slice(cut); hit = true; }
        } else if (Array.isArray(m.content)) {
            const kept = m.content.filter(part => !(part && THINK_PART.has(part.type)));
            if (kept.length !== m.content.length) { m.content = kept; hit = true; }
            for (const part of m.content) if (part?.type === 'text' && typeof part.text === 'string') {
                const cut = leadingThought(part.text, prefix, suffix);
                if (cut && part.text.slice(cut).trim()) { part.text = part.text.slice(cut); hit = true; }
            }
        }
        if (hit) n++;
    }
    return n;
}
