import { MORE_METERS, MORE_PRESETS, computeMore, moreWord } from '../engine/meters.js';
import { isV5 } from '../app/v5/engine.js';
import { target } from '../app/chat.js';
import { computeSides, DIALS, DIAL_LABELS, dialLevels, dialWord, cleanSides } from '../engine/sides.js';
import { SHAPE_BY_ID } from '../data/catalogue/shapes.js';
import { withLift } from '../app/v5/meters5.js';
import { computeBond, computeDesire, DESIRE_CAPS, DESIRE_SCALES, scaleWord, frustrationWord, paceOf } from '../engine/bond.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sign = v => v > 0 ? `+${v}` : `${v}`;
// -100..100 drawn centre-out, like the Sims relationship panel.
function meter(key, label, value, level, pinned, ends = ['-100', '100']) {
    return `<div class="mw-bond-meter" data-bond-kind="${key}">
        <div class="mw-bond-head"><b>${label}</b><span data-bond-level="${key}">${esc(level)}</span>
            <button type="button" class="mw-need-pin" data-bond-pin="${key}" aria-pressed="${pinned}" title="${pinned ? 'Unpin: let replies move it again' : 'Pin: hold it here'}" aria-label="${pinned ? `Unpin ${label}` : `Pin ${label}`}">${pinned ? '\u25c6' : '\u25c7'}</button></div>
        <input type="range" min="-100" max="100" step="1" value="${value}" data-bond-meter="${key}" class="mw-bond-bar" style="--mw-fill:${(value + 100) / 2}%" aria-label="${label}" aria-valuetext="${esc(level)} (${value})">
        <div class="mw-bond-scale"><span>${esc(ends[0])}</span><output data-bond-out="${key}">${value}</output><span>${esc(ends[1])}</span></div></div>`;
}
// Two thin bars under the player's row in the Bonds list.
export function bondMini(bond, chatLength, axes = null, list = null) {
    const d = computeBond(withLift(target(), bond), chatLength, 'one', 'the other', axes, list);
    const bar = (cls, v) => `<i class="mw-mini ${cls}" style="--mw-at:${Math.abs(v) / 2}%;--mw-side:${v < 0 ? 'right' : 'left'}"></i>`;
    return `<span class="mw-mini-bars" aria-hidden="true">${bar('is-f', d.f)}${bar('is-r', d.r)}</span>${bond.extra && !isV5(target()) ? `<span class="mw-mini-dyn">${esc(d.dynamic.name)}</span>` : ''}`;
}
// opts: canRead (a scene reader is set up), pending (it's reading now), savedPool (picks saved for this character).
export function bondView({ page = '', bond, charName, userName, chatLength, axes = null, list = null, tally = null, canRead = false, pending = false, savedPool = null, overlaps = [], drivers = null }) {
    // 5.1.36: on 5 the bars follow his feelings toward her (a pinned bar holds).
    const v5 = isV5(target()); if (v5) bond = withLift(target(), bond);
    const d = computeBond(bond, chatLength, charName, userName, axes, list);
    const changes = v5 ? [] : d.recent.filter(s => s.f || s.r || s.t || s.p || s.l);
    const pin = k => bond.pins[k] !== null;
    if (!bond.on) return `<section class="mw-bond is-off">
        <label class="mw-toggle"><input type="checkbox" data-bond-on> Hidden weave line for ${esc(charName)} in this chat</label>
        <p class="mw-fine">Off. The info board updates feelings instead.</p></section>`;
    // 3.2: Story gets the recent changes and the line's settings; Us gets the rest.
    const tail = `${changes.length ? `<div class="mw-bond-block" data-anchor="bond-recent"><h4>Recent changes</h4><ul class="mw-bond-recent">${changes.map(s => `<li><b>#${s.index + 1}</b>${[['f', 'friendship'], ['r', 'romance'], ['t', 'trust'], ['p', 'control'], ['l', 'pull']].filter(([k]) => s[k]).map(([k, w]) => `<span class="${s[k] > 0 ? 'is-up' : 'is-down'}">${w} ${sign(s[k])}</span>`).join('')}</li>`).join('')}</ul></div>` : ''}
        <details class="mw-bond-settings"><summary>Weave line settings</summary>
            ${isV5(target()) ? '' : `<label class="mw-toggle"><input type="checkbox" data-bond-on checked> Hidden weave line for ${esc(charName)} in this chat</label>`}
            <label class="mw-toggle"><input type="checkbox" data-bond-extra ${bond.extra ? 'checked' : ''}> ${isV5(target()) ? 'Trust, Control and Pull' : 'Trust, Control, Pull and the named dynamic'}</label>
            <p class="mw-fine">Control: who holds the doors, money and freedom. Pull: who\u2019s hooked on whom.</p>
            <p class="mw-fine">Each reply ends with a hidden line saying what changed. Swipes and deletes undo it. Pin \u25c6 a meter to hold it.</p>
        </details>
`;
    if (page === 'story') return `<section class="mw-bond">${tail}</section>`;
    return `<section class="mw-bond">
        ${bond.extra && !isV5(target()) ? `<button type="button" class="mw-dyn-jump" data-tab="dyn"><small>Dynamic</small><b>${esc(d.dynamic.name)}</b><span>\u203a</span></button>` : ''}
        ${overlapBlock(overlaps)}
        ${moreBlock(bond, list ?? [], userName)}
        ${desireCard(bond, list ?? [], charName, userName, d.sparks)}
        <div class="mw-bond-grid">
            ${meter('f', 'Friendship', d.f, d.friend, pin('f'))}
            ${meter('r', 'Romance', d.r, d.romance, pin('r'))}
            ${bond.extra ? `${meter('p', 'Control', d.p, d.control, pin('p'), [userName, charName])}${meter('l', 'Pull', d.l, d.pull, pin('l'), [userName, charName])}${meter('t', 'Trust', d.t, d.trust, pin('t'))}` : ''}
        </div>
        ${sidesBlock(bond, list ?? [], d, charName, userName)}
        ${d.sparks.length ? `<div class="mw-bond-block" data-anchor="bond-lit"><h4>Lit lately <small>turn-ons and bedroom traits the last replies set off</small></h4><div class="mw-sparks">${d.sparks.map(x => `<span class="mw-spark ${x.off ? 'is-off' : ''} ${x.fresh ? 'is-fresh' : ''}" title="Message ${x.index + 1}">${x.off ? '\u2715' : '\u2727'} ${esc(x.text)}</span>`).join('')}</div></div>` : ''}
        ${tally?.sparks?.length ? `<div class="mw-bond-block" data-anchor="bond-tally"><h4>What gets to ${esc(charName)} <small>over this chat</small></h4><div class="mw-sparks">${tally.sparks.map(x => `<span class="mw-spark ${x.off ? 'is-off' : ''}">${x.off ? '\u2715' : '\u2727'} ${esc(x.text)} <b>\u00d7${x.count}</b></span>`).join('')}</div></div>` : ''}
        ${tally?.pressed?.length ? `<div class="mw-bond-block" data-anchor="bond-pressed"><h4>Hot buttons pressed</h4><div class="mw-sparks">${tally.pressed.map(x => `<span class="mw-spark is-off">\u26a1 ${esc(x.text)} <b>\u00d7${x.count}</b></span>`).join('')}</div></div>` : ''}
        ${v5 ? "" : `<div class="mw-bond-block" data-anchor="bond-thinks"><h4>${esc(charName)} thinks ${esc(userName)} is\u2026</h4>
            <div class="mw-bond-thinks">${d.thinks.length ? d.thinks.map(t => `<span class="mw-bond-chip${t.own ? ' is-own' : ''}" title="${t.own ? 'Added by you' : `Strength ${Math.min(100, t.value)}`}">${esc(t.text)}<button type="button" data-bond-mute="${esc(t.text)}" aria-label="Remove ${esc(t.text)}">\u00d7</button></span>`).join('') : `<i class="mw-fine">Nothing yet.</i>`}</div>
            <div class="mw-bond-add"><input type="text" maxlength="40" data-bond-new placeholder="Add one (e.g. reckless)" aria-label="Add an opinion"><button type="button" data-action="bond-add">Add</button></div></div>`}
        ${page === 'us' ? '' : tail}
    </section>`;
}

