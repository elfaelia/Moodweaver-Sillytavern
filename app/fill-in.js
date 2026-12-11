// Fill in a missing hidden line (1.91). Now and then a reply comes back without the weave line at the end,
// so nothing it did reaches Moodweaver. When the newest reply has none, a button sits under it in the chat:
// one tap asks the roleplay model (your main connection, your preset and the whole chat, like a normal
// reply) for only that line, and adds it to the end of the reply, where it's read like any other.
// Settings \u203a What is sent \u203a "Offer to add a missing hidden line" hides the button, and Settings \u203a Writers \u203a
// "Writes a missing hidden line" can hand that one line to another connection profile (2.0.38).
import { members, target } from './chat.js';
import { writingNow } from './note.js';
import { bondData } from './replies.js';
import { settings } from './settings.js';
import { ctx, run } from './state.js';
import { currentWriter, switchWriter, writerName } from './writer.js';
import { hasWeave } from '../engine/weave.js';

const CHIP = 'mw-fillin';
// Opus 5.5 takes instructions literally: one job, the exact shape, and nothing else to write.
const ASK = '[Moodweaver, out of character: your last reply above ended without its hidden line. Write that line now, for that reply only, exactly as the Moodweaver notes describe: one line starting <!-- weave: and ending -->, with only what that reply changed. Write nothing else: no story, no comments, no explanation.]';
const FILL_LENGTH = 4000;
const FOUND = /<!--\s*(?:weave|bond)\b\s*:?(?:(?!<!--)[\s\S])*?-->/i;

// Who wrote the newest message, when it's a character's reply that should have had a line.
function missing() {
    const chat = ctx().chat ?? [];
    let i = chat.length - 1;
    while (i >= 0 && chat[i]?.is_system) i--;
    const m = chat[i];
    if (!m || m.is_user || typeof m.mes !== 'string' || !m.mes.trim() || hasWeave(m.mes)) return null;
    // The opening message never has one: only replies to something you wrote count.
    if (!chat.slice(0, i).some(x => x?.is_user && !x.is_system)) return null;
    const writer = ctx().groupId ? members().find(w => w.name === m.name) : target();
    if (!writer || !bondData(writer).on) return null;
    return { i, m };
}

// The model's answer as a clean weave line: the comment itself, or a bare "weave: \u2026" it forgot to wrap.
export function lineFrom(text) {
    const s = String(text ?? '');
    const hit = s.match(FOUND);
    if (hit) return hit[0].replace(/\s+/g, ' ').replace(/^<!--\s*bond\s*:/i, '<!-- weave:');
    const bare = s.match(/(?:^|\n)\s*`*\s*weave\s*:\s*([^\n]+)/i);
    if (bare) { const body = bare[1].replace(/`+\s*$/, '').replace(/-->\s*$/, '').trim(); if (body) return `<!-- weave: ${body} -->`; }
    return '';
}

// 2.0.48: the short request. Only the hidden line's own instructions, the character's feelings right now, your last
// message and the reply go, through a connection profile with no preset, card or chat history: a few thousand tokens
// instead of the whole story. A second try (the button after a miss) sends the full chat the old way.
const CLIP = 6000;
function shortMessages(index) {
    const chat = ctx().chat ?? [], ask = run.weaveAsk, reply = chat[index];
    if (!ask?.lines?.length || !reply) return null;
    const mine = [...chat.slice(0, index)].reverse().find(m => m?.is_user && !m.is_system);
    const clip = t => { const x = String(t ?? '').trim(); return x.length > CLIP ? `\u2026${x.slice(-CLIP)}` : x; };
    const system = [`You keep Moodweaver's records for an adult roleplay between ${ask.n} and ${ask.u}. You don't write the story; you read the newest part of the story and write the hidden line that records what changed in it.`,
        ...(ask.feelings.length ? [`${ask.n}'s feelings before this reply, strength out of 100: ${ask.feelings.join(', ')}.`] : []), '', ...ask.lines].join('\n');
    const user = `${mine ? `${ask.u} wrote:\n${clip(mine.mes)}\n\n` : ''}The newest part of the story:\n${clip(reply.mes)}\n\nWrite the hidden line for it now: one line starting <!-- weave: and ending -->, with only what changed in it. Write nothing else.`;
    return [{ role: 'system', content: system }, { role: 'user', content: user }];
}
async function shortAsk(index, profile) {
    const c = ctx(), messages = shortMessages(index), svc = c.ConnectionManagerRequestService;
    if (!messages || !profile || typeof svc?.sendRequest !== 'function') return null;
    const res = await svc.sendRequest(profile, messages, FILL_LENGTH, { stream: false, extractData: true, includePreset: false, includeInstruct: true });
    return String(res?.content ?? res ?? '');
}

function clearChips() { for (const node of document.querySelectorAll(`.${CHIP}`)) node.remove(); }

let timer = null;
// The reply whose last try came back without a line, so the redrawn button says so.
const lastFail = { mes: null };
export const queueFillIn = () => { clearTimeout(timer); timer = setTimeout(drawChip, 400); };
function drawChip() {
    if (typeof document === 'undefined') return;
    // A fill-in in progress keeps its own button (its quiet request fires the same events).
    if (run.fillIn) return;
    clearChips();
    if (run.suspended || settings().fillInChip === false || writingNow() || document.body?.dataset?.generating === 'true') return;
    const gap = missing(); if (!gap) return;
    // A thinking model sometimes writes the line in its thinking instead of the reply (1.96.2): take it from there.
    if (rescue(gap.i, gap.m)) return;
    const block = document.querySelector(`#chat .mes[mesid="${gap.i}"] .mes_block`); if (!block) return;
    const box = document.createElement('div');
    box.className = CHIP;
    const failed = lastFail.mes === gap.m.mes;
    box.innerHTML = `<button type="button" class="mw-fillin-btn">\u25c6 ${failed ? 'Try again with the whole chat' : 'Add the hidden line'}</button><small>${failed ? 'The last try came back without a hidden line. This time the whole chat goes, like a normal reply.' : 'This reply came without Moodweaver\u2019s hidden line, so nothing in it has moved their feelings yet.'}</small>`;
    box.querySelector('button').addEventListener('click', () => void fillIn(gap.i, box));
    block.append(box);
}

