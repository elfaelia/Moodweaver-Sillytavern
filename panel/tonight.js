// Tonight (2.0): the scene at a glance, the panel's home page. Each person is a star: its core is the strongest
// true feeling and a cooler ring around it is what they let show, so a mask can be seen. The line between the two
// main stars is their dynamic. Low needs and stress circle the character as small moons, side characters sit
// below, and the song turns at the top. Every part is one big tap that opens the page it stands for.
import { getCast, getState, getUserState, playerName } from '../app/chat.js';
import { mus } from '../app/music.js';
import { boardPeople, bondAxes, bondData, bondList, liveChat, liveFor, pronounsFor, reactions, stressNow } from '../app/replies.js';
import { settings } from '../app/settings.js';
import { run, ui } from '../app/state.js';
import { activeMoods } from '../engine/state.js';
import { computeBond, roleText } from '../engine/bond.js';
import { TONES } from '../engine/tone.js';
import { hasBoard, matchMood, parseBoard } from '../engine/board.js';
import { escapeHtml as esc, shortName } from '../engine/util.js';
import { sectionOf } from '../data/catalogue.js';
import { tagLabel } from './rows.js';
import { directBlock } from '../app/direct.js';
import { arcsCard } from './arcs-card.js';
import { loreActive, loreGroups, lorePeople, lorePlaces, loreRoles, loreSecrets, loreYear } from '../app/lore.js';
import { writerState } from '../app/writer.js';
import { icon } from './icons.js';
import { planetOf } from './planets.js';

const NEED_TINT = { hunger: '#e8b36f', energy: '#b8a6e0', bladder: '#9fc6e8', hygiene: '#9fd3c9', comfort: '#e8936f', social: '#ef9fbe', fun: '#efd59c', health: '#e26d7a' };
const tint = m => TONES[m?.category] ?? m?.color ?? '#c9b8f0';

// The leading true feelings and the mask, if any, for one person.
function feelingsOf(st) {
    const all = st?.enabled === false ? [] : activeMoods(st ?? {}).filter(m => sectionOf(m) === 'mood').sort((a, b) => (st.moods[b.id] ?? 0) - (st.moods[a.id] ?? 0));
    const mask = all.find(m => m.category === 'masks'), feel = all.filter(m => m.category !== 'masks');
    return { feel: feel.slice(0, 2), mask, top: feel[0] ?? mask ?? null, value: feel[0] ? st.moods[feel[0].id] : 0 };
}
const word = (st, m) => `${esc(tagLabel(m).toLowerCase())}`;

function star(who, name, st, { moons = [], extra = '', castId = '', small = false, away = false, said = [] } = {}) {
    const f = feelingsOf(st), heard = f.top ? null : said.map(t => matchMood(t)).find(Boolean), core = f.top ? tint(f.top) : heard ? tint(heard) : '#b9b1dd', ring = f.mask ? tint(f.mask) : '';
    const words = f.feel.length ? f.feel.map(m => word(st, m)).join(' \u00b7 ') : said.length ? said.slice(0, 2).map(esc).join(' \u00b7 ') : '';
    if (small) return `<button type="button" class="mw-tn-person${away ? ' is-away' : ''}" data-who="${who}"${castId ? ` data-cast-id="${esc(castId)}"` : ''} style="--core:${core}" aria-label="Open ${esc(name)}"><span class="mw-tn-mini is-p-${planetOf('cast', name)}" aria-hidden="true"></span><span class="mw-tn-person-text"><b>${esc(name)}</b><small>${away ? 'off scene' : words || 'nothing set yet'}</small></span>${icon('chev')}</button>`;
    const size = Math.round(54 + Math.min(100, f.value) / 100 * 18);
    return `<button type="button" class="mw-tn-star is-${who}" data-who="${who}" style="--core:${core};--ring:${ring || 'transparent'};--size:${size}px" aria-label="Open ${esc(name)}">
        <span class="mw-tn-slot" aria-hidden="true"><span class="mw-tn-orb"></span></span>
        <b>${esc(name)}</b>${words ? `<small class="mw-tn-feel">${words}${f.feel[0] ? '' : said.length ? ' <em>from the story</em>' : ''}</small>` : '<small class="mw-tn-feel is-quiet">nothing set yet</small>'}
        ${f.mask ? `<em class="mw-tn-mask" style="--c:${ring}">shows: ${word(st, f.mask)}</em>` : ''}${moons.length ? `<span class="mw-tn-moons">${moons.map(m => `<i style="--c:${m.c}" title="${esc(m.t)}"></i>`).join('')}<small>${esc(moons.map(m => m.t).join(', '))}</small></span>` : ''}${extra}</button>`;
}


