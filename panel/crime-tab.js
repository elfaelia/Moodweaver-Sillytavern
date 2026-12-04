// 3.11.0 the Crime page (her ask): heat, the crimes (now and past), what who they are suggests, accomplices, and the
// evidence locker, together on one page of a person. Moved here from Facts, which keeps a one-line way in.
import { getCast, playerName } from '../app/chat.js';
import { crimesNow } from '../app/replies.js';
import { settings } from '../app/settings.js';
import { ctx, ui } from '../app/state.js';
import { effectiveChat } from '../engine/ledger.js';
import { COVERS, CRIME_KINDS, CRIME_STATES, ENDS, HER, LOOKS, LOYALTY, VIEWS, crimeLabel, crimeView, isPast, suggestCrimes } from '../engine/crimes.js';
import { EVIDENCE_TYPES, EV_STATES, FADE_AFTER, HIDES, evidenceLabel, keepsTrophies } from '../engine/evidence.js';
import { escapeHtml as esc, shortName } from '../engine/util.js';

const chipRow = (list, on, attrs) => `<div class="mw-secret-chips" role="group">${list.map(([k, label]) => `<button type="button" class="mw-chip-btn" ${attrs(k)} aria-pressed="${on(k)}">${esc(label)}</button>`).join('')}</div>`;

