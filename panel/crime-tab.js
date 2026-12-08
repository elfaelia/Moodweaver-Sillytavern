// 3.11.0 the Crime page (her ask): heat, the crimes (now and past), what who they are suggests, accomplices, and the
// evidence locker, together on one page of a person. Moved here from Facts, which keeps a one-line way in.
import { getCast, playerName } from '../app/chat.js';
import { crimesNow } from '../app/replies.js';
import { settings } from '../app/settings.js';
import { ctx, ui } from '../app/state.js';
import { effectiveChat } from '../engine/ledger.js';
import { COVERS, CRIME_KINDS, CRIME_STATES, ENDS, HER, LOOKS, LOYALTY, VIEWS, crimeLabel, crimeName, crimeView, isPast, suggestCrimes } from '../engine/crimes.js';
import { EVIDENCE_TYPES, EV_STATES, FADE_AFTER, HIDES, evidenceLabel, keepsTrophies } from '../engine/evidence.js';
import { SHARED_SPOTS } from '../engine/inventory.js';
import { lorePlaces } from '../app/lore.js';
import { escapeHtml as esc, shortName } from '../engine/util.js';

// 3.13.0 (her ask: too much, massive buttons): the page reads like a case file. Each crime is a folded sheet whose
// one-line heading says what, who, when and where it stands; opened, it's a list of rows with a small label on the
// left and plain words to tap on the right, the chosen one in gold. Taps stay 44px tall; only the look got smaller.
const docRow = (label, list, on, attrs, group = '') => `<div class="mw-doc-row"><span class="mw-doc-k">${label}</span><div class="mw-doc-v" role="group"${group}>${list.map(([k, text]) => `<button type="button" class="mw-doc-opt" ${attrs(k)} aria-pressed="${on(k)}">${esc(text)}</button>`).join('')}</div></div>`;
const docField = (label, field) => `<label class="mw-doc-row"><span class="mw-doc-k">${label}</span><span class="mw-doc-v">${field}</span></label>`;
const word = (list, id) => list.find(x => x[0] === id)?.[1] ?? '';
// The kinds as picker options, for "then\u2026".
const kindOptions = (skip = []) => CRIME_KINDS.filter(k => !skip.includes(k[0])).map(k => `<option value="${k[0]}">${esc(k[1])}</option>`).join('');

