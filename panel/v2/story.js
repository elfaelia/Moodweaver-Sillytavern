// 4.2.3 (new look, part 2): the Story dock, from round thirteen. Three pages along the top:
//   Story            the tension of every reply in a deep window (real values, straight from point to point) with the
//                    turning points as stars under it; the newest turning point as a notched ticket with what changed;
//                    the others and the open threads as rows, each with its x; every reply's log folded underneath.
//   Who knows what   one claim at a time on the plate: the claim in the middle, the people round the rim with where
//                    they stand (knows, suspects, believes it wrongly, no longer believes); the claims as a list to pick
//                    from; things in the story and who thinks they're where. Each with its x.
//   Writing          the story settings, as before (genre, authors, tone, rules).
import { beliefs, tension, tensionKinds, things, threads, turningPoints } from '../../app/model.js';
import { playerName, target } from '../../app/chat.js';
import { isV5 } from '../../app/v5/engine.js';
import { ui } from '../../app/state.js';
import { escapeHtml as esc, shortName } from '../../engine/util.js';
import { art, castMoon, star4 } from './art.js';
import { forgetBtn } from './held.js';

const safe = (f, d = []) => { try { return f() ?? d; } catch { return d; } };
// 5.1.42 (her ask): ordered by how often they're used, not by when they were made. Writing was last.
export const STORY_PAGES = [['log', 'Story'], ['writing', 'Writing'], ['know', 'Who knows'], ['swipes', 'Swipes'], ['note', 'Note']];
// 5.1.7: on 5 the dice (log and next reply) have their own Story page, next to Who knows.
const STORY_PAGES5 = [['log', 'Story'], ['writing', 'Writing'], ['know', 'Who knows'], ['dice', 'Dice'], ['swipes', 'Swipes'], ['note', 'Note']];
const pagesFor = ch => ch && isV5(ch) ? STORY_PAGES5 : STORY_PAGES;
export const storyPage = (ch = target()) => pagesFor(ch).some(([k]) => k === ui.storyPage) ? ui.storyPage : 'log';
export const storyNav = (ch = target()) => { const at = storyPage(ch), list = pagesFor(ch); return `<nav class="v2-tabs is-story${list.length > 5 ? ' is-six' : ''}" role="tablist" aria-label="Story pages">${list.map(([k, l]) => `<button type="button" role="tab" data-story-page="${k}" aria-selected="${k === at}" aria-pressed="${k === at}">${l}</button>`).join('')}</nav>`; };

