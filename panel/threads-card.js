// 3.1: Bond \u203a the story between them: clocks (with "Let it land now?"), strings, a trauma bond, turning points and
// Chekhov's shelf. Taps only, 44px targets, no drags.
import { settings } from '../app/settings.js';
import { liveChat } from '../app/replies.js';
import { clocksNow, cyclesNow, movesNow, pointsNow, shelfNow, stringsNow } from '../app/story-threads.js';
import { CLOCK_MODES, clockForecast, oddsWord } from '../engine/clocks.js';
import { STAGES } from '../engine/cycle.js';
import { isFlat } from '../engine/milestones.js';
import { webNow } from '../app/web.js';
import { loreOffers } from '../app/lore-save.js';
import { edgeWords, focusOn } from '../engine/web.js';
import { ui } from '../app/state.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const stars = (filled, size) => Array.from({ length: size }, (_, i) => `<i class="${i < Math.floor(filled) ? 'is-on' : i < filled ? 'is-half' : ''}"></i>`).join('');
export function threadsView(ch, n, u, parts = null) {
    const has = k => !parts || parts.includes(k);
    const chat = liveChat(), now = chat.length, out = [], wn = webNow(ch, chat);
    // 3.2: news from offscreen lives the reply after a time skip, and lorebook offers.
    const away = wn?.away.at(-1);
    if (has('away') && away && away.pos >= now - 3) out.push(`<div class="mw-bond-block mw-away" data-anchor="bond-away"><h4>While you were away</h4><ul class="mw-points">${away.items.map(i => `<li>${esc(i.text)}.</li>`).join('')}</ul></div>`);
    const offers = has('lore') ? loreOffers(ch, chat) : [];
    if (offers.length) out.push(`<div class="mw-bond-block mw-lore-offers" data-anchor="bond-lore">${offers.map(o => `<div class="mw-lore-offer"><span>${esc(o.title)}<small>Save to lorebook?</small></span><span class="mw-string-btns"><button type="button" class="mw-chip-btn" data-lore-save="${esc(o.key)}">Save</button><button type="button" class="mw-x" data-lore-skip="${esc(o.key)}" aria-label="Not this one">\u2715</button></span></div>`).join('')}</div>`);
    if (has('clocks') && settings().clocks !== false) {
        const clocks = clocksNow(ch, chat).filter(c => c.landed === null || now - c.landed <= 6);
        out.push(`<div class="mw-bond-block mw-tclocks" data-anchor="bond-clocks"><h4>Clocks <small>things that are coming</small></h4>
            ${clocks.length ? clocks.map(c => `<div class="mw-tclock${c.full ? ' is-full' : ''}${c.landed !== null ? ' is-landed' : ''}">
                <div class="mw-tclock-head"><b>${esc(c.label)}</b><span class="mw-tclock-stars" role="img" aria-label="${Math.floor(c.filled)} of ${c.size}">${stars(c.filled, c.size)}</span></div>
                ${c.landed !== null ? '<p class="mw-tclock-note">Landed.</p>' : `
                ${c.full && c.mode === 'ask' && c.approved === null ? `<div class="mw-tclock-ask"><span>It\u2019s full. Let it land now?</span><button type="button" class="mw-chip-btn" data-clock-land="${esc(c.key)}">Let it land</button></div>` : ''}
                <p class="mw-tclock-note">${[settings().forecast !== false ? clockForecast(c) : '', settings().odds !== false && !c.full && c.mode !== 'off' ? `This reply: ${oddsWord(c.odds)}` : ''].filter(Boolean).map(esc).join(' \u00b7 ')}</p>`}
                <div class="mw-tclock-row"><select data-clock-mode="${esc(c.key)}" aria-label="${esc(c.label)}: when full">${CLOCK_MODES.map(([v, l]) => `<option value="${v}" ${c.mode === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
                    <button type="button" class="mw-text-btn" data-clock-gone="${esc(c.key)}" data-clock-label="${esc(c.label)}">Let it go</button></div></div>`).join('') : '<p class="mw-fine">None yet. The shape they\u2019re in brings one, the story can start one, or add your own.</p>'}
            <div class="mw-bond-add"><input type="text" maxlength="40" data-clock-new placeholder="Add one (e.g. found out)" aria-label="Add a clock"><button type="button" data-action="clock-add">Add</button></div></div>`);
    }
    if (has('strings') && settings().strings !== false) {
        const strings = stringsNow(ch, chat), held = strings.filter(s => s.spent === null), spent = strings.filter(s => s.spent !== null).slice(-3);
        const who = h => esc(h === 'n' ? n : u);
        out.push(`<div class="mw-bond-block mw-strings" data-anchor="bond-strings"><h4>Strings <small>who holds what over whom</small></h4>
            ${held.length ? `<ul class="mw-string-list">${held.map(s => `<li><span><b>${who(s.holder)}</b> holds: ${esc(s.text)}<small>${{ secret: 'from a secret', crime: 'from a crime', story: 'from the story', you: 'added by you' }[s.from] ?? ''}</small></span>
                <span class="mw-string-btns"><button type="button" class="mw-text-btn" data-string-spend="${esc(s.key)}">Spent</button><button type="button" class="mw-x" data-string-gone="${esc(s.key)}" aria-label="Let it go">\u2715</button></span></li>`).join('')}</ul>` : '<p class="mw-fine">No one holds anything over the other yet.</p>'}
            ${spent.length ? `<p class="mw-fine">Spent: ${spent.map(s => `${who(s.holder)} (${esc(s.text)})`).join('; ')}.</p>` : ''}
            <div class="mw-bond-add"><select data-string-holder aria-label="Who holds it"><option value="u">${esc(u)}</option><option value="n">${esc(n)}</option></select>
                <input type="text" maxlength="90" data-string-new placeholder="holds (e.g. saw them cry)" aria-label="Add a string"><button type="button" data-action="string-add">Add</button></div></div>`);
    }
    const cyc = has('cycle') && settings().traumaBonds !== false ? cyclesNow(ch, chat) : null;
    const bonded = cyc ? [['u', u, n], ['c', n, u]].filter(([k]) => cyc[k].on) : [];
    if (bonded.length) out.push(`<div class="mw-bond-block" data-anchor="bond-cycle"><h4>Trauma bond</h4>${bonded.map(([k, a, b]) => { const c = cyc[k];
        return `<p class="mw-cycle"><b>${esc(a)} to ${esc(b)}</b> ${c.strength >= 70 ? 'deep' : c.strength >= 45 ? 'taking hold' : 'forming'} \u00b7 now at ${esc(STAGES[c.stage])} \u00b7 falls back on ${esc(c.response)}${c.dissonance >= 25 ? ' \u00b7 needs them more than they think of them' : ''}</p>`; }).join('')}
        <p class="mw-fine">Read from the story: harm, then warmth, again and again. Consequences for you are under Settings \u203a Feelings and people.</p></div>`);
    if (has('points') && settings().turningPoints !== false) {
        const points = pointsNow(ch, chat).slice(-5);
        if (points.length) out.push(`<div class="mw-bond-block" data-anchor="bond-points"><h4>Turning points <small>what this is built on</small></h4><ul class="mw-points${settings().bondLook === 'list' ? '' : ' mw-timeline'}">${[...points].reverse().map(p => `<li>${esc(p.text)}<small>${p.pos < 0 ? 'from the lorebook' : `${Math.max(0, now - 1 - p.pos)} ago`}</small></li>`).join('')}</ul></div>`);
    }
    if (has('shelf') && settings().shelf !== false) {
        const shelf = shelfNow(ch, chat).filter(x => x.paid === null), flat = isFlat(movesNow(ch, chat));
        out.push(`<div class="mw-bond-block mw-shelf" data-anchor="bond-shelf"><h4>Chekhov\u2019s shelf <small>planted, not paid off yet</small></h4>
            ${flat && shelf.length ? '<p class="mw-shelf-flat">Things have gone quiet. Pay one of these off?</p>' : ''}
            ${shelf.length ? `<ul class="mw-string-list">${shelf.slice(-8).map(x => `<li><span>${esc(x.text)}</span><span class="mw-string-btns"><button type="button" class="mw-chip-btn" data-shelf-pay="${esc(x.key)}">Pay off now</button><button type="button" class="mw-x" data-shelf-gone="${esc(x.key)}" aria-label="Take it off the shelf">\u2715</button></span></li>`).join('')}</ul>` : '<p class="mw-fine">Nothing on the shelf yet. The story adds what it plants; you can add your own.</p>'}
            <div class="mw-bond-add"><input type="text" maxlength="60" data-shelf-new placeholder="Add one (e.g. the gun in the drawer)" aria-label="Add to the shelf"><button type="button" data-action="shelf-add">Add</button></div></div>`);
    }
    if (has('web') && wn) out.push(webView(wn, n, u));
    return out.join('');
}

// 3.2: the web as a list (the view for any size of cast): focus, found shapes, the people with their ties as chips,
// and a quiet list. Taps only.
const FOCUS = [['me', 'Around me'], ['them', 'Around them'], ['all', 'Everyone']];
export function webView(wn, n, u) {
    const { web, shapes } = wn, focus = ui.webFocus ?? 'them', center = focus === 'me' ? u.toLowerCase().split(/\s+/)[0] : focus === 'them' ? n.toLowerCase().split(/\s+/)[0] : '';
    const keys = focusOn(web, center).filter(k => web.nodes.has(k)), people = keys.map(k => web.nodes.get(k)).filter(p => p.kind !== 'n' && p.kind !== 'u');
    const awake = people.filter(p => !p.dormant), quiet = people.filter(p => p.dormant);
    const ties = p => [...web.edges.values()].filter(e => (e.a === p.key || e.b === p.key)).flatMap(e => edgeWords(e).map(w => e.a === p.key ? `${w === 'together' ? 'with' : w === 'involved' ? 'involved with' : w === 'family' ? 'family of' : w} ${web.nodes.get(e.b)?.name ?? e.b}` : '')).filter(Boolean).slice(0, 4);
    const toward = p => [...web.edges.values()].filter(e => e.b === p.key).flatMap(e => edgeWords(e).filter(w => ['wants', 'needs', 'fears', 'suspects', 'protects', 'threatens', 'jealous'].includes(w)).map(w => `${web.nodes.get(e.a)?.name ?? e.a} ${w}`)).slice(0, 2);
    return `<div class="mw-bond-block mw-web" data-anchor="bond-web"><h4>The web <small>who knows whom</small></h4>
        <div class="mw-pills mw-web-focus" role="group" aria-label="Focus">${FOCUS.map(([v, l]) => `<button type="button" data-web-focus="${v}" class="${focus === v ? 'is-on' : ''}" aria-pressed="${focus === v}">${l}</button>`).join('')}</div>
        ${shapes.length ? `<div class="mw-web-shapes">${shapes.slice(0, 4).map(s => `<p class="mw-web-shape"><b>${esc(s.kind === 'watcher' ? 'Jealous watcher' : s.kind === 'protector' ? 'Protector and threat' : s.kind === 'drama' ? 'Drama triangle' : s.kind === 'square' ? 'Two couples' : s.kind.charAt(0).toUpperCase() + s.kind.slice(1))}</b> ${esc(s.text)}.</p>`).join('')}</div>` : ''}
        ${awake.length ? `<ul class="mw-web-list">${awake.map(p => `<li><span class="mw-web-name">${esc(p.name)}${p.inScene ? '<small>in the scene</small>' : ''}</span><span class="mw-web-ties">${[...ties(p), ...toward(p)].map(t => `<span class="mw-chip-tag">${esc(t)}</span>`).join('')}</span></li>`).join('')}</ul>`
            : '<p class="mw-fine">No one else yet. People join when they have a feeling or a tie with someone: from the story, their sliders, or the cast.</p>'}
        ${quiet.length ? `<p class="mw-fine">Quiet for now: ${quiet.map(p => esc(p.name)).join(', ')}. They wake when named.</p>` : ''}</div>`;
}
