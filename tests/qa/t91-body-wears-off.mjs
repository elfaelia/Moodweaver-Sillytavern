// 5.1.29 (her report): Easterman kept complaining of his back while lying in her bed under a duvet. On 5, facts the story
// put on (in pain, aching, a headache) never wore off: only a report saying "off" ended them. Now they run their course by
// story hours, faster when the scene rests, warms or rubs them; an echo of a fact that just wore off doesn't renew it.
// Also body words ("warm" from the duvet, "hungry" for supper, "winded" from the stairs) aren't feelings, and a
// closeness feeling at no one fades instead of lasting forever.
import { C, reset, user, bot, ch, w, CH } from './sim.mjs';
import { forgetWorlds, worldFor } from '../../app/v5/world.js';
const F = await import('../../engine/v5/fold.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const setup = () => { reset({ v5: true }); C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
    C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
    CH.getState(ch()).enabled = true; };
const him = () => Object.values(worldFor(ch()).people).find(p => p.role === 'char');
// 1. An ache with no rest in the scene wears off by story time (12 h = 72 replies at 10 minutes).
setup();
user('We walk to the station.'); bot('He walks on, his back aching.' + w('moment: walking | facts: aching'));
ok(him()?.facts.on.aching, 'aching comes on from the report');
for (let i = 0; i < 40; i++) { user(`We keep walking ${i}.`); bot(`He walks ${i}.` + w(`moment: walk ${i}`)); }
ok(him()?.facts.on.aching, 'still aching after 40 replies of walking (under 12 story hours)');
for (let i = 0; i < 40; i++) { user(`On we go ${i}.`); bot(`He walks ${i}.` + w(`moment: walk more ${i}`)); }
ok(!him()?.facts.on.aching, 'gone after 80 replies (past 12 story hours)');
// 2. Resting in bed under a duvet with a rub eases it in a handful of replies.
setup();
user('I sit by him.'); bot('His back aches.' + w('moment: sore back | facts: aching'));
for (let i = 0; i < 5; i++) { user(`I rub his back under the duvet ${i}.`); bot(`He lies in her bed ${i}.` + w(`moment: rest ${i}`)); }
ok(!him()?.facts.on.aching, 'a back rub in bed eases the ache within 5 replies');
// 3. An echo right after it wore off doesn't bring it back; a real one later does.
const pos = C.chat.length;
user('Still in bed.'); bot('He shifts.' + w('moment: shift | facts: aching'));
ok(!him()?.facts.on.aching, 'the next reply repeating "aching" doesn\'t renew it');
for (let i = 0; i < 4; i++) { user(`Later ${i}.`); bot(`Hours on ${i}.` + w(`moment: on ${i}`)); }
user('He lifts the crate.'); bot('Something twinges.' + w('moment: lifting | facts: aching'));
ok(him()?.facts.on.aching, 'a new ache later comes on again');
// 4. Re-reporting an ongoing ache doesn't reset its clock.
setup();
user('Hm.'); bot('Ache.' + w('moment: a | facts: aching'));
for (let i = 0; i < 80; i++) { user(`More ${i}.`); bot(`Still ${i}.` + w(`moment: m ${i} | facts: aching`)); }
ok(!him()?.facts.on.aching || him().facts.on.aching.h < 12, 'an ache repeated every reply still runs its course', him()?.facts.on.aching);
// 5. Injured wears into sore.
{ const W = F.freshWorld(), ctx = { char: 'Doctor Easterman', player: 'Lamb' };
  F.stepWorld(W, { pos: 1, user: false, who: 'Doctor Easterman', hours: 0.1, report: { facts: [{ id: 'injured' }] } }, ctx);
  F.stepWorld(W, { pos: 3, user: false, who: 'Doctor Easterman', hours: 241, report: null }, ctx);
  const p = Object.values(W.people)[0]; ok(!p.facts.on.injured && p.facts.on.sore, 'injured heals into sore', p.facts.on); }
