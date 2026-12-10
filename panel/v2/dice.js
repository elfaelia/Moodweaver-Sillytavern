// 5.1.7 (sorting pass): Story > Dice. The dice for the next reply and the dice log, which sat in two folds at the end
// of Who > Skills. Both stay behind the same switch as before (Settings > Dice: show the rolls), since they spoil
// some surprises; with it off the page offers the switch instead.
import { run } from '../../app/state.js';
import { settings } from '../../app/settings.js';
import { diceLog } from '../../app/v5/dicelog.js';
import { escapeHtml as esc } from '../../engine/util.js';

const safe = (f, d = []) => { try { return f() ?? d; } catch { return d; } };
const RES = { brilliant: 'brilliant', good: 'good', mixed: 'mixed', poor: 'poor', disaster: 'disaster' };
const sw = (key, label) => `<label class="mw-toggle"><input type="checkbox" data-setting-bool="${key}"><span><b>${label}</b></span></label>`;

export function dicePage(ch) {
    const s = settings();
    const wrap = h => `<div class="v2-story v2-dice">${h}</div>`;
    if (s.diceOn === false) return wrap(`<section class="v2-panel v2-grp"><span class="v2-tab">Dice</span>${sw('diceOn', 'Use dice')}</section>`);
    if (!s.diceShow) return wrap(`<section class="v2-panel v2-grp"><span class="v2-tab">Dice</span>${sw('diceShow', 'Show the rolls')}</section>`);
    const next = run.rolls?.avatar === ch.avatar ? run.rolls.list ?? [] : [];
    const nextBox = `<section class="v2-panel v2-grp"><span class="v2-tab">Next reply</span>${next.length ? next.map(r => `<div class="v2-held-row"><p>${esc(r.text)}</p></div>`).join('') : '<p class="v2-empty">No rolls yet.</p>'}</section>`;
    const one = d => `${esc(d.who || '?')}, ${esc(d.what || 'an attempt')}: ${d.roll ?? '?'} ${d.level < 0 ? '\u2212' : '+'} ${Math.abs(d.level ?? 0)} = ${d.total ?? '?'}, ${esc(RES[d.want ?? d.result] ?? d.result ?? '')}${d.ok === false ? ` <b class="mw-bad">doesn\u2019t add up: ${esc((d.why ?? []).join('; '))}</b>` : ''}`;
    const rows = safe(() => diceLog(ch)).filter(r => r.used.length).slice(0, 12);
    const logBox = rows.length ? `<section class="v2-well v2-came"><span class="v2-tab is-o">Log</span>${rows.map(r => `<div class="v2-came-r"><span>Reply ${r.at + 1}${r.offered.length ? ` \u00b7 spare dice ${esc(r.offered.join(', '))}` : ''}</span><p>${r.used.map(one).join('<br>')}</p></div>`).join('')}</section>` : '';
    return wrap(nextBox + logBox);
}
