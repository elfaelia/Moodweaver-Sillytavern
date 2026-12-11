// 5.1.30: the wider sweep after her ask for "more checks into niche issues": echoes, stuck state, misread words and
// her character's boundary, each from a found case.
import { C, reset, user, bot, ch, w, CH } from './sim.mjs';
import { forgetWorlds, worldFor } from '../../app/v5/world.js';
const F = await import('../../engine/v5/fold.js'), L = await import('../../engine/v5/lines.js'), R = await import('../../engine/report.js');
const H = await import('../../engine/v5/herfeel.js'), B = await import('../../engine/board.js'), D = await import('../../engine/v5/dice.js');
const S = await import('../../engine/scene-words.js'), P = await import('../../engine/pressure.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const ctx = { char: 'Doctor Easterman', player: 'Lamb', members: [], genders: { char: 'he', player: 'she' } };
const step = (W, pos, report, hours = 1) => F.stepWorld(W, { pos, user: false, who: 'Doctor Easterman', hours, report }, ctx);
const him = W => Object.values(W.people).find(p => p.role === 'char');
// Echoes
{ const W = F.freshWorld(); for (let i = 0; i < 30; i++) step(W, 1 + 2 * i, { landed: R.landedOf('Doctor Easterman: afraid strongly / found out') });
  const f = Object.values(him(W).feel).find(x => x.id === 'afraid'); ok(f && f.v < 20, 'a feeling copied back every reply still fades', f?.v); }
{ const W = F.freshWorld(); for (let i = 0; i < 12; i++) step(W, 1 + 2 * i, { imprints: [{ kind: 'expectation', text: 'Lamb asks questions when he is late', about: 'Lamb' }] });
  ok(him(W).imprints[0].n === 1, 'a learned line said back every reply counts once', him(W).imprints[0].n); }
{ const W = F.freshWorld(); step(W, 1, { stories: [{ who: 'Doctor Easterman', text: 'she is his to keep safe' }] }); step(W, 9, { stories: [{ who: 'Doctor Easterman', text: 'she is his to keep safe' }] });
  ok(W.stories.length === 1 && W.stories[0].at === 1, 'the same story said back is not a new shift'); }
// Stuck
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf('Doctor Easterman: anxious strongly about the exam / tomorrow; Doctor Easterman: shocked clearly at Lamb / dropped a plate; Doctor Easterman: angry strongly at Lamb / she lied') });
  step(W, 3, null, 96); const v = id => Object.values(him(W).feel).find(x => x.id === id)?.v ?? 0;
  ok(v('anxious') < 10 && v('shocked') < 10 && v('angry') >= 40, 'anxious about the exam and shocked at Lamb fade; angry at Lamb over a lie lasts', [v('anxious'), v('shocked'), v('angry')]); }
{ const p = { wants: [{ text: 'get her out of the city before winter', stage: 'planning', at: 0, since: 0 }] };
  for (let i = 0; i < 20; i++) F.stepWant(p, { want: `small thing number ${i} like tea ${i}`, stage: 'desire' }, 2 + i);
  ok(p.wants.some(x => /before winter/.test(x.text)), 'passing desires never push out a live plan'); }
ok(L.faceLine({ faces: [{ to: 'Lamb', shows: 'calm', at: 1 }] }, 'Easterman', ['Lamb'], 200) === '', 'an old face is not sent forever');
ok(!/Lamb/.test(L.liveLine([{ who: 'Lamb', what: 'hurt that he ignored her', since: 9 }, { who: 'Doctor Easterman', what: 'the letter', since: 9 }], [], 'measured', 'Doctor Easterman', [], 'Lamb', 10)), 'what Claude guessed is open for her stays out of the note');
ok(L.liveLine([{ who: 'Doctor Easterman', what: 'what Ruth knows', since: 1 }], [], 'measured', 'Doctor Easterman', [], 'Lamb', 40) === '', 'an open item repeated for a long time is let go');
// Group chats and names
{ const W = F.freshWorld(), c2 = { ...ctx, char: 'Nurse Mildred', members: ['Doctor Easterman', 'Nurse Mildred'] };
  F.stepWorld(W, { pos: 1, user: false, who: 'Nurse Mildred', hours: 0.2, report: { landed: R.landedOf('Doctor Easterman: ashamed strongly / the ward') } }, c2);
  ok(!Object.values(W.people).some(p => /Easterman/.test(p.name)), "one member's report doesn't move another member"); }
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf("Lamb's mother: afraid strongly / the noise; Mrs Easterman: angry strongly at Lamb / the tea") });
  ok(!Object.values(W.people).some(p => p.role === 'user' && Object.keys(p.feel).length) && !Object.keys(him(W)?.feel ?? {}).length, "Lamb's mother and his mother are other people"); }
