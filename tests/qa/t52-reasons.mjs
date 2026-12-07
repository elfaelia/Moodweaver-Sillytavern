// 4.5.0: reasons with lifespans on the dials. Passing reasons fade toward what they leave behind, open ones hold
// until resolved, lasting ones hold, repeats count for less, older replies without reasons count as they always did.
import { C, reset, user, bot, rec, note, ch, w } from './sim.mjs';
const M = await import('../../app/model.js'), Sd = await import('../../engine/sides.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const p = Sd.readSides('Lily trust -6 (he lied about Thursday) [until he owns it], fear +4 (meant to calm her, it frightened her); Damien attach +3 (she stayed)');
ok(p[0].why.t === 'he lied about Thursday' && p[0].life.t === 'u' && p[0].until.t === 'he owns it', 'reason, open lifespan and what settles it', p[0]);
ok(p[0].steps.x === 4 && /meant to calm/.test(p[0].why.x), 'meant vs landed kept in the reason');
ok(p[1].steps.a === 3 && p[1].why.a === 'she stayed' && !p[1].life.a, 'second person, passing by default');
ok(Sd.readSides('Doctor Easterman: desire +2, fear -1')[0].who === 'Doctor Easterman', 'old format still reads (titled name, colon)');
ok(Sd.lifeOf('lasting') === 'l' && Sd.lifeOf('formative') === 'f' && Sd.lifeOf('resolved') === 'r' && Sd.lifeOf('until she forgives') === 'u', 'lifespan words');
reset();
const L = C.name1, D = C.name2;
const t = () => M.dials(ch()).find(d => d.key === 't'), a = () => M.dials(ch()).find(d => d.key === 'a');
user('Hi.'); rec(); bot('He smiles.' + w(`moods calm +2 | sides: ${D} trust +5`)); rec();   // legacy step, no reason
const legacyT = t().char.now;
user('She asks.'); rec(); bot('He lies to her face.' + w(`moods tense +3 | sides: ${L} trust -10 (he lied about Thursday) [until he owns it]; ${D} attach +6 (she came back)`)); rec();
const openNow = t().user.now, attachNow = a().char.now;
for (let i = 0; i < 12; i++) { user(`Day ${i}.`); rec(); bot(`They eat dinner ${i}.` + w('moods calm +1')); rec(); }
ok(t().user.now === openNow, 'an open reason holds in full while nothing settles it', [openNow, t().user.now]);
ok(a().char.now < attachNow && a().char.now > attachNow - 6, 'a passing reason fades but leaves something', [attachNow, a().char.now]);
ok(t().char.now === legacyT, 'an older reply without reasons counts as before', [legacyT, t().char.now]);
const rs = M.reasons(ch(), 'u');
ok(rs[0]?.state === 'open' && rs[0].why === 'he lied about Thursday', 'reasons list shows the open reason', rs[0]);
let n = await note();
ok(/Why Lily feels this way toward Damien \(trust down because he lied about Thursday, still open until he owns it/.test(n.note), 'the note sends the open reason', n.note.match(/Why [^\n]*/)?.[0]);
user('He finally admits it.'); rec(); bot('"I lied," he says.' + w(`moods ashamed +4 | sides: ${L} trust +4 (he admitted the lie) [resolved]`)); rec();
ok(M.reasons(ch(), 'u').find(r => r.why === 'he lied about Thursday')?.state === 'settled', 'resolved settles the open reason');
const after = t().user.now;
for (let i = 0; i < 12; i++) { user(`Later ${i}.`); rec(); bot(`Quiet ${i}.` + w('moods calm +1')); rec(); }
ok(t().user.now > after, 'once settled, the old wound fades', [after, t().user.now]);
// repeats count for less
user('Again.'); rec(); bot('He brings soup.' + w(`moods fond +2 | sides: ${D} attach +6 (she let him care for her)`)); rec();
const one = a().char.now;
user('Again.'); rec(); bot('He brings soup again.' + w(`moods fond +2 | sides: ${D} attach +6 (she let him care for her)`)); rec();
ok(a().char.now - one < 3, 'the same reason again counts for less', [one, a().char.now]);
// settled leaves passing ones out mostly, lasting in
user('Kiss.'); rec(); bot('First kiss.' + w(`moods giddy +5 | remember: their first kiss | sides: ${D} desire +6 (she kissed him back)`)); rec();
const d = M.dials(ch()).find(x => x.key === 'd');
ok(d.char.settles === d.char.now, 'a step in a turning-point reply lasts (settled = now)', d.char);
ok(M.origins(ch(), 'c', 'a')[0]?.origin === 'care', 'attachment came from care', M.origins(ch(), 'c', 'a'));
console.log(bad ? `${bad} wrong` : 'reasons ok'); process.exit(bad ? 1 : 0);
