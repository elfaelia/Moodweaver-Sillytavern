// 5.1.5: bonds on Moodweaver 5. Report steps (strength words, no lifespan tags) fade unless strong, push less the
// nearer a dial is to its end and fall harder from high; classic steps count as before; missing strength reads as a little.
const S = await import('../../engine/sides.js'), R = await import('../../engine/report.js'), W = await import('../../engine/weave.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const why = ['she smiled at him', 'she stayed late', 'she held his hand', 'she said his name', 'she brought tea', 'she waited up', 'she laughed', 'she leaned in', 'she asked about his day', 'she touched his arm', 'she defended him', 'she cooked'];
const mk = (n, every, k, amt, v5 = true) => Array.from({ length: n }, (_, i) => ({ pos: i * 2, s: { ...(v5 ? { v5: true } : {}), sd: i % every ? { c: {}, r: { c: {} } } : { c: { [k]: amt }, r: { c: { [k]: { why: why[(i / every) % 12], life: '' } } } } } }));
const at = l => S.computeSides({}, l, 10).c;
ok(at(mk(60, 3, 'a', 8)).a < 75, 'steady warmth for 60 replies builds without pinning the dial', at(mk(60, 3, 'a', 8)).a);
ok(at(mk(60, 3, 'a', 8, false)).a >= 100, 'classic replies count as they always did');
ok(at(mk(150, 3, 'a', 8)).a > 70, 'a long warm story still gets high', at(mk(150, 3, 'a', 8)).a);
const l = mk(150, 3, 't', 8), before = at(l).t; l.push({ pos: 400, s: { v5: true, major: true, sd: { c: { t: -15 }, r: { c: { t: { why: 'he found the letters', life: '' } } } } } });
ok(before - at(l).t >= 15, 'a betrayal breaks trust that stood high', [before, at(l).t]);
ok(S.v5Life(15) === 'l' && S.v5Life(8) === 'p' && S.v5Life(4, true) === 'l', 'strongly or a turning point lasts; everyday steps fade');
const rs = t => S.readSides(R.sideWords(t));
ok(rs('Easterman trust slips (she hid the letter)')[0]?.steps.t === -4, 'no strength word reads as a little', rs('Easterman trust slips (she hid the letter)'));
ok(rs('Lamb fear eases a little (he smiled)')[0]?.steps.x === -4, 'eases is down');
ok(rs('Easterman desire up (her nightgown), attach rises strongly (she stayed)')[0]?.steps.a === 15, 'several dials in one entry');
ok(W.parseWeave('x\n\n<!-- weave: moment: he waited | sides: Easterman trust down clearly (she lied) -->').v5 === true && W.parseWeave('x <!-- weave: moods: calm +2 -->').v5 === false, 'a 5 report is marked, a classic line is not');
const U = await import('../../engine/util.js');
ok(U.whichName('Easterman', 'Doctor Easterman', 'Lamb') === 'a' && U.whichName("Easterman's", 'Doctor Easterman', 'Lamb') === 'a' && U.whichName('Ruth', 'Doctor Easterman', 'Lamb') === '', 'a surname finds the titled character (his side moves on 5)');
ok(S.sideStep(S.readSides(R.sideWords('Easterman trust down clearly (she lied)')), 'Doctor Easterman', 'Lamb').c?.t === -8, 'his step lands on his side');
// 5.1.8: Mind shapes how his dials move: anxious attachment swings attach harder, paranoia lets trust grow slowly and fall fast.
const anx = S.mindSideScale({ anxious_attachment: 80 }), par = S.mindSideScale({ paranoid_personality: 90 });
ok(S.scaleStep({ a: 8 }, anx).a > 8 && S.scaleStep({ t: 8 }, par).t < 8 && S.scaleStep({ t: -8 }, par).t < -8, 'Mind rows bend steps the way that mind would', [S.scaleStep({ a: 8 }, anx), S.scaleStep({ t: 8 }, par), S.scaleStep({ t: -8 }, par)]);
ok(!Object.keys(S.mindSideScale({ anxious_attachment: 30 })).length, 'a faint Mind row (under 41) changes nothing');
const sdm = { c: { t: 15 }, r: { c: { t: { why: 'she kept his secret', life: '' } } } }; S.scaleSide(sdm, 'c', par);
ok(sdm.c.t < 15 && sdm.r.c.t.life === 'l', 'a strong step stays lasting even when paranoia shrinks it', sdm);
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