// Passing characters: named on the board's Present line but not in the cast. No page and no state; a faint name
// while they're here. Someone who keeps turning up (on four or more of the last 80 messages' boards) is offered
// for the cast.
const splitPresent = raw => /^(none|no one|nobody|alone|n\/a|-)$/i.test(String(raw ?? '').trim()) ? [] : String(raw ?? '').split(/\s*(?:,|;|&|\band\b)\s*/i).map(x => x.trim()).filter(x => x && x.length <= 40).slice(0, 8);
let seenCache = { key: '', counts: new Map() };
function recurring(chat) {
    const key = `${chat.length}:${chat.at(-1)?.send_date ?? ''}`; if (seenCache.key === key) return seenCache.counts;
    const counts = new Map();
    for (const m of chat.slice(-80)) if (hasBoard(m?.mes)) for (const n of new Set(splitPresent(parseBoard(m.mes)?.present).map(x => x.toLowerCase()))) counts.set(n, (counts.get(n) ?? 0) + 1);
    seenCache = { key, counts }; return counts;
}
function passingRow(ch, live) {
    const people = boardPeople(ch), here = splitPresent(live?.present).filter(n => !people.some(p => p.match(n)));
    if (!here.length) return '';
    const counts = recurring(liveChat());
    return `<div class="mw-tn-passing"><span>Also here</span>${here.map(n => { const often = (counts.get(n.toLowerCase()) ?? 0) >= 4;
        return `<button type="button" class="mw-tn-pass${often ? ' is-often' : ''}" data-board-addcast="${esc(n)}" title="${often ? `${esc(n)} keeps turning up. Tap to add them to the cast` : `Add ${esc(n)} to the cast`}">${often ? '\u2726 ' : ''}${esc(n)}${often ? ' <small>keeps turning up \u00b7 add</small>' : ' <small>\uff0b</small>'}</button>`; }).join('')}</div>`;
}

