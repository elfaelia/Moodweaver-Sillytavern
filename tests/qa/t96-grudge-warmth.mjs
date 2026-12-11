// 5.1.40: warmth at someone wears down a grudge at them; an echo of the grudge doesn't stop it, a fresh one does.
const F = await import('../../engine/v5/fold.js');
const ctx = { char: 'Doctor Easterman', player: 'Lamb', genders: { char: 'he', player: 'she' } };
let fails = 0; const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) fails++; };
const step = (W, pos, landed) => F.stepWorld(W, { pos, user: false, who: 'Doctor Easterman', hours: 0, report: { landed } }, ctx);
const him = W => Object.values(W.people).find(p => p.role === 'char');
const res = W => Object.values(him(W).feel).find(f => f.id === 'resentful');
const L = (feeling, delta, about, cause) => ({ who: 'Doctor Easterman', feeling, delta, about, cause });
{ const W = F.freshWorld(); step(W, 1, [L('resentful', 15, 'Lamb', 'she asked about Irene')]);
  const a = res(W).v; step(W, 3, [L('happy', 15, 'Lamb', 'her drawing')]);
  ok(res(W).v < a, `warmth at her eases resentment at her (${a} -> ${res(W).v})`);
  const b = res(W).v; step(W, 5, [L('resentful', 15, 'Lamb', 'she asked about Irene'), L('flattered', 8, 'Lamb', 'the present')]);
  ok(res(W).v < b, `the note's grudge said back (an echo) doesn't hold it up (${b} -> ${res(W).v})`);
  const c = res(W).v; step(W, 7, [L('resentful', 15, 'Lamb', 'she lied to him'), L('happy', 8, 'Lamb', 'the present')]);
  ok(res(W).v >= c, `a fresh grudge for a new reason isn't eased the same reply (${c} -> ${res(W).v})`);
  for (let i = 9; i < 40; i += 2) step(W, i, [L('affectionate', 15, 'Lamb', 'she curls up with him')]);
  ok(!res(W), 'enough warmth ends it'); }
{ const W = F.freshWorld(); step(W, 1, [L('hurt', 15, 'Lamb', 'she left'), L('resentful', 15, 'Irene', 'the marriage')]);
  for (let i = 3; i < 20; i += 2) step(W, i, [L('happy', 25, 'Lamb', 'her drawing')]);
  const hurt = Object.values(him(W).feel).find(f => f.id === 'hurt'), ir = res(W);
  ok(hurt && hurt.v >= 40, 'deep hurt stays'); ok(ir && ir.v >= 40, 'warmth at Lamb never eases a grudge at Irene'); }
// The same feeling at the same person under two keys goes out once; manners carry how strongly.
{ const L5 = await import('../../engine/v5/lines.js');
  const p = { feel: { 'possessive>lamb': { id: 'possessive', label: 'possessive', v: 53, about: 'Lamb', causes: [] }, "possessive>work": { id: 'possessive', label: 'possessive', v: 48, about: "Lamb's work", causes: [] } } };
  const l = L5.feelLine(p, 'Easterman', 'measured').line; ok((l.match(/possessive/g) ?? []).length === 1, `possessive once: ${l}`); }
// Period: general world lines rest unless her message brings them in.
{ const P = await import('../../engine/period.js');
  const base = { era: 'era_1960s_america', n: 'Easterman', u: 'Lamb', g: { n: 'he', u: 'she' }, top: 'n', bedTop: '', heat: false, romance: true, wed: false, medicine: true, sub: { n: false, u: false }, dom: { n: false, u: false }, scene: {}, dynGroup: 'captor', moods: { n: {}, u: {} }, prefs: { n: {}, u: {} }, ties: { n: {}, u: {} }, needs: { n: [], u: [] }, ages: { n: 49, u: 22 }, heights: { n: 0, u: 0 }, off: { n: new Set(), u: new Set() }, cap: 3 };
  let man = 0; for (let seed = 1; seed <= 12; seed++) if (P.periodLines({ ...base, seed, said: 'She hands him the drawing.' }).some(x => x.sent && x.id === 'man_decides')) man++;
  ok(man <= 3, `"A man's say" rests on most replies (${man} of 12)`);
  ok(P.periodLines({ ...base, seed: 1, said: 'What if the police or the doctors or the banks or her family found out?' }).some(x => x.sent && x.id === 'man_decides'), 'it goes when her message brings police, doctors, banks in'); }
// A grudge at someone not in the scene isn't sent (or played at whoever is), unless her message brings them up.
{ const L5 = await import('../../engine/v5/lines.js');
  const p = { feel: { 'resentful>alice': { id: 'resentful', label: 'resentful', v: 45, about: 'Alice', aimed: true, causes: [{ text: 'she taught Lamb something she should not know', at: 1 }] }, 'happy>lamb': { id: 'happy', label: 'happy', v: 34, about: 'Lamb', causes: [] } } };
  const said = 'Lamb holds out the drawing to him.', touched = t => String(t).toLowerCase().match(/[a-z']{4,}/g)?.some(w => said.toLowerCase().includes(w)) ?? false;
  const quiet = L5.feelLine(p, 'Easterman', 'measured', { touched, present: ['Lamb'], skip: ['Doctor Easterman', 'Easterman', 'Lamb'] }).line;
  ok(!/resentful/.test(quiet), `grudge at absent Alice stays out: ${quiet}`);
  const said2 = 'Lamb asks whether Alice is in trouble.', t2 = t => (String(t).toLowerCase().match(/[a-z']{4,}/g) ?? []).filter(w => said2.toLowerCase().includes(w)).length >= 1;
  const named = L5.feelLine(p, 'Easterman', 'measured', { touched: t2, present: ['Lamb'], skip: ['Doctor Easterman', 'Easterman', 'Lamb'] }).line;
  ok(/resentful toward Alice \(Alice isn't here\)/.test(named), `named, it says she isn't here: ${named}`); }
// An unaimed grudge whose reason names one side character is at that character, never at Lamb.
{ const W = F.freshWorld(); step(W, 1, [{ who: 'Alice', feeling: 'nervous', delta: 8 }]);
  step(W, 3, [L('resentful', 15, '', 'Alice taught Lamb something she should not have known')]);
  const f = res(W); ok(f && f.about === 'Alice', `aimed at Alice: ${f?.about}`);
  step(W, 5, [L('angry', 15, '', 'Lamb broke the cup')]); const a = Object.values(him(W).feel).find(x => x.id === 'angry'); ok(a && !a.about, 'never guessed onto Lamb'); }
console.log(fails ? `${fails} failed` : 'all ok'); if (fails) process.exit(1);
