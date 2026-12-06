// 3.13.16 Lorebook page (Scene \u203a Lorebook, her pick: folded rows that open into a card). Every entry in this bot's
// own lorebook, grouped by what it is, each a folded row (name, active now, what it's linked to). Opened, it's a card:
// big buttons for what it is (more than one can be on; Quiet stands alone) and what it's linked to, each a tap.
import { getCast, getState, getUserState, playerName } from '../app/chat.js';
import { bondData, pronounsFor } from '../app/replies.js';
import { ui, run } from '../app/state.js';
import { roleText } from '../engine/bond.js';
import { escapeHtml as esc, shortName } from '../engine/util.js';
import { loreActive, loreGroupMembers, loreGroups, loreKey, loreKinds, lorePlaces, loreRoles, loreSecrets, loreSet, loreYear } from '../app/lore.js';

const KINDS = [['person', 'Person', 'joins the cast'], ['group', 'Group', 'several people at once'], ['place', 'Place', 'remembered for scenes and music'],
    ['setting', 'Setting', 'story year and period'], ['other', 'Other', 'read only for who they are to each other'], ['quiet', 'Quiet', 'never read']];
const SHELF = { person: 'People', group: 'Groups', place: 'Places', setting: 'Setting', other: 'Other', quiet: 'Quiet' };
const YEAR = /\b(1[89]\d\d|20\d\d)\b/;
const FILTERS = [['all', 'All'], ['active', 'Active now'], ['sort', 'To sort']];