export function crimePage(state, ch) {
    if (settings().crimes === false) return '<p class="mw-fine">Crimes are off in Settings.</p>';
    const cr = crimesNow(ch, effectiveChat(ctx().chat ?? [])); if (!cr) return '<p class="mw-fine">Turn Moodweaver on for this character to track crimes.</p>';
    const you = shortName(playerName()), them = shortName(ch.name);
    if (ui.who === 'user') {
        const mine = cr.crimes.filter(c => c.her !== 'unaware'), ev = cr.evidence.filter(e => ['found', 'taken'].includes(e.state));
        return `<section class="mw-crime-page"><div class="mw-profile-voice mw-crimes"><span class="mw-profile-sub">${esc(them)}\u2019s crimes ${esc(you)} is part of <small>set on ${esc(them)}\u2019s Crime page</small></span>
            ${mine.length ? mine.map(c => `<p class="mw-crime-mini"><b>${esc(crimeLabel(c.kind))}</b> ${esc(c.what)} <small>${esc(HER.find(h => h[0] === c.her)?.[1] ?? '')} \u00b7 ${esc(CRIME_STATES.find(s => s[0] === c.state)?.[1] ?? '')}</small></p>`).join('') : '<p class="mw-fine">None yet.</p>'}
            ${ev.length ? `<span class="mw-crime-q">Evidence ${esc(you)} ${ev.some(e => e.state === 'taken') ? 'found or took' : 'found'}</span>${ev.map(e => `<p class="mw-crime-mini"><b>${esc(evidenceLabel(e.type))}</b> ${esc(e.t)} <small>${e.state === 'taken' ? 'taken' : 'found'} \u00b7 ${e.heKnows ? `${esc(them)} knows` : `${esc(them)} doesn\u2019t know`}</small></p>`).join('')}` : ''}</div></section>`;
    }
    const h = cr.heat, lit = Math.round(h.value / 10), stars = Array.from({ length: 10 }, (_, i) => `<i class="${i < lit ? 'is-lit' : ''}${i >= 8 ? ' is-edge' : ''}"></i>`).join('');
    const byKey = Object.fromEntries(cr.crimes.map(c => [c.key, c]));
    const from = (h.parts ?? []).filter(p => p.v > 0 && byKey[p.key]).slice(0, 3).map(p => `${esc(crimeLabel(byKey[p.key].kind).toLowerCase())} (${esc(byKey[p.key].what)}) ${p.v}`).join(' \u00b7 ');
    const heat = `<div class="mw-profile-voice mw-crimes"><span class="mw-profile-sub">Heat <small>${esc(h.word)} \u00b7 ${h.value} of 100</small></span>
        <div class="mw-stress-stars" role="img" aria-label="Heat ${h.value} of 100">${stars}</div>
        <p class="mw-fine">${h.level ? `Sent as ${h.level >= 2 ? 'real heat: covering tracks, watching who asks' : 'care: keeping the story straight'}.` : 'Quiet: nothing is sent unless the scene comes near a crime.'} No dice: nobody is caught unless the story writes it or you tap Caught.${from ? ` Most of it from: ${from}.` : ''}</p>
        <span class="mw-crime-q">Who has ${esc(them)}\u2019s back</span>${chipRow(COVERS, k => (state.crimeCover ?? 'none') === k, k => `data-crime-cover="${k}"`)}
        <span class="mw-crime-q">How ${esc(them)} sees crimes in general${(state.crimeView ?? 'auto') === 'auto' ? ` <small>now: ${esc(VIEWS.find(v => v[0] === crimeView(state))[1].toLowerCase())}</small>` : ''}</span>${chipRow(VIEWS, k => (state.crimeView ?? 'auto') === k, k => `data-crime-view="${k}"`)}
        <details class="mw-crime-help"><summary>How heat works</summary><p class="mw-fine">Each crime adds heat by how serious it is, who would come looking, what was left behind and how many people it was. It cools over time, faster with someone strong behind them. Evidence still out there keeps it warm; evidence with the police presses hard. Accomplices who might talk add risk. Past crimes weigh lightly. Skills (Lying, Stealth, Covering tracks\u2026) and traits (methodical, cunning, charming; or impulsive, reckless) make them better or worse at keeping it quiet.</p></details></div>`;
    // What who they are suggests: one tap opens Add a crime with that kind picked.
    const sugg = suggestCrimes(state, cr.crimes);
    const suggest = sugg.length ? `<div class="mw-profile-voice"><span class="mw-profile-sub">Suggested from who ${esc(them)} is <small>tap to add one</small></span>${chipRow(sugg.map(k => [k, `\uff0b ${crimeLabel(k)}`]), () => false, k => `data-crime-suggest="${k}"`)}</div>` : '';
    const castNames = getCast(ch).map(p => p.name).filter(Boolean);
    const row = c => {
        const acc = Object.entries(c.acc ?? {}), names = [...new Set([...castNames, ...acc.map(([nm]) => nm)])];
        const ev = cr.evidence.filter(e => e.crime === c.key);
        return `<details class="mw-crime"><summary><b>${esc(crimeLabel(c.kind))}</b> ${esc(c.what)}<small>${(c.count ?? 1) > 1 ? `${c.count} people \u00b7 ` : ''}${esc(LOOKS.find(l => l[0] === c.look)?.[1] ?? '')} \u00b7 ${esc(CRIME_STATES.find(s => s[0] === c.state)?.[1] ?? '')}${c.her !== 'unaware' ? ` \u00b7 ${esc(you)} ${esc(c.her)}` : ''}${ev.length ? ` \u00b7 ${ev.length} evidence` : ''}${c.by === 'story' ? ' \u00b7 logged by the story' : ''}</small></summary>
        <span class="mw-crime-q">When</span>${chipRow([['auto', 'By itself'], ['now', 'Now'], ['past', 'In the past']], k => (c.when ?? 'auto') === k, k => `data-crime-set="${c.key}" data-crime-field="when" data-crime-value="${k}"`)}
        <span class="mw-crime-q">Who would come looking</span>${chipRow(LOOKS, k => c.look === k, k => `data-crime-set="${c.key}" data-crime-field="look" data-crime-value="${k}"`)}
        <span class="mw-crime-q">Loose ends${c.ev?.live ? ` <small>${c.ev.live} piece${c.ev.live > 1 ? 's' : ''} of evidence still out there</small>` : ''}</span>${chipRow(ENDS, k => c.ends === k, k => `data-crime-set="${c.key}" data-crime-field="ends" data-crime-value="${k}"`)}
        <span class="mw-crime-q">${esc(you)}</span>${chipRow(HER, k => c.her === k, k => `data-crime-set="${c.key}" data-crime-field="her" data-crime-value="${k}"`)}
        <span class="mw-crime-q">Where it stands</span>${chipRow(CRIME_STATES, k => c.state === k, k => `data-crime-set="${c.key}" data-crime-field="state" data-crime-value="${k}"`)}
        <span class="mw-crime-q">How ${esc(them)} sees this one${c.view === 'auto' ? ` <small>now: ${esc(VIEWS.find(v => v[0] === crimeView(state, c))[1].toLowerCase())}</small>` : ''}</span>${chipRow(VIEWS, k => c.view === k, k => `data-crime-set="${c.key}" data-crime-field="view" data-crime-value="${k}"`)}
        <span class="mw-crime-q">Who helped <small>tap a name</small></span>${names.length ? chipRow(names.map(nm => [nm, nm]), nm => acc.some(([a]) => a === nm), nm => `data-crime-acc="${c.key}" data-acc-name="${esc(nm)}"`) : ''}
        <input type="text" data-crime-acc-new="${c.key}" maxlength="40" enterkeyhint="done" placeholder="Add someone by name" aria-label="Add someone who helped">
        ${acc.map(([nm, l]) => `<span class="mw-crime-q">${esc(nm)}</span>${chipRow(LOYALTY, k => l === k, k => `data-crime-loyal="${c.key}" data-acc-name="${esc(nm)}" data-loyal="${k}"`)}`).join('')}
        ${c.by === 'story' ? `<button type="button" class="mw-chip-btn" data-crime-set="${c.key}" data-crime-field="gone" data-crime-value="1">\u2715 Not a crime, drop it</button>` : `<button type="button" class="mw-chip-btn" data-crime-remove="${c.line}">\u2715 Remove this crime</button>`}</details>`;
    };
    const now = cr.crimes.filter(c => !isPast(c, cr.now)), past = cr.crimes.filter(c => isPast(c, cr.now));
    const kindPick = ui.crimeKind ?? 'murder';
    const add = `<details class="mw-crime-add"${ui.crimeAddOpen ? ' open' : ''}><summary>\uff0b Add a crime</summary>
        <div class="mw-pf"><span>What kind</span><div class="mw-secret-chips" role="group" data-crime-new="kind">${[...CRIME_KINDS.map(k => [k[0], k[1]]), ['other', 'Something else']].map(([k, label]) => `<button type="button" class="mw-chip-btn" data-crime-pick="${k}" aria-pressed="${k === kindPick}">${esc(label)}</button>`).join('')}</div></div>
        <label class="mw-pf"><span>What happened</span><input type="text" data-crime-new="what" maxlength="80" placeholder="in a few words"></label>
        <label class="mw-pf"><span>Victims, if any <small>commas between names; several count as several</small></span><input type="text" data-crime-new="victim" maxlength="150" placeholder="Kate, Rachel"></label>
        <div class="mw-pf"><span>When</span><div class="mw-secret-chips" role="group" data-crime-new="when">${[['now', 'Now'], ['past', 'In the past']].map(([k, label]) => `<button type="button" class="mw-chip-btn" data-crime-pick="${k}" aria-pressed="${k === 'now'}">${label}</button>`).join('')}</div></div>
        <div class="mw-pf"><span>Who would come looking</span><div class="mw-secret-chips" role="group" data-crime-new="look">${LOOKS.map(([k, label]) => `<button type="button" class="mw-chip-btn" data-crime-pick="${k}" aria-pressed="${k === 'someone'}">${esc(label)}</button>`).join('')}</div></div>
        <div class="mw-pf"><span>Loose ends</span><div class="mw-secret-chips" role="group" data-crime-new="ends">${ENDS.map(([k, label]) => `<button type="button" class="mw-chip-btn" data-crime-pick="${k}" aria-pressed="${k === 'loose'}">${esc(label)}</button>`).join('')}</div></div>
        <div class="mw-pf"><span>${esc(you)}</span><div class="mw-secret-chips" role="group" data-crime-new="her">${HER.map(([k, label]) => `<button type="button" class="mw-chip-btn" data-crime-pick="${k}" aria-pressed="${k === 'unaware'}">${esc(label)}</button>`).join('')}</div></div>
        <button type="button" class="mw-chip-btn mw-crime-add-btn" data-action="crime-add">Add this crime</button></details>`;
    const crimes = `<div class="mw-profile-voice mw-crimes"><span class="mw-profile-sub">Crimes <small>${now.length ? `${now.length} now` : 'none now'} \u00b7 the story logs new ones</small></span>
        ${now.map(row).join('')}${add}
        ${past.length ? `<details class="mw-crime-past"><summary><span class="mw-profile-sub">Past <small>${past.length} \u00b7 sent only when your words touch one</small></span></summary>${past.map(row).join('')}</details>` : ''}</div>`;
    return `<section class="mw-crime-page">${heat}${suggest}${crimes}${evidenceBlock(state, cr, them, you)}</section>`;
}

