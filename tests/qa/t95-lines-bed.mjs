// 5.1.35: toeing the line (lines crossed, paced), kept-secret relationships that aren't affairs, and the Intimacy tab
// filling from the story's bed: reports (one a reply, few in all).
import { LADDER, dimOf, nextLine, hiddenKind, hiddenLines, spouseNameIn } from '../../engine/affair.js';
import { bedId, storyBed, SENSUAL_SCENE } from '../../engine/v5/bed.js';
import { linesOf, bedOf } from '../../engine/report.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
ok(LADDER.length >= 25 && new Set(LADDER.map(x => x[0])).size === 7, 'lines in seven kinds');
ok(dimOf('let her rub his temples') === 'touch' && dimOf('a small lie to cover the time') === 'hidden' && dimOf('a gift for no occasion') === 'gifts', 'a crossed line is read by kind');
const first = [...Array(20).keys()].map(s => nextLine({ crossed: [], seed: s })), w = t => LADDER.find(x => x[2] === t)?.[1] ?? 0;
ok(first.every(t => w(t) <= 1 || /pulling back/.test(t)), 'nothing crossed yet: only the smallest steps are offered');
ok([...Array(12).keys()].map(s => nextLine({ crossed: [], seed: s, desire: 40 })).filter(t => LADDER.find(x => x[2] === t)?.[0] === 'touch').length >= 6, 'desire leans the next step toward touch');
ok(hiddenKind({ roles: ['hidden_from_family'] }) === 'family' && hiddenKind({ roles: ['professor'], romance: true }) === 'work' && hiddenKind({ roles: ['professor'] }) === '' && hiddenKind({ tags: ['situationship'] }) === 'unnamed', 'kinds: family, work only with romance, situationship');
const H = hiddenLines({ n: 'Joe', u: 'Ellie', kind: 'work', turn: 10, stage: 'edge', crossed: ['stayed after the lecture'] })[0];
ok(/kept from the people at work or school/.test(H) && /Nothing has really happened/.test(H) && /stayed after the lecture/.test(H) && !/married|spouse|wife/.test(H), 'a professor kept secret: no marriage words, lines crossed listed');
ok(hiddenLines({ n: 'Joe', u: 'Ellie', kind: 'work', turn: 3 }).length === 0, 'rare: not every reply');
ok(/no name yet/.test(hiddenLines({ n: 'Joe', u: 'Ellie', kind: 'unnamed', turn: 10 })[0]), 'a situationship has no name yet');
ok(linesOf('Easterman: let her rub his temples; Lamb: kept the door shut').length === 2 && bedOf('Easterman: dominant').length === 1, 'line: and bed: fields read');
ok(bedId('dominant, takes charge') === 'dominant' && bedId('wants to give up control') === 'submissive' && bedId('likes the weather') === null, 'bed reports find their Intimacy entry, or none');
const R = [[3, [{ who: 'Easterman', text: 'dominant' }, { who: 'Easterman', text: 'gentle dominant' }]], [5, [{ who: 'Easterman', text: 'gentle dominant' }]], [7, [{ who: 'Lamb', text: 'submissive' }]]];
const got = storyBed(R, x => x === 'Easterman', { drop: new Set() });
ok(got.length === 2 && got[0].id === 'dominant' && got[1].id === 'gentle_dominant', 'one new entry a reply, his only');
ok(storyBed(R, x => x === 'Easterman', { drop: new Set(['dominant']) })[0].id === 'gentle_dominant', 'one she took off stays off');
ok(SENSUAL_SCENE.test('She massages his temples') && !SENSUAL_SCENE.test('She reads the report'), 'a massage is a sensual scene');
ok(spouseNameIn('"Never mind Irene," he said, turning the wedding ring. Irene was two thousand miles away, and the ring weighed nothing.', { role: 'wife', u: 'Lamb', n: 'Easterman' }) === 'Irene', 'the wife’s name is found in the story');
ok(spouseNameIn('Saturday, October 13. He turned his wedding ring. October was cold; the ring was cold.', { role: 'wife', u: 'Lamb', n: 'Easterman' }) === '', 'a month or a tracker date is never the wife');
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
