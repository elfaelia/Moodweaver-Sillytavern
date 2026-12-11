// 4.3.3 (new look, part 2): Story > Note, from round thirteen. What the last note sent to Claude, as a paper
// receipt: its tokens (cached guide and fresh part), the last sends as bars (a rose bar is a send where the cache
// broke early), then the lines it sent by kind, what you pinned, and what it left out with the reason, each with
// what you can do about it: send it anyway (a pin) or bring back something you removed.
import { describeProblem, requestLog, stoppedRequest } from '../../app/request-log.js';
import { isPinned, noteLedger, pinned } from '../../app/model.js';
import { costLog } from '../../app/cost-check.js';
import { run, ui } from '../../app/state.js';
import { escapeHtml as esc } from '../../engine/util.js';

const safe = (f, d = null) => { try { return f() ?? d; } catch { return d; } };
const KIND = { freedom: 'Freedom', recurring: 'Coming back', ways: 'Their ways', wildcard: 'Wildcard', clock: 'Clocks', wild: 'Wildcard', unresolved: 'Unresolved feelings', expects: 'What they expect', readings: 'Readings', takes: 'How they take things', beliefs: 'Who knows what', things: 'Things in play', side: 'Side characters',
    belief: 'Who knows what', thing: 'Things', expect: 'What they expect', reading: 'Readings', removed: 'You removed', budget: 'Over your target', cycle: 'Taking turns', outside: 'From outside', start: 'How it began' };
const COL = { unresolved: '#f2a9c6', expects: '#e9cf92', readings: '#c3b4ff', takes: '#c3b4ff', beliefs: '#93cfdc', things: '#f0a983', side: '#a8d6a0' };
const grand = n => Number(n || 0).toLocaleString('en-US');
// "Who knows what: Vic knows ..." -> the part after the label, since the group already says it.
// The note's own heading (and its bracketed rule) comes first; the group says it, so show what follows.
const body = (kind, t) => { const s = String(t ?? ''), i = s.indexOf('): '), j = s.indexOf(': '); return i > 0 && i < 220 ? s.slice(i + 3) : j > 0 && j < 60 ? s.slice(j + 2) : s; };
function bars() {
    const log = safe(() => costLog(), []).slice(-9);
    if (log.length < 2) return '';
    const max = Math.max(...log.map(r => r.total || 0), 1);
    return `<div class="v2-nbars" role="img" aria-label="The last ${log.length} sends">${log.map((r, i) => `<i class="${i === log.length - 1 ? 'is-now' : r.broke && !r.expected && r.broke !== 'new' ? 'is-off' : ''}" style="height:${Math.max(8, Math.round((r.total || 0) / max * 100))}%"></i>`).join('')}</div>`;
}
// The ledger is rebuilt after a note is sent, which can be after this page was drawn: renderPreview() compares
// this stamp and redraws the page when it changed.
export const noteStamp = () => { const L = safe(() => noteLedger(), {}); return `${L.at}:${L.tokens ?? ''}:${L.sent?.length ?? 0}:${L.left?.length ?? 0}:${safe(() => pinned(), []).length}`; };
// 5: how the last note was set out, by tier: Settled (true and ordinary), Underneath (context), Foreground (this reply),
// the writing, and the hidden-line ask, each with its size and what's in it.
const TIERS = [['Settled', /^Settled, /, 'True and ordinary to them; nothing to show off'], ['Underneath', /^Underneath, /, 'Context that may colour things, not things to show'],
    ['This reply', /^Foreground, this reply/, 'What is actually happening now'], ['Writing', /^How this reply is written:/, 'Style, authors, rules'], ['Hidden line', /^For the hidden line:/, 'What the report should say']];