// The evidence locker: one card per item, typed here or logged by the story.
function evidenceBlock(state, cr, them, you) {
    if (settings().evidence === false) return '';
    const crimeOpts = sel => `<option value="">No crime picked</option>${cr.crimes.map(c => `<option value="${c.key}"${sel === c.key ? ' selected' : ''}>${esc(`${crimeLabel(c.kind)}: ${c.what}`.slice(0, 60))}</option>`).join('')}`;
    const card = e => {
        const typed = e.by === 'you', fade = e.type === 'traces' && e.state === 'hidden' && e.pos >= 0 && !e.faded ? Math.max(1, Math.ceil((FADE_AFTER - (cr.now - e.pos)) / 2)) : 0;
        return `<div class="mw-secret mw-evidence${e.faded || ['destroyed'].includes(e.state) ? ' is-gone' : ''}">
            <div class="mw-secret-top">${typed ? `<textarea data-ev-line="${e.line}" rows="2" maxlength="100" aria-label="What it is">${esc(e.t)}</textarea>` : `<p><b>${esc(e.t)}</b><small>${e.by === 'cover' ? ' left by a rushed clean-up' : ' logged by the story'}</small></p>`}<button type="button" class="mw-fam-del" data-ev-del="${e.key}" data-ev-line-del="${typed ? e.line : ''}" aria-label="Remove this evidence">\u2715</button></div>
            ${e.faded ? '<p class="mw-fine">Faded: there\u2019s nothing left of it to find.</p>' : fade ? `<p class="mw-fine">Traces fade: about ${fade} more repl${fade > 1 ? 'ies' : 'y'} unless found.</p>` : ''}
            ${e.cover ? `<p class="mw-fine">${esc(them)} dealt with it${e.cover === 'clean' ? ', cleanly' : ', in a hurry, and it left traces'}.</p>` : ''}
            <label class="mw-pf mw-pf-wide"><span>What it looks like <small>exactly what it is, sent with it</small></span><textarea data-ev-field="${e.key}:note" rows="3" maxlength="300" placeholder="Twelve Polaroids, rubber-banded, each girl taped to a chair under the red lamp, dates on the back in his hand">${esc(e.note ?? '')}</textarea></label>
            <label class="mw-secret-pick"><span>Kind</span><select data-ev-field="${e.key}:type">${EVIDENCE_TYPES.map(t => `<option value="${t[0]}"${t[0] === e.type ? ' selected' : ''}>${esc(t[1])}</option>`).join('')}</select></label>
            <label class="mw-secret-pick"><span>From</span><select data-ev-field="${e.key}:crime">${crimeOpts(e.crime)}</select></label>
            <label class="mw-secret-pick"><span>Where it is</span><input type="text" data-ev-field="${e.key}:where" maxlength="60" enterkeyhint="done" placeholder="the Dark Room, a locked cabinet" value="${esc(e.where)}"></label>
            <span class="mw-crime-q">How well hidden</span>${chipRow(HIDES.map(x => [x[0], x[1]]), k => e.hide === k, k => `data-ev-hide="${e.key}" data-ev-value="${k}"`)}
            <span class="mw-crime-q">Where it stands</span>${chipRow(EV_STATES, k => e.state === k, k => `data-ev-state="${e.key}" data-ev-value="${k}"`)}
            ${['found', 'taken'].includes(e.state) ? `<span class="mw-crime-q">Does ${esc(them)} know ${esc(you)} found it?</span>${chipRow([['no', 'No'], ['yes', 'Yes']], k => (k === 'yes') === Boolean(e.heKnows), k => `data-ev-knows="${e.key}" data-ev-value="${k}"`)}` : ''}
            ${chipRow([['trophy', '\u2727 Kept as a keepsake']], () => Boolean(e.trophy), () => `data-ev-trophy="${e.key}"`)}
        </div>`;
    };
    const live = cr.evidence.filter(e => !e.faded && e.state !== 'destroyed'), gone = cr.evidence.filter(e => e.faded || e.state === 'destroyed');
    const keeper = keepsTrophies(state, state.trophyPick), pick = state.trophyPick ?? 'auto';
    const draft = `<div class="mw-secret mw-evidence"><div class="mw-secret-top"><textarea data-ev-line="new" rows="2" maxlength="100" placeholder="${cr.evidence.length ? 'Another piece' : 'Polaroids of the girls, in a shoebox'}" aria-label="New evidence"></textarea></div></div>`;
    return `<div class="mw-profile-voice mw-evidence-locker"><span class="mw-profile-sub">Evidence <small>sent only when the scene or your words come near it, or it just moved</small></span>
        ${live.map(card).join('')}${ui.evDraft || !cr.evidence.length ? draft : cr.evidence.filter(e => e.by === 'you').length < 20 ? '<button type="button" class="mw-fam-add" data-action="ev-add">\uff0b Add evidence</button>' : ''}
        ${gone.length ? `<details class="mw-crime-past"><summary><span class="mw-profile-sub">Gone <small>${gone.length} destroyed or faded</small></span></summary>${gone.map(card).join('')}</details>` : ''}
        <span class="mw-crime-q">Keepsakes comfort ${esc(them)}${pick === 'auto' ? ` <small>now: ${keeper ? 'yes' : 'no'}, from who ${esc(them)} is</small>` : ''}</span>${chipRow([['auto', 'From who they are'], ['yes', 'Yes'], ['no', 'No']], k => pick === k, k => `data-trophy-pick="${k}"`)}
        <p class="mw-fine">Kind decides what finding it tells ${esc(you)}: photos and remains mean ${esc(you)} knows; a weapon, keepsake, papers, tools or traces make ${esc(you)} suspect. Nobody finds anything by chance: well hidden means only a deliberate search of that exact place could. Getting rid of something goes clean or leaves traces by ${esc(them)}\u2019s skills, traits, who has ${esc(them)}\u2019s back and how much heat there is.</p></div>`;
}