// 3.0: two sides. How each feels toward the other on five dials, read from the replies (the player's from what they
// write). Each dial can be held at a level; on I steer, the player's side only moves when they change it here.
function sidesBlock(bond, list, d, n, u) {
    const v = computeSides(bond, list, paceOf(bond).cap), pins = cleanSides(bond.sides, bond.base).pins, mode = v.user === 'steer' ? 'steer' : 'auto';
    const dial = (who, k) => { const held = pins[who][k] !== null;
        return `<label class="mw-side-dial${held ? ' is-held' : ''}"><span>${DIAL_LABELS[k]}</span><select data-pills="no" data-side-pin="${who}:${k}" aria-label="${esc(`${who === 'c' ? n : u}: ${DIAL_LABELS[k]}`)}">
            <option value="" ${held ? '' : 'selected'}>${esc(dialWord(k, v[who][k]) || (k === 'x' ? 'no fear' : 'neutral'))}${held ? ' (back to auto)' : ' (auto)'}</option>
            ${dialLevels(k).map(([val, w]) => `<option value="${val}" ${held && pins[who][k] === val ? 'selected' : ''}>${esc(w)}${held && pins[who][k] === val ? ' \u25c6' : ''}</option>`).join('')}</select></label>`; };
    // 5.1.10: on 5 the dials live on Dynamics \u203a Us (with their \u2212 / +), so here only dials still held by an older pin show,
    // so a pin is never invisible. Choosing the "(auto)" step lets the story move it again.
    if (isV5(target())) {
        const held = ['c', 'u'].flatMap(who => DIALS.filter(k => pins[who][k] !== null).map(k => [who, k]));
        return held.length ? `<div class="mw-bond-block mw-sides" data-anchor="bond-sides"><h4>Held dials <small>pinned before; the dials are on Dynamics \u203a Us</small></h4>
            <div class="mw-side">${held.map(([who, k]) => `<small>${esc(who === 'c' ? n : u)}</small>${dial(who, k)}`).join('')}</div>
            <p class="mw-fine">Pick \u201cback to auto\u201d to let the story move it again.</p></div>` : '';
    }
    const shape = SHAPE_BY_ID[d.dynamic?.shape], cards = [d.dynamic, d.second].filter(Boolean);
    return `<div class="mw-bond-block mw-sides" data-anchor="bond-sides"><h4>Two sides <small>how each feels toward the other</small></h4>
        ${bond.extra && shape && d.dynamic.key !== 'Strangers' && !isV5(target()) ? `<p class="mw-side-shape"><b>${esc(shape.label)}</b> ${cards.map(c => `<span class="mw-card-tag is-${c.dark ? 'dark' : 'light'}">${esc(c.name)}</span>`).join(' ')}</p>` : ''}
        <div class="mw-side"><h5>${esc(n)} toward ${esc(u)}</h5>${DIALS.map(k => dial('c', k)).join('')}</div>
        <div class="mw-side"><h5>${esc(u)} toward ${esc(n)}</h5>
            <select data-sides-mode aria-label="Your side"><option value="auto" ${mode === 'auto' ? 'selected' : ''}>Auto</option><option value="steer" ${mode === 'steer' ? 'selected' : ''}>I steer</option></select>
            ${DIALS.map(k => dial('u', k)).join('')}</div>
        <p class="mw-fine">Auto reads your side from what you write. I steer holds it still, so it only moves when you set it here. Pick a level to hold any dial there (\u25c6); pick the first line to let it move again.</p></div>`;
}

