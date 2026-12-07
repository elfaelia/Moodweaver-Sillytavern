// 4.7.0: freedom and power in depth. What keeps each of them, chosen or not, could they leave and do they believe it,
// wanting to stay and go at once; power over circumstances vs emotional sway, which can run opposite ways.
import { C, reset, user, bot, rec, note, ch, st, w, S } from './sim.mjs';
const M = await import('../../app/model.js'), F = await import('../../engine/freedom.js'), W = await import('../../engine/weave.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const p = W.parseWeave('x' + w("moods calm +1 | stays: Lily: the lab job and her need for his approval / chose it / thinks she can't leave; Damien: free"));
ok(p.stays.length === 2 && p.stays[0].choice === 'chose' && p.stays[0].can === '' && p.stays[0].thinks === 'cant' && p.stays[1].free, 'stays reads what, choice, what is so and what is believed, and free', p.stays);
let f = F.freedomOf({ stays: [{ why: 'the lab job and her need for his approval', choice: 'chose', can: '', thinks: 'cant', wants: 'both', pos: 3 }], dials: { a: 60, x: 50 } });
ok(f.ties.map(t => t.kind).join() === 'work,need' && f.can === 'can' && f.thinks === 'cant' && f.wants === 'both', 'two ties; could leave but believes not; wants both (the story said so)', f);
ok(F.freedomOf({ stays: [{ why: 'the lab job', choice: 'chose', can: '', thinks: '', wants: '', pos: 3 }], dials: { a: 90, x: 90 } }).wants === '', 'wanting to stay or go never comes from the dials');
ok(/could leave, but doesn\u2019t believe it/.test(F.freedomPart('Lily', f)) && /wants to stay and to go/.test(F.freedomPart('Lily', f)), 'part reads plainly', F.freedomPart('Lily', f));
f = F.freedomOf({ facts: { captive: 80 }, stays: [{ why: 'she loves him now', choice: '', can: '', thinks: '', wants: '', pos: 2 }] });
ok(f.can === 'cant' && f.choice === 'both' && f.ties.some(t => t.sort === 'held'), 'captive but in love by the story: can\u2019t leave, some of it chosen', f);
f = F.freedomOf({ facts: { captive: 80 } });
ok(f.choice === 'trapped' && f.wants === '', 'captive, nothing else said: trapped; what they want is left to the story', f);
const pp = W.parseWeave('x' + w("moods calm +1 | stays: Lily: the lock / no choice / can't leave, though she thinks she could / wants out"));
ok(pp.stays[0].can === 'cant' && pp.stays[0].thinks === 'can' && pp.stays[0].wants === 'go', 'can and thinks both kept; wants out from the story', pp.stays[0]);
ok(/believes leaving is possible, and it isn\u2019t/.test(F.freedomPart('Lily', F.freedomOf({ stays: pp.stays }))), 'held but believes otherwise reads plainly');
ok(F.freedomOf({ stays: [{ why: 'the job', choice: 'chose', can: '', thinks: '', pos: 1 }] }).choice === 'chose' && F.freedomOf({ stays: [{ why: 'the locked door', choice: 'chose', can: 'cant', thinks: 'cant', pos: 1 }] }).can === 'cant', 'chose it once is not free now');
f = F.freedomOf({ stays: [{ why: 'money', choice: '', can: '', pos: 1 }, { free: true, why: '', pos: 5 }] });
ok(f.free && !f.ties.length, 'free ends what kept them');
ok(F.freedomPart('Lily', F.freedomOf({ dials: { a: 80 } })) === '', 'a plain happy bond with nothing holding: nothing to say');
const k = F.powerKinds({ p: 60, l: -40, needC: 80, needU: 20 });
ok(k.circumstance === 'char' && k.sway === 'user' && k.crossed, 'in charge of everything, yet the one who needs', k);
ok(/Damien holds the circumstances, but Lily has a sway over Damien .* maybe more than Lily knows/.test(F.powerPart('Damien', 'Lily', k)), 'crossed power reads plainly', F.powerPart('Damien', 'Lily', k));
// In the chat.
reset(); const L = C.name1, D = C.name2;
user('Hello.'); rec(); bot('He nods.' + w('moods calm +5')); rec();
let n = await note();
ok(!/What keeps them/.test(n.note), 'nothing known: no line');
user('She stays late at the lab again.'); rec();
bot('He watches her work.' + w(`moods fond +3 | stays: ${L}: the research and his approval / chose it / thinks she can't leave`)); rec();
user('She keeps working.'); rec();
n = await note();
const line = n.note.match(/[^\n]*What keeps them[^\n]*/)?.[0] ?? '';
ok(/Lily: kept by his approval, tied by the research; chose it; could leave, but doesn\u2019t believe it/.test(line), 'a fresh stays: goes in the note', line);
for (let i = 0; i < 8; i++) { user(`Day ${i}.`); rec(); bot(`Work ${i}.` + w('moods calm +1')); rec(); }
const counts = []; for (let i = 0; i < 5; i++) { user(`Evening ${i}.`); rec(); n = await note(); counts.push(/What keeps them/.test(n.note)); bot(`Quiet ${i}.` + w('moods calm +1')); rec(); }
ok(counts.filter(Boolean).length <= 1, 'later it rests: one reply in five at most', counts);
user('She says she is leaving him and going home.'); rec();
n = await note();
ok(/What keeps them/.test(n.note), 'her message about leaving brings it back');
ok(M.freedom(ch(), 'user').thinks === 'cant', 'model freedom for her side');
S.setCharSystem(ch(), 'freedom', false); n = await note();
ok(!/What keeps them/.test(n.note), 'switched off for this character');
S.setCharSystem(ch(), 'freedom', null);
console.log(bad ? `${bad} wrong` : 'freedom ok'); process.exit(bad ? 1 : 0);