// ---- Story ----
const W = 342, H = 150, SHOW = 40;
// 4.3.0: tension is six kinds, never one number. The graph draws one kind at a time (the strongest unless you pick
// another from the row under it); each chip shows that kind's level now and whether it's rising.
export const storyKind = ks => ks.some(k => k.kind === ui.storyKind) ? ui.storyKind : ks[0]?.kind;
function graph(ch, tps) {
    const all = safe(() => tension(ch)), list = all.slice(-SHOW), ks = safe(() => tensionKinds(ch));
    if (list.length < 2 || !ks.length) return '';
    const sel = storyKind(ks), k = ks.find(x => x.kind === sel), val = t => t.kinds?.[sel] ?? 0;
    const x = i => 14 + i * (W - 28) / (list.length - 1), y = v => H - 16 - v / 100 * (H - 36);
    const pts = list.map((t, i) => [x(i), y(val(t))]), line = 'M' + pts.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L');
    const area = `${line}L${pts.at(-1)[0].toFixed(1)} ${H}L${pts[0][0].toFixed(1)} ${H}Z`, last = list.at(-1);
    const at = new Map(list.map((t, i) => [t.pos, i]));
    // Stars for the last few turning points; a label only where it has room (no two labels closer than a quarter
    // of the width), held inside the window at the edges.
    let lastAt = -100;
    const marks = tps.filter(t => at.has(t.pos)).slice(-4).map(t => { const pc = x(at.get(t.pos)) / W * 100, room = pc - lastAt >= 26; if (room) lastAt = pc;
        return `<span class="v2-ev${pc > 80 ? ' is-r' : pc < 20 ? ' is-l' : ''}" style="left:${pc.toFixed(1)}%">${star4(14)}${room ? `<small>${esc(clip(t.title, 18))}</small>` : ''}</span>`; }).join('');
    const dir = k.rising ? 'rising' : '';
    const chips = ks.map(c => `<button type="button" data-story-kind="${c.kind}" aria-pressed="${c.kind === sel}" class="is-${c.kind}"><span>${esc(c.label)}</span><b>${c.level}${c.rising ? '<i aria-label="rising">\u2191</i>' : ''}</b></button>`).join('');
    return `<section class="v2-deep is-${sel}" style="--w:url(${art('half')})"><div class="v2-kinds" role="group" aria-label="Kinds of tension">${chips}</div><div class="v2-gh"><b>${esc(k.label)}</b><span>${k.level} of 10${dir ? `, ${dir}` : ''}</span><em>message ${last.pos + 1}</em></div>
        <svg class="v2-graph" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="${esc(k.label)} over the last ${list.length} replies"><g class="gr">${[30, 70, 110].map(v => `<line x1="14" x2="${W - 14}" y1="${v}" y2="${v}"/>`).join('')}</g><path class="ar" d="${area}"/><path class="ln" d="${line}"/><circle cx="${pts.at(-1)[0].toFixed(1)}" cy="${pts.at(-1)[1].toFixed(1)}" r="4.5" class="hd"/></svg>
        <div class="v2-evs">${marks}</div>${k.why ? `<p class="v2-why"><small>Latest</small>${esc(k.why)}</p>` : ''}</section>`;
}
function ticket(t) {
    // The first change is often the turning point itself: leave it out; a label shows once for a run of the same one.
    const rows = t.changed.filter(c => c.text !== t.title).slice(0, 4);
    const kv = rows.map((c, i) => `<span>${i && rows[i - 1].system === c.system ? '' : esc(c.system[0].toUpperCase() + c.system.slice(1))}</span><b>${esc(c.text)}</b>`).join('');
    return `<section class="v2-ticket"><div class="v2-ticket-h"><span class="v2-eyb">Turning point \u00b7 message ${t.pos + 1}</span>${forgetBtn(t.forget, t.title)}</div><b class="v2-ticket-t">${esc(t.title)}</b>${kv ? `<div class="v2-kv">${kv}</div>` : ''}</section>`;
}
const PIPS = w => `<span class="v2-pips" aria-label="weight ${w} of 4">${[1, 2, 3, 4].map(i => `<i class="${i <= w ? 'on' : ''}"></i>`).join('')}</span>`;
// A label cut at a word: "Easterman gave Lamb her first pass" -> "Easterman gave".
const clip = (s, n) => { const t = String(s).split(/[,.;:]/)[0].trim(); if (t.length <= n) return t; const c = t.slice(0, n + 1); return (c.slice(0, c.lastIndexOf(' ')) || t.slice(0, n)).trim(); };
// An open thread that is also a turning point shows once, as the turning point.
const key = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 40);
export function storyLogPage(ch, logHtml) {
    const tps = safe(() => turningPoints(ch)), seen = new Set(tps.map(t => key(t.title))), ths = safe(() => threads(ch)).filter(t => !seen.has(key(t.title))), older = tps.slice(0, -1).reverse();
    const olderBox = older.length ? `<section class="v2-dash v2-tps"><span class="v2-tab is-o">Earlier turning points</span>${older.slice(0, ui.v2AllTps ? 40 : 5).map(t => `<div class="v2-held-row"><p>${esc(t.title)}<small>message ${t.pos + 1}</small></p>${forgetBtn(t.forget, t.title)}</div>`).join('')}
        ${older.length > 5 && !ui.v2AllTps ? `<button type="button" class="v2-held-more" data-v2-all-tps>Show all ${older.length}</button>` : ''}</section>` : '';
    const thBox = ths.length ? `<section class="v2-threads"><span class="v2-eyb">Open threads</span>${ths.map(t => `<div class="v2-th"><img src="${art(t.weight >= 3 ? 'ph-forming' : 'ph-alongside')}" alt="" decoding="async"><div><b>${esc(t.title)}</b>${t.when != null ? `<small>message ${t.when + 1}</small>` : ''}</div>${PIPS(t.weight)}${t.forget ? forgetBtn(t.forget, t.title) : '<span class="v2-x-gap"></span>'}</div>`).join('')}</section>` : '';
    const body = graph(ch, tps) + (tps.length ? ticket(tps.at(-1)) : '') + olderBox + thBox;
    return `<div class="v2-story">${body || '<p class="v2-empty">The story shows here once a few replies are in.</p>'}
        <details class="v2-fold" data-anchor="v2-every-reply"><summary>Every reply <small>what each one changed, leave out, swipes</small></summary>${logHtml()}</details></div>`;
}

