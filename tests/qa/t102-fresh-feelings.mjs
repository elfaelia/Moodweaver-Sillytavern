// 5.1.50: how he just took something (moved by her gift) reaches the note ahead of strong standing feelings from the card.
import { feelLine, mannerLine } from '../../engine/v5/lines.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const old = id => ({ id, label: id, v: 62, about: '', src: 'old', at: -1, causes: [] });
const p = { feel: { possessive: old('possessive'), obsessed: old('obsessed'), devoted: old('devoted'), manic: old('manic'), controlling: old('controlling'), cold: old('cold'),
    'deeply_moved>lamb': { id: 'deeply_moved', label: 'moved', v: 25, about: 'Lamb', src: 'story', at: 9, causes: [{ text: 'she made it for him', at: 9 }] } } };
const fresh = feelLine(p, 'Easterman', 'measured', { now: 10, skip: ['Lamb', 'Easterman'] });
ok(/moved toward Lamb/.test(fresh.line ?? fresh), 'a reaction from the last reply is sent', fresh.line ?? fresh);
const later = feelLine(p, 'Easterman', 'measured', { now: 30, skip: ['Lamb', 'Easterman'] });
ok(/moved toward Lamb/.test(later.line ?? later) && ((later.line ?? later).match(/strongly/g) ?? []).length <= 2, 'standing card feelings take at most two places while the story has its own', later.line ?? later);
const pr = feelLine({ feel: { 'proud_of_them>lamb': { id: 'proud_of_them', label: 'proud of someone', v: 25, about: 'Lamb', src: 'story', at: 9, causes: [] } } }, 'Easterman', 'measured', { now: 10 });
ok(/proud of Lamb, clearly/.test(pr.line), 'a label with its own object takes the name', pr.line);
// 5.1.51: a manner set only on the card stays out of a warm moment unless the moment touches it; one the story gave goes.
const m = { feel: { controlling: { ...old('controlling'), label: 'Controlling' }, 'affectionate>lamb': { id: 'affectionate', label: 'affectionate', v: 25, about: 'Lamb', src: 'story', at: 9, causes: [] } } };
const said = t => x => String(x).toLowerCase().split(/\s+/).some(w => w.length >= 4 && t.toLowerCase().includes(w));
ok(mannerLine(m, 'Easterman', said('Is it nice enough, Daddy?')) === '', 'a card-only manner stays out of a warm moment', mannerLine(m, 'Easterman', said('Is it nice enough, Daddy?')));
ok(/Controlling/.test(mannerLine(m, 'Easterman', said('You are so controlling about this'))), 'a card-only manner goes when the moment touches it');
ok(/Controlling/.test(mannerLine({ feel: { controlling: { ...old('controlling'), label: 'Controlling', src: 'story', at: 9 } } }, 'Easterman', said('hi there'))), 'a manner the story gave still goes');
ok(/Controlling/.test(mannerLine({ feel: { controlling: { ...old('controlling'), label: 'Controlling' } } }, 'Easterman', said('hi there'))), 'with no story feelings yet, the card manner goes');
if (bad) { console.log(`${bad} failed`); process.exit(1); } else console.log('all ok');
