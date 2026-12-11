// 5.1.44: time skips ("Two weeks later.") carry the whole story forward: her message's skip is lived through before
// the reply (needs seen to, passing moods gone, feelings eased by kind, wounds further along), the note tells Claude,
// the reply never counts the same time twice, and a board date that leaps with no word of a skip counts two weeks.
import { C, reset, user, bot, rec, ch, w, note, CH } from './sim.mjs';
import { skipIn } from '../../engine/board.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
for (const [t, h] of [['Two weeks later.', 336], ['(time skip: two weeks)', 336], ['A fortnight later, she wakes.', 336], ['It has been three days.', 72], ['The following week, rain.', 120], ['Skip forward a month.', 720], ['Two weeks on, she reads.', 336],
    ['"Two weeks later," he said, "we will see."', 0], ['He has known her for two weeks.', 0], ['She spent hours on her hair.', 0], ['She had been two weeks in the ward.', 0]])
    ok(skipIn(t) === h, `skipIn "${t}" = ${h}`, skipIn(t));

reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CH.getState(ch()); st.enabled = true; st.gender = 'he'; const me = CH.getUserState(); me.enabled = true; me.gender = 'she';
const board = (date, time) => `\n<div class="ihyll-style"><b>Date:</b> ${date}<br><b>Time:</b> ${time}<br><b>Location:</b> Sleep room<br><b>Present:</b> Doctor Easterman, Lamb</div>`;
const W = await import('../../app/v5/world.js'), V = await import('../../app/v5/view.js'), R = await import('../../app/replies.js');
const him = () => V.person5(W.worldFor(ch()), 'char'), her = () => V.person5(W.worldFor(ch()), 'user');
const feel = (p, id, about = '') => Object.values(p?.feel ?? {}).filter(f => f.id === id && (!about || (f.about ?? '') === about)).reduce((a, f) => Math.max(a, f.v ?? 0), 0);
user('Lamb says something cruel and storms out.'); rec();
bot('He is furious and stung.' + board('March 3', '8:00 AM') + w('moment: she storms out | landed: Doctor Easterman: resentful clearly at Lamb / she mocked him; Doctor Easterman: angry clearly / the scene; Doctor Easterman: possessive clearly at Lamb / she is his | facts: Doctor Easterman: cut hand')); rec();
for (const t of ['11:00 AM', '2:00 PM', '5:00 PM']) { user('Lamb sulks.'); rec(); bot('He works.' + board('March 3', t) + w('moment: he works')); rec(); }
const before = { res: feel(him(), 'resentful', 'Lamb'), pos: feel(him(), 'possessive', 'Lamb'), ang: feel(him(), 'angry'), needs: R.userNeedsFor(ch(), C.chat).map(n => [n.id, n.value]) };
console.log('before', JSON.stringify(before));
const stress0 = R.stressNow(ch(), C.chat)?.value ?? R.stressNow(ch(), C.chat)?.level;
user('Two weeks later. Lamb wakes in the sleep room.'); rec();
const after = { res: feel(him(), 'resentful', 'Lamb'), pos: feel(him(), 'possessive', 'Lamb'), ang: feel(him(), 'angry'), needs: R.userNeedsFor(ch(), C.chat).map(n => [n.id, n.value]) };
console.log('after ', JSON.stringify(after));
ok(after.res > 0 && after.res < before.res, 'a grudge eases over two weeks but stays', [before.res, after.res]);
ok(after.pos > 0 && after.pos >= before.pos * 0.9, 'possessive (a lasting bond feeling) barely moves', [before.pos, after.pos]);
ok(after.ang < before.ang, 'anger cools', [before.ang, after.ang]);
ok(after.needs.filter(([id]) => ['hunger', 'energy', 'hygiene'].includes(id)).every(([, v]) => v >= 66), 'her needs were seen to over the skip', after.needs);
const stress1 = R.stressNow(ch(), C.chat)?.value ?? R.stressNow(ch(), C.chat)?.level;
ok(!(stress1 > stress0), 'his stress does not rise over the skip', [stress0, stress1]);
const nt = (await note()).note;
ok(/Time skip: about 2 weeks passes before this reply/.test(nt), 'the note tells Claude two weeks passed', nt.match(/Time skip[^\n]*/)?.[0]);
ok(/give the info board the new date/.test(nt), 'and to move the board on');
const W1 = W.worldFor(ch()); const hoursAtHer = W1.clock ?? W1.hours ?? null;
// His reply also says it and the board jumps 14 days: the time must not count twice.
bot('Two weeks later, he comes to her.' + board('March 17', '9:00 AM') + w('moment: he visits')); rec();
const res2 = feel(him(), 'resentful', 'Lamb');
ok(res2 >= after.res * 0.95, 'the reply does not live the two weeks again', [after.res, res2]);
const t1 = W.trackFor(ch()); const last = [...t1.values()].at(-1);
ok(last?.h >= 300, 'the reply still records the full time passed (stress clock)', last?.h);
// A board-only leap with no words of a skip counts two weeks at most.
user('Lamb reads.'); rec();
bot('He writes.' + board('June 30', '9:00 AM') + w('moment: he writes')); rec();
const last2 = [...W.trackFor(ch()).values()].at(-1);
ok(last2?.h <= 24 * 14 + 1, 'a date leap with no skip words counts two weeks at most', last2?.h);
// Facts about the body named for Claude on a long skip.
user('A month later.'); rec();
const nt2 = (await note()).note;
ok(/Time skip: about (a|1) month/.test(nt2), 'a month skip is named', nt2.match(/Time skip[^\n]*/)?.[0]);
ok(!/undefined|NaN/.test(nt2.match(/Time skip[^\n]*/)?.[0] ?? ''), 'no broken values in the skip line');
user('Lamb hums.'); rec();
ok(!/Time skip/.test((await note()).note), 'no skip line once her next message has no skip');
// Wounds: still with him after three days (and named for Claude), mended after two more weeks.
bot('He is hurt in the struggle.' + board('July 1', '9:00 AM') + w('moment: struggle | facts: injured')); rec();
const hasInj = () => (V.liveState('char', ch())?.moods?.injured ?? 0) > 0;
ok(hasInj(), 'injured is on');
user('It has been three days.'); rec();
ok(hasInj(), 'three days on, the injury is still there', V.liveState('char', ch())?.moods?.injured);
ok(/still with them: (Doctor )?Easterman: [^;.]*injured/.test((await note()).note), 'the skip line names the injury for Claude', (await note()).note.match(/Time skip[^\n]*/)?.[0]);
bot('He limps in.' + board('July 4', '9:00 AM') + w('moment: he limps in')); rec();
user('Two weeks later.'); rec();
ok(!hasInj(), 'two weeks on, the injury has mended', V.liveState('char', ch())?.moods);
// 5.1.47: what was live going into the next reply closes over a long skip, and an old plan goes quiet until touched.
bot('He thinks.' + board('August 1', '9:00 AM') + w('moment: he thinks | stirred: Doctor Easterman: whether she told anyone | want: Doctor Easterman: move the files tonight / planning')); rec();
user('Lamb waits.'); rec();
let n3 = (await note()).note;
ok(/Still open from the last reply: whether she told anyone/.test(n3) && /means to move the files tonight/.test(n3), 'before a skip: open item and plan are sent');
bot('Quiet.' + board('August 1', '10:00 AM') + w('moment: quiet | stirred: Doctor Easterman: whether she told anyone')); rec();
user('Two weeks later. Lamb sits in a new room.'); rec();
n3 = (await note()).note;
ok(!/whether she told anyone/.test(n3), 'after a long skip, "still open from the last reply" is gone');
ok(!/move the files tonight/.test(n3), 'and the old plan is quiet', n3.match(/means to[^\n]*/)?.[0]);
bot('He visits.' + board('August 15', '9:00 AM') + w('moment: he visits')); rec();
user('Lamb asks what happened to the files.'); rec();
n3 = (await note()).note;
ok(/move the files tonight/.test(n3), 'the plan comes back when her message touches it', n3.match(/means to[^\n]*/)?.[0]);
if (bad) { console.log(`${bad} failed`); process.exit(1); } else console.log('all ok');