// Ideas switched on in more than one place. The note already sends each once; this shows where, and
// the button turns the skipped copies off so the sliders match what's sent.
function overlapBlock(list = []) {
    const tidy = list.filter(o => o.drop.length);
    const shown = list.filter(o => o.drop.length || o.held?.length || o.also.length);
    if (!shown.length) return '';
    const row = o => `<li class="mw-overlap-row"><div><b>${esc(o.label)}</b>
        <span class="mw-overlap-keep">sent as ${esc(o.keep)}${o.both.length ? ` + ${o.both.map(esc).join(', ')}` : ''}</span>
        ${o.drop.length ? `<span class="mw-overlap-drop">not sent: ${o.drop.map(esc).join(', ')}</span>` : ''}
        ${o.held?.length ? `<span class="mw-overlap-held">not sent, but stays on because it feeds the meters: ${o.held.map(esc).join(', ')}</span>` : ''}
        ${o.also.length ? `<span class="mw-overlap-also">also a moodlet: ${o.also.map(esc).join(', ')}</span>` : ''}</div>
        ${o.drop.length ? `<button type="button" class="mw-overlap-tidy" data-overlap-tidy="${esc(o.key)}" aria-label="Turn off the extra ${esc(o.label)} copies">Tidy</button>` : ''}</li>`;
    return `<details class="mw-overlap" data-anchor="bond-overlap"><summary><span>\u29c9 Duplicates</span><small>${shown.length} idea${shown.length === 1 ? '' : 's'} in more than one place</small></summary>
        <p class="mw-fine">These say the same thing twice. Tidy turns off the crossed-out copies.</p>
        <ul class="mw-overlap-list">${shown.map(row).join('')}</ul>
        ${tidy.length > 1 ? `<button type="button" class="mw-overlap-all" data-overlap-tidy="">Tidy all ${tidy.length}</button>` : ''}</details>`;
}

