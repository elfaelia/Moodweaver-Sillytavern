// 4.0.1 Person \u203a Who (round thirteen). Their self-image in their own words, set inside an oval plate with the words
// round its rim; Moodweaver's reading on a dashed surface (it's a guess, and you can say yes, partly or no); the
// motives that pull on them as overlapping fields of grainy light, a field's size its strength, none winning; and a
// small well of what they want now, fear and value. Anything the story hasn't given yet is simply left out.
import { escapeHtml as esc } from '../../engine/util.js';
import { motives, readings, selfImage, whoRows } from '../../app/model.js';
import { forgetBtn } from './held.js';
import { ui } from '../../app/state.js';
import { art, chev, star4 } from './art.js';
import { whoKey } from './now.js';

const strengthWord = v => v >= 70 ? 'strong' : v >= 40 ? 'steady' : 'quieter';
// Label and source-star places for each field picture, in its own 370-wide frame: [left, top] for the label (its
// centre) and for the star where the pull starts.
const LAYOUT = {
    2: { img: 'mot2', h: 190, lab: [[108, 0], [262, 0]], src: [[130, 98], [240, 98]] },
    '2u': { img: 'mot2u', h: 190, lab: [[122, -2], [262, 30]], src: [[122, 96], [254, 104]] },
    3: { img: 'mot3', h: 230, lab: [[108, -6], [262, -6], [185, 226]], src: [[132, 84], [238, 84], [185, 160]] },
    4: { img: 'mot4', h: 230, lab: [[108, -8], [262, -8], [104, 222], [272, 222]], src: [[116, 82], [254, 82], [146, 166], [226, 168]] },
};

function fields(list) {
    if (list.length < 2) return '';
    const ms = [...list].sort((a, b) => b.strength - a.strength);
    const kind = ms.length === 2 ? (ms[0].strength - ms[1].strength >= 25 ? '2u' : 2) : Math.min(ms.length, 4);
    const L = LAYOUT[kind];
    return `<section class="v2-mots"><span class="v2-eyb is-c">Motives that pull on them</span>
        <div class="v2-motw" style="height:${L.h + 46}px"><img class="v2-motimg" src="${art(L.img)}" alt="" decoding="async">
        ${ms.slice(0, 4).map((m, i) => `<span class="v2-mlb${m.strength < 40 ? ' is-q' : ''}" style="left:${L.lab[i][0]}px;top:${L.lab[i][1]}px">${esc(m.label)}<small>${strengthWord(m.strength)}</small></span>${star4(m.strength >= 40 ? 16 : 12, 'v2-msrc', `left:${L.src[i][0]}px;top:${L.src[i][1]}px`)}`).join('')}</div></section>`;
}

export function whoBlock(ch) {
    const who = whoKey(); if (!ch || !who) return '';
    const self = selfImage(ch, who), reads = readings(ch, who), mots = motives(ch, who), rows = whoRows(ch, who);
    const oval = self.quote ? `<figure class="v2-oval"><img src="${art('oval')}" alt="" decoding="async"><svg class="v2-ovtx" viewBox="0 0 352 202" aria-hidden="true"><path id="mw-v2-ov" d="M14 101A162 87 0 0 1 338 101" fill="none"/><text><textPath href="#mw-v2-ov" startOffset="50%" text-anchor="middle">Self-image \u00b7 in their own words</textPath></text></svg>
        <blockquote class="${self.quote.length > 40 ? 'is-long' : ''}">\u201c${esc(self.quote)}\u201d</blockquote>${forgetBtn(self.forget, self.quote)}</figure>` : '';
    const showAll = ui.v2AllReadings === who, top = reads.filter(r => r.answer !== 'no'), shown = showAll ? reads : top.slice(0, 1);
    const reading = reads.length ? `<section class="v2-dash v2-reading"><span class="v2-tab is-o">Reading \u00b7 ${esc(shown[0]?.confidence ?? 'possible')}</span>
        ${shown.map(r => `<div class="v2-read${r.answer === 'no' ? ' is-no' : ''}"><b>${esc(r.text)}</b><div class="v2-ans" role="group" aria-label="Is this right?">${['yes', 'partly', 'no'].map(a => `<button type="button" data-v2-answer="${a}" data-reading="${esc(r.id)}" aria-pressed="${r.answer === a}">${a === 'yes' ? 'Yes' : a === 'partly' ? 'Partly' : 'No'}</button>`).join('')}</div></div>`).join('')}
        ${reads.length > shown.length ? `<button type="button" class="v2-more" data-v2-readings="${esc(who)}">${reads.length - shown.length} more reading${reads.length - shown.length > 1 ? 's' : ''}${chev}</button>` : showAll && reads.length > 1 ? `<button type="button" class="v2-more" data-v2-readings="">Fewer${chev}</button>` : ''}</section>` : '';
    const well = rows.wantsNow || rows.fears || rows.values ? `<section class="v2-well v2-rows">${[['Wants now', rows.wantsNow], ['Fears', rows.fears], ['Values', rows.values]].filter(([, v]) => v).map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</section>` : '';
    const body = oval + reading + fields(mots) + well;
    return body ? `<div class="v2-who">${body}</div>` : '';
}