// Lorebook (2.5.0): every entry that fired lately, folded away. Say what each is: a Person (offered for the cast), a
// Place (the music reads its description when the story names it) or Other. People from it are still offered below.
const LORE_KINDS = [['person', 'Person'], ['group', 'Group'], ['place', 'Place'], ['setting', 'Setting'], ['other', 'Other'], ['quiet', 'Quiet']];
function loreRow(ch, live) {
    const here = splitPresent(live?.present).map(n => n.toLowerCase()), lore = lorePeople(ch).filter(n => !here.includes(n.toLowerCase()));
    const active = loreActive(), places = lorePlaces();
    const offer = lore.length ? `<div class="mw-tn-passing is-lore"><span>From the lorebook</span>${lore.map(n => `<button type="button" class="mw-tn-pass" data-board-addcast="${esc(n)}" title="Add ${esc(n)} to the cast">\uff0b ${esc(n)}</button>`).join('')}</div>` : '';
    // 2.5.3: a Group entry offers everyone in it at once; tap a name to leave them out first.
    const inCast = new Set(getCast(ch).map(p => p.name.toLowerCase())), off = ui.loreGroupOff ?? new Set();
    const groupOffer = loreGroups().map(([g, list]) => { const left = list.filter(m => !inCast.has(m.name.toLowerCase())); if (!left.length) return '';
        const on = left.filter(m => !off.has(`${g}|${m.name}`));
        return `<div class="mw-lore-group"><span>${esc(g)}</span><div class="mw-secret-chips">${left.map(m => `<button type="button" class="mw-chip-btn" data-lore-member="${esc(m.name)}" data-lore-group="${esc(g)}" aria-pressed="${!off.has(`${g}|${m.name}`)}">${esc(m.name)}</button>`).join('')}</div>
            <button type="button" class="mw-primary" data-lore-group-add="${esc(g)}" ${on.length ? '' : 'disabled'}>\uff0b Add ${on.length === left.length ? 'all ' : ''}${on.length}</button></div>`; }).join('');
    // 2.5.3: secrets the entries mention, for whoever they belong to.
    const owners = [{ key: 'char', name: ch.name, st: getState(ch) }, { key: 'user', name: playerName(), st: getUserState() }, ...getCast(ch).map(p => ({ key: p.id, name: p.name, st: p.state }))];
    const secrets = loreSecrets(owners).filter(x => !String(owners.find(o => o.key === x.key)?.st?.secrets ?? '').includes(x.text));
    const secretRow = secrets.length ? `<div class="mw-lore-places"><span>Secrets in the lore \u00b7 added as hidden</span>${secrets.map(x => `<button type="button" class="mw-chip-btn mw-lore-secret" data-lore-secret="${esc(x.key)}" data-text="${esc(x.text)}">\uff0b ${esc(shortName(x.name))}: ${esc(x.text)}</button>`).join('')}</div>` : '';
    if (!active.length && !places.length) return offer + groupOffer;
    const row = e => `<div class="mw-lore-row"><b>${esc(e.name)}</b>${e.set ? '' : ' <small>guess</small>'}<div class="mw-secret-chips" role="group" aria-label="What ${esc(e.name)} is">${LORE_KINDS.map(([k, label]) => `<button type="button" class="mw-chip-btn" data-lore-kind="${esc(k)}" data-lore-name="${esc(e.name)}" aria-pressed="${e.kind === k}">${label}</button>`).join('')}</div></div>`;
    const loud = active.filter(e => e.kind !== 'quiet'), quiet = active.filter(e => e.kind === 'quiet');
    const known = places.filter(p => !active.some(e => e.name.toLowerCase() === p.name.toLowerCase()));
    // 2.5.2: who the main two are to each other, when an entry says so; one tap adds it to Bond \u203a Who they are.
    const bond = bondData(ch), had = new Set((bond.roles ?? []).map(r => r.id)), n = shortName(ch.name), u = shortName(playerName()), g = pronounsFor(ch, bond);
    const roles = loreRoles(ch.name, playerName()).filter(r => !had.has(r.id)), year = loreYear();
    const roleRow = roles.length ? `<div class="mw-lore-places"><span>Who they are, from the lore</span>${roles.map(r => `<button type="button" class="mw-chip-btn" data-dyn-set="role" data-value="${esc(`${r.id}|${r.dir}`)}">\uff0b ${esc(roleText(r, n, u, g))}</button>`).join('')}</div>` : '';
    return `${offer}${groupOffer}<details class="mw-tn-lore" data-anchor="tonight-lore"><summary>Lorebook <small>${loud.length} active${places.length ? ` \u00b7 ${places.length} place${places.length > 1 ? 's' : ''}` : ''}</small></summary>
        <p class="mw-fine">Say what each entry is. A person can join the cast, bringing the feelings their entry names; a group offers everyone in it at once. A place is remembered for the music. A setting gives the story year and period. Other is only read for who they are to each other; Quiet is never read. No extra tokens: SillyTavern already sends the entries.</p>
        ${roleRow}${secretRow}${year ? `<p class="mw-fine">Story year from <b>${esc(year.name)}</b>: ${year.year} (the info board\u2019s date wins when it has one).</p>` : ''}
        ${loud.map(row).join('')}${quiet.length ? `<details class="mw-lore-quiet"><summary>Quiet <small>${quiet.length}, never read</small></summary>${quiet.map(row).join('')}</details>` : ''}${known.length ? `<div class="mw-lore-places"><span>Places remembered</span>${known.map(p => `<button type="button" class="mw-chip-btn" data-lore-kind="other" data-lore-name="${esc(p.name)}" title="Forget ${esc(p.name)} as a place">${esc(p.name)} \u2715</button>`).join('')}</div>` : ''}
    </details>`;
}
// The cast on Tonight: everyone in the scene; the ones off scene fold into one chip once there are more than a few,
// so a big cast never crowds the page.
function castStars(cast) {
    const s = p => star('cast', p.name, p.state, { castId: p.id, small: true, away: !p.inScene });
    const here = cast.filter(p => p.inScene), away = cast.filter(p => !p.inScene);
    // 2.5.3: people added from a lorebook group move in and out of the scene together with one tap.
    const groups = [...new Set(cast.map(p => p.group).filter(Boolean))].map(g => { const all = cast.filter(p => p.group === g), inn = all.every(p => p.inScene);
        return `<button type="button" class="mw-chip-btn mw-cast-groupbtn" data-cast-group="${esc(g)}" aria-pressed="${inn}">${esc(g)} \u00b7 ${inn ? 'in scene' : 'out'}</button>`; }).join('');
    const gRow = groups ? `<div class="mw-tn-groups">${groups}</div>` : '';
    return { here: gRow + here.map(s).join(''), away: away.map(s).join('') };
}
// Writers (2.0.15): who is writing, and one big tap to switch to the other.
function writerRow() {
    const w = writerState(); if (!w) return '';
    const to = w.onAlt ? w.main : w.alt, toName = w.onAlt ? w.mainName : w.altName;
    return `<div class="mw-tn-writer${w.onAlt ? ' is-alt' : ''}"><p><span aria-hidden="true">\u270e</span> ${w.nowName ? `<b>${esc(w.nowName)}</b> is writing` : 'Another connection is writing'}</p>
        <button type="button" class="mw-primary" data-writer-to="${esc(to)}" ${run.writerBusy ? 'disabled' : ''}>${run.writerBusy ? 'Switching\u2026' : `${w.onAlt ? 'Back to' : 'Switch to'} ${esc(toName)}`}</button></div>`;
}
export function tonightView(ch, charState, live = liveFor(ch)) {
    const userState = getUserState(), cast = getCast(ch);
    // Low needs and stress circle the character.
    const moons = (live?.needs ?? []).filter(n => n.known && n.value <= 35).slice(0, 4).map(n => ({ c: NEED_TINT[n.id] ?? '#c9b8f0', t: `${n.label} low` }));
    const stress = stressNow(ch); if (stress?.level >= 1) moons.push({ c: '#e26d7a', t: `Stress: ${stress.word}` });
    const body = live?.state?.length ? live.state.slice(0, 3).map(t => t.text) : [];
    const you = settings().youTrack !== false ? (reactions(ch).condition ?? []).slice(0, 3) : [];
    // The dynamic between them.
    const bond = bondData(ch), d = bond.on ? computeBond(bond, Infinity, shortName(ch.name), shortName(playerName()), bondAxes(ch), bondList(ch)) : null;
    const dyn = d?.dynamic?.name ?? '', under = d?.under?.name ?? '';
    const a = feelingsOf(charState), b = feelingsOf(userState), ca = a.top ? tint(a.top) : '#d9d2ea', cb = b.top ? tint(b.top) : '#d9d2ea';
    const heat = Math.max(...['heated', 'aroused', 'horny', 'lustful'].map(id => Math.max(charState?.moods?.[id] ?? 0, userState?.moods?.[id] ?? 0)));
    const song = mus.now?.name ? `<button type="button" class="mw-tn-song${mus.now.playing ? ' is-playing' : ''}" data-dock="music" aria-label="Music: ${esc(mus.now.name)}"><span class="mw-tn-eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="mw-tn-song-text"><b>${esc(mus.now.name)}</b><small>${esc(mus.now.artist || 'Music')}${mus.now.playing ? '' : ' \u00b7 paused'}</small></span>${icon('music')}</button>` : '';
    const empty = !a.top && !b.top && !body.length;
    // How near they are: the warmer of friendship and romance. It sets the thread's weight, and a cold one frays it.
    const near = d ? Math.max(d.f ?? 0, d.r ?? 0) : 0, nearWord = d ? ((d.r ?? 0) > (d.f ?? 0) ? d.romance : d.friend) : '';
    const w = (1.4 + Math.max(0, near) / 100 * 2.6).toFixed(1), cold = near < 0;
    const here = cast.filter(p => p.inScene).length, away = cast.length - here, stars = castStars(cast);
    return `<section class="mw-tonight" data-sky="${esc(live?.sky?.time ?? '')}" data-weather="${esc(live?.sky?.weather ?? '')}">
        ${song}
        <div class="mw-card mw-tn-pair${heat >= 41 ? ' is-hot' : ''}" data-tone="${d?.dynamic?.tone ?? 'none'}" style="--ca:${ca};--cb:${cb}">
            <div class="mw-tn-duo">
                <svg class="mw-tn-thread${cold ? ' is-cold' : ''}${d ? '' : ' is-off'}" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="mw-tn-grad" x1="0" x2="1"><stop offset="0" stop-color="${ca}"/><stop offset=".5" stop-color="var(--dyn,#f0a7c8)"/><stop offset="1" stop-color="${cb}"/></linearGradient></defs>
                    <path class="mw-tn-glow" d="M0 20 C20 4 30 36 50 20 S80 4 100 20" style="stroke-width:${(w * 3.4).toFixed(1)}px"/><path class="mw-tn-line" d="M0 20 C20 4 30 36 50 20 S80 4 100 20" style="stroke-width:${w}px"/></svg>
                ${star('char', ch.name, charState, { moons, said: body })}
                ${star('user', playerName(), userState, { said: you })}
                <button type="button" class="mw-tn-tag" data-dock="us" aria-label="Open the two of them"><i aria-hidden="true"></i>${esc(dyn || (d ? 'Their dynamic' : 'No dynamic yet'))}</button>
            </div>
            <button type="button" class="mw-tn-dyn" data-dock="us" aria-label="Open the two of them">${d?.dynamic?.cue ? `<span class="mw-tn-dyn-cue">${esc(d.dynamic.cue.charAt(0).toUpperCase() + d.dynamic.cue.slice(1))}</span>` : `<span class="mw-tn-dyn-cue">${d ? 'Their bond is on. The dynamic shows once the story gives them one.' : 'Tap to set up their bond.'}</span>`}${under ? `<span class="mw-tn-under">Underneath: <b>${esc(under.toLowerCase())}</b></span>` : ''}${d ? `<span class="mw-tn-near${cold ? ' is-cold' : ''}"><span>${esc(nearWord)}</span><i aria-hidden="true"><b style="width:${Math.round((near + 100) / 2)}%"></b></i></span>` : ''}</button>
        </div>
        <div class="mw-lab">In the scene${cast.length ? ` <small>${here} here</small>` : ''}</div>
        <div class="mw-rows mw-tn-cast" role="group" aria-label="Side characters in the scene">${stars.here}
            <button type="button" class="mw-tn-add" data-action="cast-new" aria-pressed="${ui.castAction === 'adding'}">${icon('plus')}<span>Add a side character</span></button></div>
        ${ui.castAction === 'adding' ? '<div class="mw-cast-add mw-new-cast"><input type="text" data-cast-new maxlength="80" aria-label="New side character name" placeholder="Their name"><button data-action="cast-add">Add</button></div>' : ''}
        ${stars.away ? `<details class="mw-tn-away" data-anchor="tonight-away"><summary>Off scene <small>${away}</small></summary><div class="mw-rows mw-tn-cast" role="group" aria-label="Side characters off scene">${stars.away}</div></details>` : ''}
        ${passingRow(ch, live)}${loreRow(ch, live)}
        ${writerRow()}
        ${directBlock(shortName(ch.name), shortName(playerName()))}
        ${arcsCard(ch)}
        ${combosCard(ch)}
        ${(body.length && a.top) || (you.length && b.top) ? `<div class="mw-tn-says">${body.length && a.top ? `<p><span>${esc(shortName(ch.name))}, from the story</span>${body.map(t => `<i>${esc(t)}</i>`).join('')}</p>` : ''}${you.length && b.top ? `<p><span>${esc(shortName(playerName()))}</span>${you.map(t => `<i>${esc(t)}</i>`).join('')}</p>` : ''}</div>` : ''}
        ${empty ? `<div class="mw-tn-start"><p>Nothing's set for this chat yet. Moodweaver can read the card and suggest where ${esc(shortName(ch.name))} starts.</p><button type="button" class="mw-primary" data-action="card-read" data-card-who="char">${icon('read')}<span>Read the card</span></button></div>` : ''}
    </section>`;
}

// 2.3.1: every combo line that went out with the last reply, grouped by kind, so they can be seen in one place.
// Read from the note as it was last built (app/note.js run.combosNow); nothing is worked out again here.
const COMBO_ORDER = ['Who they are', 'Dynamic layers', 'Ties and the dynamic', 'Trait bends the dynamic', 'Mood and the dynamic', 'Moods meeting', 'Natures and Mind', 'Personality types', 'Skill combo', 'Skill meets the other person', 'Mind read', 'Turn-on combo', 'Period line'];
function combosCard(ch) {
    const now = run.combosNow?.avatar === ch?.avatar ? run.combosNow.items ?? [] : [];
    const groups = COMBO_ORDER.map(kind => [kind, now.filter(x => x.kind === kind)]).filter(([, l]) => l.length);
    const tidy = t => { const x = String(t ?? '').trim().replace(/\.$/, ''); return x.charAt(0).toUpperCase() + x.slice(1); };
    return `<details class="mw-tn-combos" data-anchor="tonight-combos"${now.length ? ' open' : ''}><summary>Combos now <small>${now.length ? `${now.length} going to the story` : 'none this reply'}</small></summary>
        ${groups.length ? groups.map(([kind, l]) => `<div class="mw-tn-combo"><b>${esc(kind)}</b>${l.map(x => `<p>${x.who && !tidy(x.text).startsWith(x.who) ? `<span>${esc(x.who)}:</span> ` : ''}${esc(tidy(x.text))}</p>`).join('')}</div>`).join('')
            : '<p class="mw-fine">Nothing pairs up on this reply. Combos come and go with the scene, and the caps in Settings \u203a Combos decide how many go at once.</p>'}
    </details>`;
}