// The desire card. Closed, it's one line: the stage, how it's showing and two thin bars. Open, every
// bar can be set with a tap and pinned like the other meters; scales you don't want can be switched off.
function desireCard(bond, list, charName, userName, sparks = []) {
    const d = bond.desire ?? {};
    if (!d.on) return `<details class="mw-desire-card is-off"><summary><span>\u2668 Desire</span><small>off in this chat</small></summary>
        <label class="mw-toggle"><input type="checkbox" data-desire-on> Track ${esc(charName)}\u2019s desire for ${esc(userName)} in this chat</label>
        <p class="mw-fine">Arousal and how it shows.</p></details>`;
    const x = computeDesire(bond, list), who = esc(userName);
    const word = (k, v) => k === 'a' ? x.stage : k === 'f' ? frustrationWord(v) : scaleWord(k, v).replace('them', who);
    const bar = (key, label) => `<div class="mw-desire-row" data-anchor="desire-${key}" data-tone="${key}"><div class="mw-bond-head"><b>${label}</b><span>${esc(word(key, x[key]))}</span>
        <button type="button" class="mw-need-pin" data-desire-pin="${key}" aria-pressed="${x.pins[key] !== null}" title="${x.pins[key] !== null ? 'Unpin: let replies move it again' : 'Pin: hold it here'}">${x.pins[key] !== null ? '\u25c6' : '\u25c7'}</button></div>
        <input type="range" min="0" max="100" step="1" value="${x[key]}" data-desire-bar="${key}" class="mw-desire-bar" style="--mw-fill:${x[key]}%" aria-label="${label}"></div>`;
    const mini = (v, tone) => `<i class="mw-desire-mini" data-tone="${tone}" style="--mw-fill:${v}%"></i>`;
    const shown = DESIRE_SCALES.filter(([k]) => x.scales[k]);
    const flavour = [x.scales.b ? scaleWord('b', x.b) : '', x.scales.t ? scaleWord('t', x.t) : ''].filter(w => w && x.a > 10).join(' \u00b7 ');
    const lit = sparks.filter(s => !s.off).slice(0, 4);
    return `<details class="mw-desire-card"><summary><span>\u2668 ${esc(x.stage)}${flavour ? ` <small>\u00b7 ${esc(flavour)}</small>` : ''}</span><span class="mw-desire-minis">${mini(x.a, 'a')}${mini(x.f, 'f')}</span></summary>
        ${bar('a', 'Arousal')}${shown.map(([k, label]) => bar(k, label)).join('')}${bar('f', 'Frustration')}
        ${lit.length ? `<div class="mw-sparks"><small>Lit lately</small>${lit.map(s => `<span class="mw-spark ${s.fresh ? 'is-fresh' : ''}">\u2727 ${esc(s.text)}</span>`).join('')}</div>` : ''}
        <div class="mw-desire-opts"><label>Tops out at<select data-desire-cap>${DESIRE_CAPS.map(([v, l]) => `<option value="${v}" ${x.cap === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
        <div class="mw-desire-scales"><small>Scales</small>${DESIRE_SCALES.map(([k, label]) => `<label class="mw-scale-chip"><input type="checkbox" data-desire-scale="${k}" ${x.scales[k] ? 'checked' : ''}> ${label}</label>`).join('')}</div>
        <p class="mw-fine">Release resets arousal and frustration. Pin \u25c6 to hold a bar.</p>
        <label class="mw-toggle"><input type="checkbox" data-desire-on checked> Track desire in this chat</label></details>`;
}

// The extra meters. Only the ones you switch on get a bar; quick picks switch on a set that suits
// a character. They shape the named dynamic and reach Claude only when they're saying something.
function moreBlock(bond, list, userName) {
    const d = computeMore(bond.more, list, paceOf(bond).cap, bond.lift?.more), on = d.on;
    const bars = on.map(k => {
        const [, label, two] = MORE_METERS.find(m => m[0] === k), v = d.values[k], pinned = d.pins[k] !== null;
        return `<div class="mw-bond-meter mw-more-meter" data-anchor="more-${k}" data-tone="${k}"><div class="mw-bond-head"><b>${label}</b><span data-more-word="${k}">${esc(moreWord(k, v).replace(/\bthem\b/, userName))}</span>
            <button type="button" class="mw-need-pin" data-more-pin="${k}" aria-pressed="${pinned}" title="${pinned ? 'Unpin: let replies move it again' : 'Pin: hold it here'}">${pinned ? '\u25c6' : '\u25c7'}</button></div>
            <input type="range" min="${two ? -100 : 0}" max="100" step="1" value="${v}" data-more-meter="${k}" data-two="${two ? 1 : 0}" class="mw-bond-bar" style="--mw-fill:${two ? (v + 100) / 2 : v}%" aria-label="${label}"></div>`;
    }).join('');
    return `<div class="mw-more">${bars ? `<div class="mw-bond-grid">${bars}</div>` : ''}
        <details class="mw-more-pick"><summary>\uff0b Meters <small>${on.length ? `${on.length} on` : 'all off'}</small></summary>
            <div class="mw-more-presets"><small>Quick picks</small>${MORE_PRESETS.map(([name]) => `<button type="button" class="mw-chip-btn" data-more-preset="${esc(name)}">${esc(name)}</button>`).join('')}<button type="button" class="mw-chip-btn" data-more-preset="">None</button></div>
            ${MORE_METERS.map(([k, label, , , , , , , desc]) => `<label class="mw-toggle mw-more-opt"><input type="checkbox" data-more-on="${k}" ${on.includes(k) ? 'checked' : ''}> <span><b>${label}</b> <small>${esc(desc)}</small></span></label>`).join('')}
            <p class="mw-fine">${isV5(target()) ? 'Each meter you switch on gives the story more to read between them.' : 'Each meter you switch on opens up more dynamics.'}</p></details></div>`;
}

// What's shaping where they stand: the strongest ties set between them, and how much his turn-ons that the
// player shows warm (or cool) the romance. Shown under the dynamic so the meters don't look like they come
// from nowhere.
export function driversLine(drivers, n, u) {
    if (!drivers || (!drivers.ties.length && !drivers.warm && !drivers.offer)) return '';
    const o = drivers.offer, offer = o ? `<span class="mw-dyn-offer"><button type="button" class="mw-dyn-driver is-offer" data-tie-offer="${esc(o.id)}" title="${esc(`${o.dynamic} has held a while. Tap to add this on ${n}\u2019s side at 50; it isn\u2019t set unless you do`)}">\uff0b ${esc(o.label.replace(/\s*\{other\}\s*/g, ' ').trim())}?</button><button type="button" class="mw-dyn-offer-x" data-tie-skip="${esc(o.id)}" aria-label="Don\u2019t suggest this again">\u00d7</button></span>` : '';
    const side = { n: `${n}\u2019s side`, u: `${u}\u2019s side`, both: 'both ways' };
    return `<div class="mw-dyn-drivers"><small>From</small>${drivers.ties.map(t => `<span class="mw-dyn-driver">${esc(t.label)} <i>${esc(side[t.side])} \u00b7 ${t.value}</i></span>`).join('')}${drivers.warm ? `<span class="mw-dyn-driver ${drivers.warm < 0 ? 'is-off' : ''}">${drivers.warm > 0 ? '\u2661' : '\u2715'} turn-ons in play <i>romance ${drivers.warm > 0 ? '+' : ''}${drivers.warm}</i></span>` : ''}${offer}</div>`;
}