// 6. Body words are not feelings.
const nf = F.bodyNotFeeling;
ok(nf({ feeling: 'warm', cause: 'under the duvet' }) && nf({ feeling: 'hot', cause: 'the room' }) && nf({ feeling: 'hungry', cause: 'missed supper' }) && nf({ feeling: 'winded' }) && nf({ feeling: 'numb', cause: 'cold hands' }), 'warm from the duvet, hot room, hungry for supper, winded, numb hands: body');
ok(!nf({ feeling: 'warm', about: 'Lamb', cause: 'her hands on him' }) && !nf({ feeling: 'hungry', about: 'Lamb', cause: 'her mouth' }) && !nf({ feeling: 'warm', cause: 'she said she missed him' }) && !nf({ feeling: 'hot' }) && !nf({ feeling: 'winded', cause: 'her confession' }), 'warm at Lamb, hungry for her, warm from her words, plain hot, winded by news: feelings');
// 7. A closeness feeling at no one fades (slowly); at someone it lasts; carried-over ones last.
ok(!F.isLasting({ id: 'warm', v: 50 }) && F.isLasting({ id: 'warm', v: 50, about: 'Lamb' }) && F.isLasting({ id: 'warm', v: 50, src: 'old' }), 'warm at no one fades; at Lamb or carried over it lasts');
ok(F.isLasting({ id: 'poker_face', v: 50 }) && !F.isLasting({ id: 'mask_slip', v: 50 }), 'a held poker face lasts; a mask slip is a moment');
{ const W = F.freshWorld(), ctx = { char: 'Doctor Easterman', player: 'Lamb' };
  F.stepWorld(W, { pos: 1, user: false, who: 'Doctor Easterman', hours: 0.1, report: { landed: [{ feeling: 'soft', delta: 15, cause: 'her voice' }, { feeling: 'irritated', delta: 15, cause: 'noise' }] } }, ctx);
  const p = Object.values(W.people)[0], v0 = Object.fromEntries(Object.values(p.feel).map(f => [f.id, f.v]));
  F.stepWorld(W, { pos: 3, user: false, who: 'Doctor Easterman', hours: 8, report: null }, ctx);
  const v1 = Object.fromEntries(Object.values(p.feel).map(f => [f.id, f.v]));
  ok(v1.soft < v0.soft && v1.soft / v0.soft > v1.angry / v0.angry, 'soft at no one fades, slower than irritation', { v0, v1 }); }
// 8. Her story facts (the full list copied forward each reply) wear off too.
{ const W = F.freshWorld(), ctx = { char: 'Doctor Easterman', player: 'Lamb' };
  F.stepWorld(W, { pos: 1, user: false, who: 'Doctor Easterman', hours: 0.1, report: { youIds: ['headache', 'injured'] } }, ctx);
  for (let i = 0; i < 40; i++) F.stepWorld(W, { pos: 3 + 2 * i, user: false, who: 'Doctor Easterman', hours: 1 / 6, report: { youIds: ['headache', 'injured'] } }, ctx);
  const her = Object.values(W.people).find(p => p.role === 'user');
  ok(her.facts.story.ids.includes('injured') && !her.facts.story.ids.includes('headache'), 'her headache wears off after 6 story hours though listed every reply; her injury stays', her.facts.story.ids); }
// 9. The board: an ache being eased reads as easing, not pain; agony or "not easing" still hurts.
{ const B = await import('../../engine/board.js');
  const sim = b => B.simulateNeeds(b.map((physical, i) => ({ index: i, board: { physical, state: '' }, needs: {}, deltas: {} })), { self: true }).values.comfort;
  ok(sim(['back aching']) === 35 && sim(['back aching, easing under her hands']) >= 70 && sim(['back stiff, being massaged']) >= 70, 'an ache being eased or massaged reads as easing');
  ok(sim(['in agony, being massaged']) <= 10 && sim(['sore ribs, not easing']) === 35, 'agony, or an ache not easing, still hurts');
  ok(sim(['bruised ribs', 'fine', 'fine', 'fine', 'fine', 'fine', 'fine']) > 38, 'health mends once the board stops listing the hurt'); }
// 10. "The rest of the night" isn't resting.
ok(!F.EASING.test('He sat up for the rest of the night.') && F.EASING.test('He rests his head.') && F.EASING.test('She rubs his shoulders.'), 'the rest of the night is not resting');
forgetWorlds();
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
