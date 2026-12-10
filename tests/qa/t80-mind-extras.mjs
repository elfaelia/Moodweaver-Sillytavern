// 5.1.9: Mind extras. Coping ways that fit the Mind are starred on the picker (never picked for anyone), and the
// fallback way comes from the Mind when no trait suggests one.
import { reset } from './sim.mjs';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true });
const S = await import('../../engine/stress.js'), NT = await import('../../panel/needs-tab.js');
const st = { moods: { ocd: 70, autistic: 30 } };
const mc = S.mindCopes(st);
ok(mc.cleaning?.includes('ocd') && !Object.values(mc).flat().includes('autistic'), 'only strong Mind rows suggest ways', mc);
ok(S.copesOf({ moods: { schizoid: 70 } }).ids[0] === 'alone', 'no trait match: the fallback way comes from the Mind', S.copesOf({ moods: { schizoid: 70 } }));
ok(S.copesOf({ moods: { ocd: 70 }, copes: ['music'] }).ids.join() === 'music', 'her or his own picks are never changed');
const html = NT.stressCard({ value: 40, level: 'under strain', word: 'strained', copes: S.copesOf(st), mindCopes: mc, trail: [] }, 'Easterman');
ok(/is-fit[^>]*data-cope="cleaning"/.test(html) && /fits their Mind \(OCD/.test(html), 'picker stars fitting ways and names the Mind row', html.match(/fits their Mind[^<]*/)?.[0]);
const P = await import('../../engine/prompt.js');
const ms = { enabled: true, pins: {}, moods: { god_complexed: 80, calm: 50, arrogant: 60, controlling: 60 } };
const line = P.mindLineFor(ms, 'Easterman', true);
ok(/fits together: underneath, Easterman (wants|is after) /.test(line) && !/is after to /.test(line), 'Mind page line matches what Claude gets', line);
ok(P.mindLineFor({ moods: { calm: 50 } }, 'Easterman', true) === '', 'no Mind row: no line');
const SS = await import('../../panel/settings-sheet.js');
const folded = SS.oneLine('<small>Runs this character on the old engine instead of Moodweaver 5. Nothing is lost either way: each engine keeps its own state.</small><small>Short help stays.</small>');
ok(/old engine instead of Moodweaver 5\. <button[^>]*data-more[^>]*>.*<span class="mw-more-text" hidden> Nothing is lost/.test(folded) && /<small>Short help stays\.<\/small>/.test(folded), 'long settings help shows one line, the rest behind (i)', folded);
// 5.1.10: an old plan the story stopped mentioning rests unless the scene touches it.
const L = await import('../../engine/v5/lines.js');
const pw = { wants: [{ text: 'get the key from the cellar', stage: 'planning', at: 10 }] };
ok(/means to get the key/.test(L.wantsLine(pw, 'Easterman', 'measured', () => false, [], 1, 50)), 'a recent plan is sent');
ok(L.wantsLine(pw, 'Easterman', 'measured', () => false, [], 1, 200) === '', 'a plan untouched for 190 messages rests');
ok(/means to get the key/.test(L.wantsLine(pw, 'Easterman', 'measured', t => /cellar/.test(t), [], 1, 200)), 'it comes back when the scene touches it');
// 5.1.10: Bonds on 5 shows no second copy of the dials and no classic dynamic tags; only an old pin stays visible.
{ const BT = await import('../../panel/bonds-tab.js'), B = await import('../../engine/bond.js');
  const base = B.cleanBond({ extra: true });
  const html = BT.bondView({ page: 'us', bond: base, charName: 'Easterman', userName: 'Lamb', chatLength: 0, list: [] });
  ok(!/Two sides/.test(html) && !/mw-side-shape/.test(html) && !/named dynamic/.test(html), 'Bonds on 5: no second copy of the dials, no classic tags');
  const pinned = BT.bondView({ page: 'us', bond: B.cleanBond({ extra: true, sides: { pins: { c: { t: 40 } } } }), charName: 'Easterman', userName: 'Lamb', chatLength: 0, list: [] });
  ok(/Held dials/.test(pinned) && /data-side-pin="c:t"/.test(pinned) && /back to auto/.test(pinned), 'an old pin stays visible and can be let go', pinned.match(/Held dials[\s\S]{0,80}/)?.[0]); }
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