export function noteTiers(prompt = '') {
    const out = [], lines = String(prompt).split('\n');
    let cur = null;
    for (const l of lines) { const t = TIERS.find(([, rx]) => rx.test(l.trim())); if (t) { cur = { name: t[0], what: t[2], lines: [] }; out.push(cur); continue; } if (cur && l.trim() && !/^<\/?[a-z_]+[^>]*>$/i.test(l.trim())) cur.lines.push(l.trim()); }
    return out;
}
function tierBox() {
    const tiers = noteTiers(run.promptInfo?.prompt ?? ''); if (!tiers.length) return '';
    return `<section class="v2-dash v2-tiers"><span class="v2-tab is-o">Note parts</span>${tiers.map(t => `<details class="v2-tier"><summary><b>${esc(t.name)}</b> <small>${esc(t.what)} \u00b7 ${t.lines.length} lines, about ${Math.ceil(t.lines.join(' ').length / 4)} tokens</small></summary><ul>${t.lines.slice(0, 30).map(l => `<li>${esc(l.length > 200 ? `${l.slice(0, 199)}\u2026` : l)}</li>`).join('')}</ul></details>`).join('')}</section>`;
}
// 5.1.22: the last reply requests and what came back (app/request-log.js), newest first.
const KIND_WORD = { normal: 'Reply', swipe: 'Swipe', regenerate: 'Regenerate', continue: 'Continue', impersonate: 'Impersonate', quiet: 'Background' };
function requestsBox() {
    const list = safe(() => requestLog(), []).slice().reverse(); if (!list.length) return '';
    const bad = list.filter(r => describeProblem(r)).length, stop = safe(() => stoppedRequest(), null);
    const row = r => { const p = describeProblem(r), when = new Date(r.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const facts = [r.model, r.status && r.status !== 200 ? `status ${r.status}` : '', `${r.text} characters of reply`, r.thinking ? `${r.thinking} of thinking` : '', r.finish ? `finish: ${r.finish}` : '', `${(r.ms / 1000).toFixed(1)} s`, r.lastRole ? `ends on ${r.lastRole}` : ''].filter(Boolean).join(' \u00b7 ');
        return `<div class="v2-held-row${p ? ' is-bad' : ''}"><p><span><b>${esc(KIND_WORD[r.kind] ?? r.kind)}</b> \u00b7 ${esc(when)}</span>${p ? `<span class="v2-req-bad">${esc(p)}</span>` : ''}<small>${esc(facts)}</small></p></div>`; };
    return `<details class="v2-fold v2-nreq" data-anchor="v2-note-req"><summary>Last requests <small>${list.length}${bad ? ` \u00b7 ${bad} with a problem` : ''}</small></summary><p class="v2-fine">What each reply request asked for and what came back, in this browser only. Nothing here is sent anywhere.</p>${list.map(row).join('')}${stop ? `<p class="v2-fine">The last request the safety filter stopped (${esc(new Date(stop.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}) is kept here. Copy it to send it on. The short version keeps Moodweaver\u2019s notes, the last four messages and the reply that was cut off; the whole one has all of your chat and card.</p><button type="button" class="v2-held-back" data-action="requests-copy-short">Copy a short version</button><button type="button" class="v2-held-back" data-action="requests-copy">Copy the whole request</button>` : ''}<button type="button" class="v2-held-back" data-action="requests-clear">Clear the list</button></details>`;
}
export function notePage() {
    const L = safe(() => noteLedger(), { sent: [], left: [] }), info = run.promptInfo ?? {};
    ui.noteDrawn = noteStamp();
    const tokens = L.tokens ?? info.tokens ?? 0, guide = L.fixedTokens ?? info.fixedTokens ?? 0, fresh = L.liveTokens ?? info.liveTokens ?? tokens;
    if (!tokens && !L.sent?.length && !L.left?.length) return `<div class="v2-story"><p class="v2-empty">The note shows here after the next reply is sent.</p>${requestsBox()}</div>`;
    const last = safe(() => costLog(), []).at(-1);
    const sub = [guide ? `${grand(guide)} cached guide` : '', `${grand(fresh)} fresh`, info.target ? `target ${grand(info.target)}` : '', last?.pct != null && last.broke ? `${last.pct}% same as the send before` : ''].filter(Boolean).join(' \u00b7 ');
    const receipt = `<section class="v2-receipt"><span class="v2-eyb">This reply</span><div class="v2-rnum"><b>${grand(tokens)}</b><span>tokens</span></div><p>${esc(sub)}</p>${info.overBudget ? `<p class="is-over">${grand(info.overBudget)} over your target</p>` : ''}${bars()}</section>`;
    const groups = new Map(); for (const s of L.sent ?? []) { if (!groups.has(s.kind)) groups.set(s.kind, []); groups.get(s.kind).push(s); }
    const sent = groups.size ? `<section class="v2-panel v2-nsent"><span class="v2-tab">Sent this reply</span>${[...groups].map(([k, list]) => `<div class="v2-ngrp" style="--k:${COL[k] ?? '#c9bfff'}"><b>${esc(KIND[k] ?? String(k).replace(/^./, c => c.toUpperCase()))}</b><small>${list.length} ${list.length === 1 ? 'line' : 'lines'}</small>${list.slice(0, 6).map(s => `<p>${esc(body(k, s.text))}</p>`).join('')}</div>`).join('')}</section>` : '';
    const pins = safe(() => pinned(), []);
    const pinBox = pins.length ? `<section class="v2-dash v2-npins"><span class="v2-tab is-o">Always sent</span>${pins.map(p => `<div class="v2-held-row"><p>${esc(p.text || p.token)}</p><button type="button" class="v2-held-back" data-v2-unpin="${esc(p.token)}">Stop</button></div>`).join('')}</section>` : '';
    const left = L.left ?? [];
    const act = x => x.kind === 'removed' && x.token ? `<button type="button" class="v2-held-back" data-v2-unforget="${esc(x.token)}">Bring back</button>`
        : x.token ? (isPinned(x.token) ? '<small class="v2-npin-on">pinned</small>' : `<button type="button" class="v2-held-back" data-v2-pin="${esc(x.token)}" data-label="${esc(x.text)}">Send anyway</button>`) : '';
    const leftBox = left.length ? `<details class="v2-fold v2-nleft" data-anchor="v2-note-left"${ui.noteLeftOpen ? ' open' : ''}><summary>Left out <small>${left.length}</small></summary>${left.map(x => `<div class="v2-held-row"><p>${esc(x.text)}<small>${['budget', 'cycle', 'removed'].includes(x.kind) ? '' : `${esc(KIND[x.kind] ?? x.kind)} \u00b7 `}${esc(x.why)}</small></p>${act(x)}</div>`).join('')}</details>` : '';
    return `<div class="v2-story v2-note">${receipt}${tierBox()}${sent}${pinBox}${leftBox}${requestsBox()}<button type="button" class="v2-more" data-action="note-full">The whole note and cost check \u203a</button></div>`;
}