// ---- Who knows what ----
const STANCE = { knows: ['knows', 'k'], suspects: ['suspects', 's'], believes: ['believes', 'b'], denies: ['denies', 'n'], drops: ['no longer believes', 'n'] };
const nameKey = s => String(s ?? '').toLowerCase().split(/\s+/)[0];
function sprite(name, ch) {
    const k = nameKey(name);
    if (k === nameKey(shortName(ch.name))) return ['gold', 'is-char'];
    if (k === nameKey(shortName(playerName()))) return ['rose', 'is-user'];
    return [`cast-${castMoon(name)}`, ''];
}
function plate(b, ch) {
    const cx = 201, cy = 150, rx = 162, ry = 92, hs = b.holders.slice(0, 7), n = hs.length;
    const spots = hs.map((h, i) => { const a = (-90 + i * 360 / Math.max(n, 1)) * Math.PI / 180; return [h, cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
    const lines = spots.filter(([h]) => !['denies', 'drops'].includes(h.stance)).map(([h, x, y]) => `<line class="k${h.wrong ? 'w' : STANCE[h.stance]?.[1] ?? 'n'}" x1="${(cx + (x - cx) * 0.8).toFixed(0)}" y1="${(cy + (y - cy) * 0.8).toFixed(0)}" x2="${(cx + (x - cx) * 0.38).toFixed(0)}" y2="${(cy + (y - cy) * 0.38).toFixed(0)}"/>`).join('');
    const nodes = spots.map(([h, x, y]) => { const [img, cls] = sprite(h.name, ch), word = h.wrong ? 'wrong' : STANCE[h.stance]?.[0] ?? h.stance;
        return `<div class="v2-kn ${cls}${y < cy - 30 ? ' is-top' : ''} is-${h.wrong ? 'w' : STANCE[h.stance]?.[1] ?? 'n'}" style="left:${(x / 402 * 100).toFixed(1)}%;top:${y.toFixed(0)}px"><img src="${art(img)}" alt="" decoding="async"><span>${esc(h.name)}<small><i></i>${esc(word)}${h.grew ? ' \u00b7 grew' : ''}${h.from ? ` \u00b7 from ${esc(h.from)}` : ''}</small></span></div>`; }).join('');
    return `<div class="v2-kart"><img class="v2-kplate" src="${art('plate')}" alt="" decoding="async"><svg class="v2-klines" viewBox="0 0 402 300" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>
        <div class="v2-kc"><span class="v2-eyb">Claim</span><b>${esc(b.claim)}</b>${b.wrong ? '<span class="v2-ktag is-w">not true</span>' : ''}</div>${nodes}</div>`;
}
const counts = b => { const c = {}; for (const h of b.holders) { const k = h.wrong ? 'wrong' : h.stance === 'drops' ? 'dropped' : h.stance; c[k] = (c[k] ?? 0) + 1; }
    return Object.entries(c).map(([k, v]) => `${v} ${k === 'knows' ? (v === 1 ? 'knows' : 'know') : k === 'suspects' ? (v === 1 ? 'suspects' : 'suspect') : k === 'believes' ? (v === 1 ? 'believes' : 'believe') : k}`).join(', '); };
export function knowPage(ch) {
    const bs = safe(() => beliefs(ch)), ts = safe(() => things(ch));
    if (!bs.length && !ts.length) return '<div class="v2-story"><p class="v2-empty">Who knows what shows once a reply has someone see, overhear, find out or be told something.</p></div>';
    const sel = bs.find(b => b.id === ui.knowSel) ?? bs[0];
    const list = bs.length ? `<section class="v2-panel v2-klist"><span class="v2-tab">Secrets and claims</span>${bs.map(b => `<div class="v2-kli${b === sel ? ' is-on' : ''}"><button type="button" data-know-sel="${esc(b.id)}" aria-pressed="${b === sel}"><b>${esc(b.claim)}</b><small>${b.wrong ? 'believed wrongly \u00b7 ' : ''}${esc(counts(b))}</small></button>${forgetBtn(b.forget, b.claim)}</div>`).join('')}</section>` : '';
    const thingBox = ts.length ? `<section class="v2-well v2-things"><span class="v2-tab is-o">Things in the story</span>${ts.map(t => `<div class="v2-held-row"><p><b>${esc(t.name)}</b>${t.where || t.state ? ` \u00b7 ${esc([t.where, t.state].filter(Boolean).join(', '))}` : ''}${t.believed.length ? `<small>${t.believed.slice(0, 3).map(x => `${esc(x.name)} ${x.stale ? 'still thinks' : x.stance === 'knows' ? 'knows' : x.stance} ${esc(x.claim)}${x.stale ? ' (from before it moved)' : ''}`).join('; ')}</small>` : ''}</p>${forgetBtn(t.forget, t.name)}</div>`).join('')}</section>` : '';
    return `<div class="v2-story v2-know">${sel ? plate(sel, ch) : ''}${list}${thingBox}</div>`;
}
