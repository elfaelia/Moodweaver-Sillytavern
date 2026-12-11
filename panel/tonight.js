// Tonight (2.0): the scene at a glance, the panel's home page. Each person is a star: its core is the strongest
// true feeling and a cooler ring around it is what they let show, so a mask can be seen. The line between the two
// main stars is their dynamic. Low needs and stress circle the character as small moons, side characters sit
// below, and the song turns at the top. Every part is one big tap that opens the page it stands for.
import { withLift } from '../app/v5/meters5.js';
import { isV5 } from '../app/v5/engine.js';
import { liveState } from '../app/v5/view.js';
import { dynNowName } from './v2/dyn.js';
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
import { BY_ID, sectionOf } from '../data/catalogue.js';
import { tagLabel } from './rows.js';
import { directBlock } from '../app/direct.js';
import { arcsCard } from './arcs-card.js';
import { loreActive, lorePeople, lorePlaces } from '../app/lore.js';
import { writerState } from '../app/writer.js';
import { icon } from './icons.js';
import { planetOf } from './planets.js';
import { beatPanel, maybePanels, sceneHead, sceneRoom } from './v2/scene.js';
import { beat, feelings, holdingNormal, leverage, possible, tension, tensionKinds } from '../app/model.js';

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

// Lorebook (3.13.16): the entries live on their own page (Scene \u203a Lorebook, panel/lore-page.js). Scene keeps the
// quick offers (people whose entries fired) and one big row that opens the page.
function loreRow(ch, live) {
    const here = splitPresent(live?.present).map(n => n.toLowerCase()), lore = lorePeople(ch).filter(n => !here.includes(n.toLowerCase()));
    const offer = lore.length ? `<div class="mw-tn-passing is-lore"><span>From the lorebook</span>${lore.map(n => `<button type="button" class="mw-tn-pass" data-board-addcast="${esc(n)}" title="Add ${esc(n)} to the cast">\uff0b ${esc(n)}</button>`).join('')}</div>` : '';
    const active = loreActive().filter(e => e.kind !== 'quiet').length, places = lorePlaces().length, unsorted = loreActive().filter(e => !e.set).length;
    return `${offer}<button type="button" class="mw-tn-lorebtn" data-scene-page="lore"><span><b>Lorebook</b><small>${active} active now${places ? ` \u00b7 ${places} place${places > 1 ? 's' : ''}` : ''}${unsorted ? ` \u00b7 ${unsorted} to sort` : ''}</small></span><i aria-hidden="true">\u203a</i></button>`;
}
// The cast on Tonight: everyone in the scene; the ones off scene fold into one chip once there are more than a few,
// so a big cast never crowds the page.
const castFeel = (ch, id) => { try { return feelings(ch, id).filter(f => f.layer !== 'disposition').map(f => [f.id, f.value]); } catch { return []; } };
function castStars(cast, ch = null) {
    // 5.1.42: on Moodweaver 5 a side character's feelings come from the story's record, not their saved list.
    const v5 = p => ch && isV5(ch) && p.state ? { ...p.state, moods: { ...Object.fromEntries(Object.entries(p.state.moods ?? {}).filter(([id]) => sectionOf(BY_ID[id] ?? {}) !== 'mood')), ...Object.fromEntries(castFeel(ch, p.id)) } } : p.state;
    const s = p => star('cast', p.name, v5(p), { castId: p.id, small: true, away: !p.inScene });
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
export function tonightView(ch, savedChar, live = liveFor(ch)) {
    // 5.1.42: on Moodweaver 5 the stars read the live feelings (the saved ones are from before 5), and the dynamic's
    // name is the one Dynamics and Overview show.
    const V5 = isV5(ch), charState = V5 ? liveState('char', ch) ?? savedChar : savedChar, userState = V5 ? liveState('user', ch) ?? getUserState() : getUserState(), cast = getCast(ch);
    // Low needs and stress circle the character.
    const moons = (live?.needs ?? []).filter(n => n.known && n.value <= 35).slice(0, 4).map(n => ({ c: NEED_TINT[n.id] ?? '#c9b8f0', t: `${n.label} low` }));
    const stress = stressNow(ch); if (stress?.level >= 1) moons.push({ c: '#e26d7a', t: `Stress: ${stress.word}` });
    const body = live?.state?.length ? live.state.slice(0, 3).map(t => t.text) : [];
    const you = settings().youTrack !== false ? (reactions(ch).condition ?? []).slice(0, 3) : [];
    // The dynamic between them.
    const bond = bondData(ch), d = bond.on ? computeBond(withLift(ch, bond), Infinity, shortName(ch.name), shortName(playerName()), bondAxes(ch), bondList(ch)) : null;
    const dyn = V5 ? dynNowName(ch) : d?.dynamic?.name ?? '', under = V5 ? '' : d?.under?.name ?? '';
    const a = feelingsOf(charState), b = feelingsOf(userState), ca = a.top ? tint(a.top) : '#d9d2ea', cb = b.top ? tint(b.top) : '#d9d2ea';
    const heat = Math.max(...['heated', 'aroused', 'horny', 'lustful'].map(id => Math.max(charState?.moods?.[id] ?? 0, userState?.moods?.[id] ?? 0)));
    const song = mus.now?.name ? `<button type="button" class="mw-tn-song${mus.now.playing ? ' is-playing' : ''}" data-dock="music" aria-label="Music: ${esc(mus.now.name)}"><span class="mw-tn-eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="mw-tn-song-text"><b>${esc(mus.now.name)}</b><small>${esc(mus.now.artist || 'Music')}${mus.now.playing ? '' : ' \u00b7 paused'}</small></span>${icon('music')}</button>` : '';
    const empty = !a.top && !b.top && !body.length;
    // How near they are: the warmer of friendship and romance. It sets the thread's weight, and a cold one frays it.
    const near = d ? Math.max(d.f ?? 0, d.r ?? 0) : 0, nearWord = d ? ((d.r ?? 0) > (d.f ?? 0) ? d.romance : d.friend) : '';
    const w = (1.4 + Math.max(0, near) / 100 * 2.6).toFixed(1), cold = near < 0;
    const here = cast.filter(p => p.inScene).length, away = cast.length - here, stars = castStars(cast, ch);
    // 4.0.1: the header, the arch and the room are drawn by panel/v2/scene.js.
    const where = live?.found ? live.location ?? '' : '', place = where.split(',')[0].trim() || 'This scene', rest = where.includes(',') ? where.split(',').slice(1).join(',').trim() : '';
    const when = [live?.found ? live.time : '', live?.sky?.time ? { dawn: 'dawn', day: 'daytime', dusk: 'dusk', night: 'night' }[live.sky.time] ?? '' : '', live?.sky?.weather && live.sky.weather !== 'clear' ? live.sky.weather : ''].filter(Boolean).join(' \u00b7 ');
    const feelWord = (f, said) => f.top ? tagLabel(f.top).toLowerCase() : said[0] ?? '';
    const all = [...cast].sort((x, y) => y.inScene - x.inScene);
    return `<section class="mw-tonight v2-scene" data-sky="${esc(live?.sky?.time ?? '')}" data-weather="${esc(live?.sky?.weather ?? '')}">
        ${sceneHead({ place, rest, when, dyn, under, hasBond: Boolean(d) })}
        ${sceneRoom({ charName: ch.name, userName: playerName(), charWord: feelWord(a, body), userWord: feelWord(b, you), cast, hasBond: Boolean(d), near })}
        ${beatPanel({ b: beat(ch), list: tension(ch), kinds: tensionKinds(ch), hold: holdingNormal(), dyn: d ? dyn || 'Their dynamic' : '', cue: d?.dynamic?.cue ? `: ${d.dynamic.cue}` : '', near, nearWord: d ? nearWord : '', cold })}
        ${d ? '' : '<button type="button" class="v2-dash v2-setup" data-dock="us"><span class="v2-tab is-o">Their bond</span>Tap to set up their bond.</button>'}
        ${maybePanels(possible(ch), leverage(ch))}
        ${moons.length ? `<p class="v2-scene-note">${esc(shortName(ch.name))}: ${esc(moons.map(m => m.t).join(', '))}</p>` : ''}
        ${song}
        <div class="v2-cast-tools">
            <button type="button" class="mw-tn-add" data-action="cast-new" aria-pressed="${ui.castAction === 'adding'}">${icon('plus')}<span>Add a side character</span></button>
            ${all.length ? `<details class="mw-tn-away v2-cast-all" data-anchor="tonight-away"><summary>Side characters <small>${here} here${away ? ` \u00b7 ${away} off scene` : ''}</small></summary><div class="mw-rows mw-tn-cast" role="group" aria-label="Side characters">${stars.here}${stars.away}</div></details>` : ''}
        </div>
        ${ui.castAction === 'adding' ? '<div class="mw-cast-add mw-new-cast"><input type="text" data-cast-new maxlength="80" aria-label="New side character name" placeholder="Their name"><button data-action="cast-add">Add</button></div>' : ''}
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
// 5.1.44: on Moodweaver 5, "What met": what the combo picker sent this reply, what woke it, an x to retire a pairing for
// good, and the Off / Some / More picker for this character.
function metCard(ch) {
    const key = `char:${ch.avatar}`, mine = run.combosNow?.avatar === ch?.avatar ? run.combosNow : null, now = mine?.items ?? [];
    const level = settings().combos5?.[key] ?? 'more', retired = settings().combosRetired?.[key] ?? [];
    const tidy = t => { const x = String(t ?? '').trim().replace(/\.$/, ''); return x.charAt(0).toUpperCase() + x.slice(1); };
    const pick = [['off', 'Off'], ['some', 'Some'], ['more', 'More'], ['most', 'Most']].map(([v, l]) => `<button type="button" class="${level === v ? 'is-on' : ''}" data-combo-level="${v}" aria-pressed="${level === v}">${l}</button>`).join('');
    return `<details class="mw-tn-combos" data-anchor="tonight-combos"${now.length ? ' open' : ''}><summary>What met <small>${level === 'off' ? 'combos off' : now.length ? `${now.length} going to the story` : 'nothing this reply'}</small></summary>
        <div class="mw-pills" role="group" aria-label="Combos for this character">${pick}</div>
        ${now.length ? now.map(x => `<div class="mw-tn-combo"><b>${esc(x.kind)}</b><p>${esc(tidy(x.text))}</p><p class="mw-fine">Woken by: ${esc(x.why ?? '')} <button type="button" class="mw-x" data-combo-retire="${esc(x.key)}" title="Never send this pairing again">\u2715</button></p></div>`).join('')
            : `<p class="mw-fine">${level === 'off' ? 'Combos are off for this character.' : 'Nothing met on this reply. A combo only goes when something in the scene wakes it, one side of it is quiet, and it isn\u2019t about what already happened in this reply.'}</p>`}
        ${retired.length ? `<p class="mw-fine">${retired.length} pairing${retired.length > 1 ? 's' : ''} retired. <button type="button" class="mw-link" data-combo-unretire="1">Bring them back</button></p>` : ''}
    </details>`;
}
function combosCard(ch) {
    if (isV5(ch)) return metCard(ch);
    const now = run.combosNow?.avatar === ch?.avatar ? run.combosNow.items ?? [] : [];
    const groups = COMBO_ORDER.map(kind => [kind, now.filter(x => x.kind === kind)]).filter(([, l]) => l.length);
    const tidy = t => { const x = String(t ?? '').trim().replace(/\.$/, ''); return x.charAt(0).toUpperCase() + x.slice(1); };
    return `<details class="mw-tn-combos" data-anchor="tonight-combos"${now.length ? ' open' : ''}><summary>Combos now <small>${now.length ? `${now.length} going to the story` : 'none this reply'}</small></summary>
        ${groups.length ? groups.map(([kind, l]) => `<div class="mw-tn-combo"><b>${esc(kind)}</b>${l.map(x => `<p>${x.who && !tidy(x.text).startsWith(x.who) ? `<span>${esc(x.who)}:</span> ` : ''}${esc(tidy(x.text))}</p>`).join('')}</div>`).join('')
            : '<p class="mw-fine">Nothing pairs up on this reply. Combos come and go with the scene, and the caps in Settings \u203a Combos decide how many go at once.</p>'}
    </details>`;
}