export function crimePage(state, ch) {
    if (settings().crimes === false) return '<p class="mw-fine">Crimes are off in Settings.</p>';
    const cr = crimesNow(ch, effectiveChat(ctx().chat ?? [])); if (!cr) return '<p class="mw-fine">Turn Moodweaver on for this character to track crimes.</p>';
    const you = shortName(playerName()), them = shortName(ch.name);
    if (ui.who === 'user') {
        const mine = cr.crimes.filter(c => c.her !== 'unaware'), ev = cr.evidence.filter(e => ['found', 'taken'].includes(e.state));
        return `<section class="mw-crime-page"><div class="mw-file"><h4 class="mw-file-h">${esc(them)}\u2019s crimes ${esc(you)} is part of <small>set on ${esc(them)}\u2019s Crime page</small></h4>
            ${mine.length ? mine.map(c => `<p class="mw-case-line"><b>${esc(crimeName(c, ' \u2192 '))}</b><span>${esc(c.what)}</span><small>${esc(word(HER, c.her))} \u00b7 ${esc(word(CRIME_STATES, c.state))}</small></p>`).join('') : '<p class="mw-fine">None yet.</p>'}
            ${ev.length ? `<h5 class="mw-file-sub">Evidence ${esc(you)} ${ev.some(e => e.state === 'taken') ? 'found or took' : 'found'}</h5>${ev.map(e => `<p class="mw-case-line"><b>${esc(evidenceLabel(e.type))}</b><span>${esc(e.t)}</span><small>${e.state === 'taken' ? 'taken' : 'found'} \u00b7 ${e.heKnows ? `${esc(them)} knows` : `${esc(them)} doesn\u2019t know`}</small></p>`).join('')}` : ''}</div></section>`;
    }
    const h = cr.heat, lit = Math.round(h.value / 10), stars = Array.from({ length: 10 }, (_, i) => `<i class="${i < lit ? 'is-lit' : ''}${i >= 8 ? ' is-edge' : ''}"></i>`).join('');
    const byKey = Object.fromEntries(cr.crimes.map(c => [c.key, c]));
    const from = (h.parts ?? []).filter(p => p.v > 0 && byKey[p.key]).slice(0, 3).map(p => `${esc(crimeName(byKey[p.key]).toLowerCase())} (${esc(byKey[p.key].what)}) ${p.v}`).join(' \u00b7 ');
    const viewNow = (state.crimeView ?? 'auto') === 'auto' ? ` <small>${esc(VIEWS.find(v => v[0] === crimeView(state))[1].toLowerCase())}</small>` : '';
    const heat = `<div class="mw-file mw-file-heat"><h4 class="mw-file-h">Heat <small>${esc(h.word)} \u00b7 ${h.value} of 100</small></h4>
        <div class="mw-stress-stars" role="img" aria-label="Heat ${h.value} of 100">${stars}</div>
        <p class="mw-fine">${h.level ? `Sent as ${h.level >= 2 ? 'high heat: covering tracks, watching who asks' : 'some heat: keeping the story straight'}.` : 'Quiet: nothing is sent unless the scene comes near a crime.'} No dice: nobody is caught unless the story writes it or you tap Caught.${from ? ` Most of it from: ${from}.` : ''}</p>
        <div class="mw-doc">${docRow('Backing', COVERS, k => (state.crimeCover ?? 'none') === k, k => `data-crime-cover="${k}"`)}
        ${docRow(`Sees crime${viewNow}`, VIEWS.map(([k, l]) => [k, k === 'auto' ? 'By nature' : l]), k => (state.crimeView ?? 'auto') === k, k => `data-crime-view="${k}"`)}</div>
        <details class="mw-crime-help"><summary>How heat works</summary><p class="mw-fine">Backing is who has ${esc(them)}\u2019s back. Each crime adds heat by how serious it is, what followed from it, who would come looking, what was left behind and how many people it was. It cools over time, faster with someone strong behind them. Evidence still out there keeps it warm; evidence with the police presses hard. Accomplices who might talk add risk. Past crimes weigh lightly. Skills (Lying, Stealth, Covering tracks\u2026) and traits (methodical, cunning, charming; or impulsive, reckless) make them better or worse at keeping it quiet.</p></details></div>`;
    const castNames = getCast(ch).map(p => p.name).filter(Boolean);
    const sheet = c => {
        const acc = Object.entries(c.acc ?? {}), names = [...new Set([...castNames, ...acc.map(([nm]) => nm)])];
        const ev = cr.evidence.filter(e => e.crime === c.key), set = (f, k) => `data-crime-set="${c.key}" data-crime-field="${f}" data-crime-value="${k}"`;
        const when = isPast(c, cr.now) ? 'past' : 'now', chain = c.chain ?? [];
        const meta = [(c.count ?? 1) > 1 ? `${c.count} people` : '', when, word(CRIME_STATES, c.state).toLowerCase(), c.her !== 'unaware' ? `${you} ${c.her}` : '', ev.length ? `${ev.length} evidence` : ''].filter(Boolean).join(' \u00b7 ');
        const steps = chain.map((k, i) => `<button type="button" class="mw-doc-step" data-crime-chain-del="${c.key}" data-chain-i="${i}" data-chain="${chain.join(',')}" aria-label="Take ${esc(crimeLabel(k))} off">\u2192 ${esc(crimeLabel(k))} <i aria-hidden="true">\u2715</i></button>`).join('');
        return `<details class="mw-case mw-case-${c.state}" data-case="${c.key}"><summary><span class="mw-case-kind">${esc(crimeName(c, ' \u2192 '))}</span><span class="mw-case-what">${esc(c.what)}</span><small class="mw-case-meta">${esc(meta)}</small></summary>
        <div class="mw-doc">
        <div class="mw-doc-row"><span class="mw-doc-k">Then</span><div class="mw-doc-v">${steps}${chain.length < 5 ? `<label class="mw-doc-then"><span>\uff0b then\u2026</span><select data-crime-chain-add="${c.key}" data-chain="${chain.join(',')}" aria-label="What happened next"><option value="">\uff0b then\u2026</option>${kindOptions([c.kind, ...chain])}</select></label>` : ''}</div></div>
        ${docRow('When', [['auto', 'By itself'], ['now', 'Now'], ['past', 'Past']], k => (c.when ?? 'auto') === k, k => set('when', k))}
        ${docRow('Looking', LOOKS.map(([k, l]) => [k, { nobody: 'Nobody', someone: 'Someone might', many: 'People will' }[k] ?? l]), k => c.look === k, k => set('look', k))}
        ${docRow(`Left${c.ev?.live ? ` <small>${c.ev.live} out there</small>` : ''}`, ENDS.map(([k, l]) => [k, k === 'evidence' ? 'Evidence' : l]), k => c.ends === k, k => set('ends', k))}
        ${docRow(esc(you), HER, k => c.her === k, k => set('her', k))}
        ${docRow('Stands', CRIME_STATES, k => c.state === k, k => set('state', k))}
        ${docRow(`Sees it${c.view === 'auto' ? ` <small>${esc(VIEWS.find(v => v[0] === crimeView(state, c))[1].toLowerCase())}</small>` : ''}`, VIEWS.map(([k, l]) => [k, k === 'auto' ? 'By nature' : l]), k => c.view === k, k => set('view', k))}
        <div class="mw-doc-row"><span class="mw-doc-k">Helped by</span><div class="mw-doc-v">${names.map(nm => `<button type="button" class="mw-doc-opt" data-crime-acc="${c.key}" data-acc-name="${esc(nm)}" aria-pressed="${acc.some(([a]) => a === nm)}">${esc(nm)}</button>`).join('')}<input type="text" class="mw-doc-input" data-crime-acc-new="${c.key}" maxlength="40" enterkeyhint="done" placeholder="\uff0b name" aria-label="Add someone who helped"></div></div>
        ${acc.map(([nm, l]) => docRow(`<small>${esc(nm)}</small>`, LOYALTY, k => l === k, k => `data-crime-loyal="${c.key}" data-acc-name="${esc(nm)}" data-loyal="${k}"`)).join('')}
        </div>
        <p class="mw-case-foot">${c.by === 'story' ? `<span>Logged by the story</span><button type="button" class="mw-doc-drop" ${set('gone', 1)}>Not a crime, drop it</button>` : `<span>Typed by you</span><button type="button" class="mw-doc-drop" data-crime-remove="${c.line}">Remove</button>`}</p></details>`;
    };
    const now = cr.crimes.filter(c => !isPast(c, cr.now)), past = cr.crimes.filter(c => isPast(c, cr.now));
    const kindPick = ui.crimeKind ?? 'murder', pick = (k, d) => `data-crime-pick="${k}"`;
    const sugg = suggestCrimes(state, cr.crimes);
    const add = `<details class="mw-case mw-case-new" data-case="new"${ui.crimeAddOpen ? ' open' : ''}><summary><span class="mw-case-kind">\uff0b New crime</span><small class="mw-case-meta">${sugg.length ? `fits ${esc(them)}: ${esc(sugg.map(k => crimeLabel(k).toLowerCase()).join(', '))}` : 'the story logs new ones by itself'}</small></summary>
        <div class="mw-doc mw-crime-add">
        ${docField('Kind', `<select data-crime-new="kind" aria-label="What kind">${[...CRIME_KINDS.map(k => [k[0], k[1]]), ['other', 'Something else']].map(([k, l]) => `<option value="${k}"${k === kindPick ? ' selected' : ''}>${esc(l)}${sugg.includes(k) ? ' \u2726' : ''}</option>`).join('')}</select>`)}
        <div class="mw-doc-row"><span class="mw-doc-k">Then</span><div class="mw-doc-v" data-crime-new-chain><label class="mw-doc-then"><span>\uff0b then\u2026</span><select data-crime-then aria-label="What happened next"><option value="">\uff0b then\u2026</option>${kindOptions()}</select></label></div></div>
        ${docField('What', '<input type="text" class="mw-doc-input" data-crime-new="what" maxlength="80" placeholder="in a few words">')}
        ${docField('Victims', '<input type="text" class="mw-doc-input" data-crime-new="victim" maxlength="150" placeholder="Kate, Rachel (each counts)">')}
        ${docRow('When', [['now', 'Now'], ['past', 'Past']], k => k === 'now', k => pick(k), ' data-crime-new="when"')}
        ${docRow('Looking', [['nobody', 'Nobody'], ['someone', 'Someone might'], ['many', 'People will']], k => k === 'someone', k => pick(k), ' data-crime-new="look"')}
        ${docRow('Left', [['clean', 'Clean'], ['loose', 'Loose ends'], ['evidence', 'Evidence']], k => k === 'loose', k => pick(k), ' data-crime-new="ends"')}
        ${docRow(esc(you), HER, k => k === 'unaware', k => pick(k), ' data-crime-new="her"')}
        <p class="mw-case-foot"><span>Same victim later? The story adds what followed to it.</span><button type="button" class="mw-doc-save" data-action="crime-add">File it</button></p></div></details>`;
    const crimes = `<div class="mw-file"><h4 class="mw-file-h">Crimes <small>${now.length ? `${now.length} now` : 'none now'}${past.length ? ` \u00b7 ${past.length} past` : ''}</small></h4>
        ${now.map(sheet).join('')}${add}
        ${past.length ? `<details class="mw-crime-past" data-crime-past="1"><summary>Past <small>${past.length} \u00b7 sent only when your words touch one</small></summary>${past.map(sheet).join('')}</details>` : ''}</div>`;
    return `<section class="mw-crime-page">${heat}${crimes}${evidenceBlock(state, cr, them, you)}</section>`;
}