// Words
const lw = R.landedOf('Easterman: let down strongly at Lamb / she lied; Lamb: at ease clearly; Easterman: fed up');
ok(lw[0].feeling === 'let down' && lw[0].delta > 0 && lw[1].feeling === 'at ease' && lw[2].feeling === 'fed up', 'let down, at ease and fed up are read whole', lw);
ok(B.feelingId('controlled') === 'stoic' && B.feelingId('comfortable') === 'calm', 'controlled is composure, comfortable is at ease');
const hw = { other: 'he', self: 'Lamb', names: ['Doctor Easterman', 'Mrs. Pike'] };
ok(!H.herFeelings('I sit down by the window, still waiting. I cross the room.', hw).length && !H.herFeelings('He looks furious. Mrs. Pike is frantic.', hw).length && !H.herFeelings("I'm afraid I've burned the roast.", hw).length, "sit down, cross the room, his fury, Mrs Pike's panic, I'm afraid I've...: not her feelings");
ok(H.herFeelings("I'm so scared.", hw).length && H.herFeelings('Lamb is terrified.', hw).length, 'her own fear still reads');
ok(!Object.keys(B.needsInText("He's starving, so I make him a sandwich. I wander into the kitchen in my sweater. I'm dying for a cup of tea.", 'he', ['Doctor Easterman'])).length, 'his hunger, kitchen, sweater, dying for tea: not her needs');
ok(B.needsInText("I'm shattered.").energy <= 10 && !B.needsInText("I'm shattered.").health, 'shattered is tired, not dying');
ok(!B.factsIn('not drunk, sick of her excuses, high collar, smells of ether').size, 'not drunk, sick of, high collar, ether: no facts');
ok(!S.beatsIn('The conversation dies. His smile dies on his lips. Her heart stops for a moment.').includes('death') && S.beatsIn('He dies in her arms.').includes('death'), 'figures of speech are no death sting');
ok(P.pressureFrom({ moods: { protective: 60 } }, "I'm not scared of you. You're hurt.", [], 'Lamb').v === 0, "not scared / you're hurt: not her hurting");
// Dice
ok(D.resultOf(1, 11, 12) === 'poor' && D.resultOf(1, 0, 12) === 'disaster', 'a 1 with a plus skill is poor, never a disaster');
{ const W = F.freshWorld(); F.stepWorld(W, { pos: 1, user: false, who: 'Doctor Easterman', hours: 0.2, herRolls: false, report: { draws: [{ who: 'Lamb', what: 'picking the lock', roll: 1 }] } }, ctx);
  ok(!W.dice.length && !(W.fallout ?? []).length, 'with her rolls off, a die for her leaves nothing'); }
// Rewind keeps her v5 edits
{ const RW = await import('../../engine/rewind.js'); const meta = { v5: { edits: [{ at: 1 }] }, x: 1 };
  RW.checkpoint(meta, [{ mes: 'a', send_date: 1, is_user: true }]); meta.v5.edits.push({ at: 2 }); RW.checkpoint(meta, [{ mes: 'a', send_date: 1, is_user: true }, { mes: 'b', send_date: 2, name: 'E' }]);
  RW.rewind(meta, [{ mes: 'a', send_date: 1, is_user: true }]); ok(meta.v5.edits.length === 2, 'deleting a message keeps her own edits'); }
// Fold resumes with her message
{ reset({ v5: true }); C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
  C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
  CH.getState(ch()).enabled = true;
  for (let i = 0; i < 49; i++) { user(`Hm ${i}.`); bot(`He reads ${i}.` + w(`moment: r ${i}`)); }
  user('Hm.'); bot('Ache.' + w('moment: x | facts: aching')); worldFor(ch());
  user('Three days later, I come back.'); worldFor(ch()); bot('He looks up.' + w('moment: back'));
  const warm = JSON.stringify(worldFor(ch()).hours); forgetWorlds(); const cold = JSON.stringify(worldFor(ch()).hours);
  ok(warm === cold && Number(cold) > 70, 'a reply folded after a checkpoint still reads her skip', [warm, cold]); }
// 5.1.31 (her yes): small feelings at a person fade slowly; strong ones, grudges, fear, hurt and love last.
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf('Doctor Easterman: hurt a little at Lamb / she laughed; Doctor Easterman: tender clearly at Lamb / she slept; Doctor Easterman: angry strongly at Lamb / she lied') });
  step(W, 3, null, 96); const v = id => Object.values(him(W).feel).find(x => x.id === id)?.v ?? 0;
  ok(v('angry') >= 40 && v('hurt') > 0 && v('affectionate') > 0 && true, 'hurt, tenderness and strong anger last', Object.values(him(W).feel).map(x => [x.label, x.v])); }
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf('Doctor Easterman: irritated clearly at Lamb / the question') }); step(W, 3, null, 96);
  ok((Object.values(him(W).feel)[0]?.v ?? 0) < 15, 'irritated clearly at Lamb is mostly gone after four story days', Object.values(him(W).feel)[0]?.v); }
forgetWorlds();
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