// The line from the reply's thinking, added to the end of the reply and read like an edit. True when it was found.
function rescue(index, m) {
    const line = lineFrom(m.extra?.reasoning);
    if (!line) return false;
    void attach(index, m, line, 'Hidden line found in the model\u2019s thinking and added to the reply.');
    return true;
}
async function attach(index, m, line, note) {
    const c = ctx();
    m.mes = `${m.mes.replace(/\s+$/, '')}\n\n${line}`;
    if (Array.isArray(m.swipes) && Number.isInteger(m.swipe_id) && typeof m.swipes[m.swipe_id] === 'string') m.swipes[m.swipe_id] = m.mes;
    c.updateMessageBlock?.(index, m);
    await c.saveChatConditional?.();
    // Read like an edited reply: the line moves feelings, meters and the rest straight away.
    await c.eventSource.emit(c.eventTypes.MESSAGE_EDITED, index);
    clearChips();
    globalThis.toastr?.success(note, 'Moodweaver', { timeOut: 2500 });
}

export async function fillIn(index, box = null) {
    const c = ctx(), m = c.chat?.[index];
    if (!m || run.fillIn || hasWeave(m.mes)) return;
    const before = m.mes, button = box?.querySelector('button'), small = box?.querySelector('small');
    const say = text => { if (small) small.textContent = text; };
    if (button) { button.disabled = true; button.textContent = '\u25c6 Writing the hidden line\u2026'; }
    say('Asking for the line only. The story itself isn\u2019t touched.');
    run.fillIn = true;
    let text = '';
    // 2.0.38: Settings \u203a Writers \u203a "Writes a missing hidden line" picks the model for this one line. Moodweaver
    // switches SillyTavern's connection profile to it, asks, and switches back to the one you were on.
    const want = settings().fillInWriter ?? '', was = currentWriter(), retry = lastFail.mes === m.mes;
    // First try: the short request, on the chosen profile (or the one in use), with no switching at all.
    if (!retry && !ctx().groupId && run.weaveAsk?.avatar === target()?.avatar) {
        let quick = null;
        try { quick = await shortAsk(index, (want && writerName(want)) ? want : was); }
        catch (err) { console.warn('[Moodweaver] short fill-in failed', err); quick = ''; }
        // null: no connection profile to send it through, so it goes the old way below.
        if (quick !== null) {
            run.fillIn = false;
            if (ctx().chat?.[index] !== m || m.mes !== before) { queueFillIn(); return; }
            const line = lineFrom(quick);
            if (line) { await attach(index, m, line, 'Hidden line added to the last reply.'); return; }
            lastFail.mes = m.mes;
            if (button) { button.disabled = false; button.textContent = '\u25c6 Try again with the whole chat'; }
            say('The short request came back without a line. Tap to ask again with the whole chat, like a normal reply.');
            return;
        }
    }
    const swap = Boolean(want && writerName(want) && want !== was);
    let problem = '', effortWas = null;
    try {
        if (swap && !was) throw new Error('Pick a connection profile in SillyTavern for your main chat first, so Moodweaver can switch back to it.');
        if (swap) { say(`Asking ${writerName(want)} for the line only. The story itself isn\u2019t touched.`); await switchWriter(want); }
        // 2.0.46: a thinking model's thinking counts toward this limit. At 600, Opus 5.5 often spent it all thinking over
        // the whole chat and stopped before writing the line, which is why Sonnet (which thinks less) managed and Opus
        // didn't. Only what's written is paid for, so a roomy limit costs nothing extra. Reasoning effort goes to SillyTavern's minimum for
        // this one request (a short bookkeeping line needs no deep thought) and back straight after.
        const cc = c.chatCompletionSettings;
        if (cc && typeof cc.reasoning_effort === 'string' && cc.reasoning_effort !== 'min') { effortWas = cc.reasoning_effort; cc.reasoning_effort = 'min'; }
        text = await c.generateQuietPrompt({ quietPrompt: ASK, responseLength: FILL_LENGTH });
    } catch (err) {
        console.warn('[Moodweaver] fill-in failed', err);
        problem = String(err?.message ?? '');
        text = '';
    } finally {
        if (effortWas !== null && c.chatCompletionSettings) c.chatCompletionSettings.reasoning_effort = effortWas;
        if (swap && was && currentWriter() !== was) {
            try { await switchWriter(was); } catch (err) { globalThis.toastr?.error(`Couldn\u2019t switch back to ${writerName(was)}: ${err?.message ?? err}. Pick it in SillyTavern\u2019s Connection Profiles menu.`, 'Moodweaver', { timeOut: 8000 }); }
        }
        run.fillIn = false;
    }
    // The chat moved on (a swipe, an edit, a new message) while it was being written: leave it alone.
    if (ctx().chat?.[index] !== m || m.mes !== before) { queueFillIn(); return; }
    const line = lineFrom(text);
    if (!line) {
        lastFail.mes = m.mes;
        if (button) { button.disabled = false; button.textContent = '\u25c6 Try again'; }
        say(problem && swap ? problem : 'The model answered without a hidden line. Tap to try again.');
        return;
    }
    await attach(index, m, line, 'Hidden line added to the last reply.');
}