// The evidence locker: one folded sheet per item, typed here or logged by the story, in the same case-file look.
function evidenceBlock(state, cr, them, you) {
    if (settings().evidence === false) return '';
    const crimeOpts = sel => `<option value="">No crime picked</option>${cr.crimes.map(c => `<option value="${c.key}"${sel === c.key ? ' selected' : ''}>${esc(`${crimeName(c, ' \u2192 ')}: ${c.what}`.slice(0, 60))}</option>`).join('')}`;
    // 3.13.9: the same places as Things (on them, car, home, their own places); a new one typed here joins both lists.
    const own = state.places ?? [], spots = [...SHARED_SPOTS, ...own.map(p => [p, p]), ...lorePlaces().map(p => p.name).filter(n => !own.some(o => o.toLowerCase() === n.toLowerCase())).slice(0, 8).map(n => [n, n])];
    const whereRow = e => { const list = e.where && !spots.some(([k]) => k.toLowerCase() === e.where.toLowerCase()) ? [...spots, [e.where, e.where]] : spots;
        return `<div class="mw-doc-row"><span class="mw-doc-k">Where</span><div class="mw-doc-v" role="group">${list.map(([k, l]) => `<button type="button" class="mw-doc-opt" data-ev-where="${e.key}" data-ev-value="${esc(k)}" aria-pressed="${(e.where ?? '').toLowerCase() === k.toLowerCase()}">${esc(l)}</button>`).join('')}
            <input type="text" class="mw-doc-input mw-ev-place" data-ev-place-new="${e.key}" maxlength="40" enterkeyhint="done" placeholder="\uff0b new place" aria-label="Add a place"></div></div>`; };
    const card = e => {
        const typed = e.by === 'you', fade = e.type === 'traces' && e.state === 'hidden' && e.pos >= 0 && !e.faded ? Math.max(1, Math.ceil((FADE_AFTER - (cr.now - e.pos)) / 2)) : 0;
        const meta = [e.where, e.faded ? 'faded' : word(EV_STATES, e.state).toLowerCase(), e.trophy ? 'keepsake' : ''].filter(Boolean).join(' \u00b7 ');
        const opts = (label, list, on, attrs) => docRow(label, list, on, attrs);
        return `<details class="mw-case mw-ev-sheet${e.faded || e.state === 'destroyed' ? ' is-gone' : ''}" data-ev-card="${e.key}"><summary><span class="mw-case-kind">${esc(evidenceLabel(e.type))}</span><span class="mw-case-what">${esc(e.t)}</span><small class="mw-case-meta">${esc(meta)}</small></summary>
            ${e.faded ? '<p class="mw-fine">Faded: there\u2019s nothing left of it to find.</p>' : fade ? `<p class="mw-fine">Traces fade: about ${fade} more repl${fade > 1 ? 'ies' : 'y'} unless found.</p>` : ''}
            ${e.cover ? `<p class="mw-fine">${esc(them)} dealt with it${e.cover === 'clean' ? ', cleanly' : ', in a hurry, and it left traces'}.</p>` : ''}
            <div class="mw-doc">
            ${typed ? docField('Item', `<textarea class="mw-doc-input" data-ev-line="${e.line}" rows="1" maxlength="100" aria-label="What it is">${esc(e.t)}</textarea>`) : ''}
            ${docField('Looks like', `<textarea class="mw-doc-input" data-ev-field="${e.key}:note" rows="2" maxlength="300" placeholder="exactly what it is, sent with it">${esc(e.note ?? '')}</textarea>`)}
            ${docField('Kind', `<select data-ev-field="${e.key}:type">${EVIDENCE_TYPES.map(t => `<option value="${t[0]}"${t[0] === e.type ? ' selected' : ''}>${esc(t[1])}</option>`).join('')}</select>`)}
            ${docField('From', `<select data-ev-field="${e.key}:crime">${crimeOpts(e.crime)}</select>`)}
            ${whereRow(e)}
            ${opts('Hidden', HIDES.map(x => [x[0], x[1]]), k => e.hide === k, k => `data-ev-hide="${e.key}" data-ev-value="${k}"`)}
            ${opts('Stands', EV_STATES, k => e.state === k, k => `data-ev-state="${e.key}" data-ev-value="${k}"`)}
            ${['found', 'taken'].includes(e.state) ? opts(`${esc(them)} knows`, [['no', 'No'], ['yes', 'Yes']], k => (k === 'yes') === Boolean(e.heKnows), k => `data-ev-knows="${e.key}" data-ev-value="${k}"`) : ''}
            ${opts('Keepsake', [['trophy', 'Kept as a keepsake']], () => Boolean(e.trophy), () => `data-ev-trophy="${e.key}"`)}
            </div>
            <p class="mw-case-foot"><span>${typed ? 'Typed by you' : e.by === 'cover' ? 'Left by a rushed clean-up' : 'Logged by the story'}</span><button type="button" class="mw-doc-drop" data-ev-del="${e.key}" data-ev-line-del="${typed ? e.line : ''}">Remove</button></p></details>`;
    };
    const live = cr.evidence.filter(e => !e.faded && e.state !== 'destroyed'), gone = cr.evidence.filter(e => e.faded || e.state === 'destroyed');
    const keeper = keepsTrophies(state, state.trophyPick), pick = state.trophyPick ?? 'auto';
    const draft = `<div class="mw-case mw-case-new mw-ev-draft"><label class="mw-doc-row"><span class="mw-doc-k">New item</span><span class="mw-doc-v"><textarea class="mw-doc-input" data-ev-line="new" rows="1" maxlength="100" placeholder="${cr.evidence.length ? 'Another piece' : 'Polaroids of the girls, in a shoebox'}" aria-label="New evidence"></textarea></span></label></div>`;
    return `<div class="mw-file mw-evidence-locker"><h4 class="mw-file-h">Evidence <small>sent when the scene or your words come near it, or it just moved</small></h4>
        ${live.map(card).join('')}${ui.evDraft || !cr.evidence.length ? draft : cr.evidence.filter(e => e.by === 'you').length < 20 ? '<button type="button" class="mw-case mw-case-add" data-action="ev-add"><span class="mw-case-kind">\uff0b New evidence</span></button>' : ''}
        ${gone.length ? `<details class="mw-crime-past" data-ev-gone="1"><summary>Gone <small>${gone.length} destroyed or faded</small></summary>${gone.map(card).join('')}</details>` : ''}
        <div class="mw-doc">${docRow(`Keepsakes${pick === 'auto' ? ` <small>${keeper ? 'comfort' : 'don\u2019t comfort'}</small>` : ''}`, [['auto', 'By nature'], ['yes', 'Comfort'], ['no', 'Don\u2019t']], k => pick === k, k => `data-trophy-pick="${k}"`)}</div>
        <details class="mw-crime-help"><summary>How evidence works</summary><p class="mw-fine">Kind decides what finding it tells ${esc(you)}: photos and remains mean ${esc(you)} knows; a weapon, keepsake, papers, tools or traces make ${esc(you)} suspect. Nobody finds anything by chance: well hidden means only a deliberate search of that exact place could. Getting rid of something goes clean or leaves traces by ${esc(them)}\u2019s skills, traits, who has ${esc(them)}\u2019s back and how much heat there is. Keepsakes comfort ${esc(them)} when going back to one fits who ${esc(them)} is.</p></details></div>`;
}