// The entries: the whole book, with the ones that fired lately on top of it (a chat lorebook or a global one the
// page couldn't load still shows what fired).
function entriesOf() {
    const active = new Map(loreActive().map(e => [loreKey(e.name), e])), out = new Map();
    for (const e of run.loreBook?.list ?? []) out.set(loreKey(e.name), { name: e.name, keys: e.keys, text: e.text, active: active.has(loreKey(e.name)), off: e.off });
    for (const [k, e] of active) if (!out.has(k)) out.set(k, { name: e.name, keys: [], text: e.text, active: true });
    return [...out.values()].map(e => ({ ...e, kinds: loreKinds(e.name, e.text), set: loreSet(e.name) }));
}
// "In the cast", "Remembered place", "Story year 1962": what an entry is linked to now, as short words for the row.
function links(e, cast) {
    const out = [], k = e.kinds, inCast = cast.find(p => p.name.toLowerCase() === e.name.toLowerCase());
    if (k.includes('person')) out.push(inCast ? `in the cast${inCast.inScene ? ', in the scene' : ''}` : 'not in the cast yet');
    if (k.includes('group')) { const m = loreGroupMembers(e.name), n = m.filter(x => cast.some(p => p.name.toLowerCase() === x.name.toLowerCase())).length; out.push(m.length ? `${m.length} people, ${n} in the cast` : 'no names found in it'); }
    if (k.includes('place')) out.push(lorePlaces().some(p => loreKey(p.name) === loreKey(e.name)) ? 'remembered place' : 'place');
    if (k.includes('setting')) { const y = String(e.text).match(YEAR)?.[1], now = loreYear(); out.push(y ? `story year ${y}${now?.name && loreKey(now.name) === loreKey(e.name) ? '' : ' (not in use)'}` : 'setting, no year in it'); }
    if (k.includes('quiet')) out.push('never read');
    else if (k.length === 1 && k[0] === 'other') out.push('read for who they are to each other');
    return out;
}
function linkCard(e, cast, groupsNow) {
    const k = e.kinds, rows = [], inCast = cast.find(p => p.name.toLowerCase() === e.name.toLowerCase());
    if (k.includes('person')) rows.push(inCast
        ? `<span class="mw-lp-link is-person">\u2192 ${esc(inCast.name)} <small>${inCast.inScene ? 'in the scene' : 'off scene'}</small></span>`
        : `<button type="button" class="mw-lp-act" data-board-addcast="${esc(e.name)}">\uff0b Add ${esc(shortName(e.name))} to the cast</button>`);
    if (k.includes('group')) {
        const m = loreGroupMembers(e.name), off = ui.loreGroupOff ?? new Set(), left = m.filter(x => !cast.some(p => p.name.toLowerCase() === x.name.toLowerCase()));
        if (!m.length) rows.push('<span class="mw-lp-none">No names found in this entry. Add them by hand from Scene if you need them.</span>');
        else rows.push(`<div class="mw-lp-members">${m.map(x => { const has = !left.includes(x); return has ? `<span class="mw-lp-link is-person">\u2192 ${esc(x.name)}</span>` : `<button type="button" class="mw-chip-btn" data-lore-member="${esc(x.name)}" data-lore-group="${esc(e.name)}" aria-pressed="${!off.has(`${e.name}|${x.name}`)}">${esc(x.name)}</button>`; }).join('')}</div>${left.length ? `<button type="button" class="mw-lp-act" data-lore-group-add="${esc(e.name)}">\uff0b Add ${left.filter(x => !off.has(`${e.name}|${x.name}`)).length} to the cast</button>` : ''}`);
    }
    if (k.includes('place')) rows.push(`<span class="mw-lp-link is-place">\u2192 Remembered place${e.keys?.length > 1 ? ` <small>also found as ${esc(e.keys.filter(x => loreKey(x) !== loreKey(e.name)).slice(0, 3).join(', '))}</small>` : ''}</span>`);
    if (k.includes('setting')) { const y = String(e.text).match(YEAR)?.[1]; rows.push(y ? `<span class="mw-lp-link is-setting">\u2192 Story year ${esc(y)} <small>the info board\u2019s date wins when it has one</small></span>` : '<span class="mw-lp-none">No year in this entry, so it sets nothing.</span>'); }
    if (k.includes('quiet')) rows.push('<span class="mw-lp-none">Never read. SillyTavern still sends it as usual.</span>');
    else if (k.length === 1 && k[0] === 'other') rows.push('<span class="mw-lp-none">Only read for who the two of you are to each other and secrets.</span>');
    return rows.join('');
}
export function lorePage(ch) {
    const all = entriesOf(), cast = getCast(ch), groupsNow = loreGroups(), filter = FILTERS.some(([f]) => f === ui.loreFilter) ? ui.loreFilter : 'all';
    const shown = all.filter(e => filter === 'active' ? e.active : filter === 'sort' ? !e.set : true);
    const count = { all: all.length, active: all.filter(e => e.active).length, sort: all.filter(e => !e.set).length };
    const books = run.loreBook?.books ?? [];
    // What the lore says about the two of them and their secrets (moved here from Scene).
    const bond = bondData(ch), had = new Set((bond.roles ?? []).map(r => r.id)), n = shortName(ch.name), u = shortName(playerName()), g = pronounsFor(ch, bond);
    const roles = loreRoles(ch.name, playerName()).filter(r => !had.has(r.id));
    const owners = [{ key: 'char', name: ch.name, st: getState(ch) }, { key: 'user', name: playerName(), st: getUserState() }, ...cast.map(p => ({ key: p.id, name: p.name, st: p.state }))];
    const secrets = loreSecrets(owners).filter(x => !String(owners.find(o => o.key === x.key)?.st?.secrets ?? '').includes(x.text));
    const found = roles.length || secrets.length ? `<div class="mw-bond-block mw-lp-found"><h4>Found in the lore</h4>
        ${roles.map(r => `<button type="button" class="mw-lp-act" data-dyn-set="role" data-value="${esc(`${r.id}|${r.dir}`)}">\uff0b ${esc(roleText(r, n, u, g))}</button>`).join('')}
        ${secrets.map(x => `<button type="button" class="mw-lp-act" data-lore-secret="${esc(x.key)}" data-text="${esc(x.text)}">\uff0b Secret for ${esc(shortName(x.name))}: ${esc(x.text)}</button>`).join('')}</div>` : '';
    const entry = e => {
        const open = ui.loreOpen === loreKey(e.name), l = links(e, cast);
        return `<details class="mw-lp-entry${e.active ? ' is-active' : ''}" data-lore-entry="${esc(loreKey(e.name))}"${open ? ' open' : ''}>
            <summary><span class="mw-lp-name">${e.active ? '<i class="mw-lp-dot" aria-label="active now"></i>' : ''}<b>${esc(e.name)}</b>${e.set ? '' : ' <small class="mw-lp-guess">guess</small>'}</span><small class="mw-lp-sum">${esc(l.join(' \u00b7 '))}</small></summary>
            <div class="mw-lp-card">
                <p class="mw-lp-label">What it is <small>tap more than one if it fits</small></p>
                <div class="mw-lp-kinds" role="group" aria-label="What ${esc(e.name)} is">${KINDS.map(([k, label]) => `<button type="button" class="mw-lp-kind" data-lore-toggle="${k}" data-lore-name="${esc(e.name)}" aria-pressed="${e.kinds.includes(k)}">${label}</button>`).join('')}</div>
                <p class="mw-lp-label">Linked to</p>
                <div class="mw-lp-links">${linkCard(e, cast, groupsNow)}</div>
                ${e.keys?.length ? `<p class="mw-fine">Keys: ${esc(e.keys.join(', '))}</p>` : ''}
                <p class="mw-lp-text">${esc(String(e.text).replace(/\s+/g, ' ').slice(0, 220))}${String(e.text).length > 220 ? '\u2026' : ''}</p>
            </div></details>`;
    };
    const shelves = ['person', 'group', 'place', 'setting', 'other'].map(k => {
        const list = shown.filter(e => e.kinds[0] === k && (e.set || filter !== 'all'));
        return list.length ? `<div class="mw-lp-shelf" data-kind="${k}"><h5 class="mw-lp-head">${SHELF[k]} <small>${esc(KINDS.find(x => x[0] === k)[2])}</small></h5>${list.map(entry).join('')}</div>` : '';
    }).join('');
    const unsorted = filter === 'all' ? shown.filter(e => !e.set && e.kinds[0] !== 'quiet') : [];
    const quiet = shown.filter(e => e.kinds[0] === 'quiet');
    const empty = !all.length ? `<p class="mw-hero-empty">${books.length ? `Nothing in ${esc(books.join(', '))} yet.` : `No lorebook is linked to ${esc(n)}. Link one in SillyTavern (the globe on the character card), and its entries show here.`}</p>` : '';
    return `<section class="mw-lore-page">
        <div class="mw-lp-top"><h3>Lorebook</h3><small>${esc(books.length ? books.join(' \u00b7 ') : 'what fired lately')} \u00b7 ${count.all} entr${count.all === 1 ? 'y' : 'ies'} \u00b7 ${count.active} active now</small></div>
        <div class="mw-pills mw-lp-filter" role="tablist" aria-label="Show">${FILTERS.map(([f, label]) => `<button type="button" role="tab" data-lore-filter="${f}" class="${filter === f ? 'is-on' : ''}" aria-selected="${filter === f}">${label} ${count[f]}</button>`).join('')}</div>
        ${found}
        ${unsorted.length ? `<div class="mw-lp-shelf is-sort"><h5 class="mw-lp-head">To sort <small>open one and tap what it is</small></h5>${unsorted.map(entry).join('')}</div>` : ''}
        ${shelves}
        ${quiet.length ? `<details class="mw-lp-quiet"><summary>Quiet <small>${quiet.length}, never read</small></summary>${quiet.map(entry).join('')}</details>` : ''}
        ${empty}
        <p class="mw-fine">Kept for ${esc(n)}\u2019s chats only. No extra tokens: SillyTavern already sends the entries; this only says what each one is.</p>
    </section>`;
}
