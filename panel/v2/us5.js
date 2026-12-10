// 5: the Us page's version 5 parts (5.1.7: Us shows the views, what they have and power; the weave is its own view). How each sees the two of them (hers marked as Claude's reading), what they have
// (rituals, jokes, places, names, promises), power by kind, and the weave (what feeds or strains what), each link with an
// x to remove it. Read only otherwise: the story moves these.
import { worldFor } from '../../app/v5/world.js';
import { linkKey, liveLinks } from '../../app/v5/weave.js';
import { linkStrength } from '../../engine/v5/fold.js';
import { sameName } from '../../engine/report.js';
import { escapeHtml as esc } from '../../engine/util.js';
import { overlap } from '../../engine/v5/fold.js';

const safe = (f, d = null) => { try { return f() ?? d; } catch { return d; } };
const STAND = { shared: 'shared', one: 'one side\u2019s view', reading: 'Claude\u2019s reading' };
const KIND = { feeds: 'feeds', strains: 'strains', both: 'feeds and strains' };
export function us5Parts(ch, n, u, player) {
    const W = safe(() => worldFor(ch)); if (!W) return {};
    const latest = who => [...(W.stories ?? [])].reverse().find(x => sameName(x.who, who) || sameName(who, x.who));
    const his = latest(ch.name), hers = latest(player);
    // 5.1.1 look pass: the two stories face each other like the Now seam card (his on paper, hers on the dark side,
    // marked as a reading), instead of one more dashed list.
    const stories = his || hers ? `<section class="v2-sees"><span class="v2-tab">Their views</span>
        <div class="v2-sees-a">${his ? `<span class="v2-eyb">${esc(n)}</span><p>${esc(his.text)}</p>` : `<span class="v2-eyb">${esc(n)}</span><p class="is-none">nothing said yet</p>`}</div>
        <div class="v2-sees-b">${hers ? `<span class="v2-eyb">${esc(u)}</span><p>${esc(hers.text)} <em class="v2-la">from what you wrote, not sent</em></p>` : `<span class="v2-eyb">${esc(u)}</span><p class="is-none">nothing said yet</p>`}</div></section>` : '';
    const seen = [], have = [];
    for (const e of [...(W.profile ?? [])].reverse()) { if (seen.some(t => overlap(t, e.text) >= 0.6)) continue; seen.push(e.text); have.push(e); }
    const haveBox = have.length ? `<section class="v2-well v2-exp"><span class="v2-tab is-o">What they have</span>${have.slice(0, 10).map(e => `<div class="v2-held-row"><p><b>${esc(e.kind)}</b> ${esc(e.text)} <em class="v2-la">${esc(e.standing === 'one' && e.whose ? `${e.whose}\u2019s view` : STAND[e.standing] ?? '')}</em></p></div>`).join('')}</section>` : '';
    const pw = new Map();
    for (const x of W.power ?? []) pw.set(`${x.who}|${x.over}|${x.kind}`, x);
    const powBox = pw.size ? `<section class="v2-well v2-exp"><span class="v2-tab is-o">Power, by kind</span>${[...pw.values()].filter(x => x.act !== 'lost').slice(-8).map(x => `<div class="v2-held-row"><p><b>${esc(x.who)}</b> over ${esc(x.over)}: ${esc(x.kind)}, ${esc(x.act)}${x.why ? ` (${esc(x.why)})` : ''}</p></div>`).join('')}</section>` : '';
    const links = liveLinks(W.links ?? []).sort((a, b) => b.n - a.n).slice(0, 12);
    const weaveBox = links.length ? `<section class="v2-dash v2-exp"><span class="v2-tab is-o">What drives what</span>${links.map(m => `<div class="v2-held-row"><p><b>${esc(m.who)}</b> ${esc(m.a)} ${KIND[m.kind] ?? 'feeds'} ${esc(m.b)}${m.when ? ` (${esc(m.when)})` : ''}${m.misread ? `; takes it for ${esc(m.misread)}` : ''}${m.suppressed ? '; won\u2019t look at it' : ''} <em class="v2-la">${linkStrength(m)}${m.role === 'user' ? ', yours, not sent' : m.n < 2 ? ', not sent yet' : ''}</em></p><button type="button" class="v2-x" data-link-off="${esc(linkKey(m))}" aria-label="Remove this link">\u2715</button></div>`).join('')}</section>` : '';
    return { stories, have: haveBox, power: powBox, weave: weaveBox };
}
export const us5 = (ch, n, u, player) => Object.values(us5Parts(ch, n, u, player)).join('');
