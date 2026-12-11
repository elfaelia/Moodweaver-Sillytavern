// 5.1.33: affairs reach the note in a two-person scene, how he holds it, stakes, traces; secrets the story adds
// and retires (her report: Easterman, married to Margaret far away, acts like it isn't an affair).
import { C, reset, user, bot, rec, w, note } from './sim.mjs';
import { autoStage, spouseOf, isAffair, autoHold, stakesLine, forG, affairLines, watchersOf, underOf, jobOf } from '../../engine/affair.js';
import { secretStep, secretListAll } from '../../engine/secrets.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const card = 'Dr. Easterman is a man in 1962, a psychiatrist at a private clinic. He is married to his wife Margaret, who lives in Boston while he works here; they see each other rarely.';
const sp = spouseOf({ text: card, u: 'Lamb' });
ok(sp?.name === 'Margaret' && sp.role === 'wife' && sp.where === 'Boston' && sp.away, 'spouse from the card: Margaret, wife, Boston');
ok(spouseOf({ text: 'Joe is married to Lamb.', u: 'Lamb' }) === null, 'married to the other main person is not an affair');
ok(spouseOf({ text: 'He lives alone.', family: [{ role: 'Wife', name: 'Ruth', info: 'lives in Ohio' }], u: 'Lamb' })?.where === 'Ohio', 'Family box wife with where');
ok(spouseOf({ text: 'Mark teaches photography.' }) === null, 'no spouse, no affair');
ok(['Joe is a widower; his wife Beth passed away years ago.', 'Rick divorced his wife Diane.', 'His late wife Clara haunts him.', 'He walked away from his wife Ruth years ago.'].every(t => spouseOf({ text: t, u: 'Lamb' }) === null), 'an ended marriage (died, divorced, late, walked out) is no spouse');
{ const a = spouseOf({ text: 'Tom lives with his wife Anna in a small flat.', u: 'Lamb' }); ok(a?.name === 'Anna' && !a.away && !/, who is away|who is in/.test(affairLines({ n: 'Tom', u: 'Lamb', spouse: a, turn: 10 })[0]), 'a spouse at home is not called away: each character gets their own situation'); }
ok(isAffair({ spouse: sp, text: 'Easterman has begun a secret affair with her.' }) && !isAffair({ spouse: sp, text: 'He is kind.' }) && isAffair({ spouse: sp, warm: 50 }), 'affair from words or warmth');
ok(autoHold({ feel: { 'guilty>margaret': { v: 30 } }, spouse: sp }) === 'guilty' && autoHold({ feel: { 'resentful>margaret': { v: 30 } }, spouse: sp }) === 'duty' && autoHold({ feel: {}, spouse: sp, cardText: 'He has no remorse.' }) === 'none', 'Auto reads guilt, resentment, no remorse');
{ const base = { spouse: sp, decade: 1960, job: jobOf(card), under: underOf('Lamb is a patient at the clinic.', 'Lamb') };
  ok(!/career|psychiatrist/.test(forG(stakesLine(base), 'he')) && /divorce on grounds of adultery/.test(forG(stakesLine(base), 'he')), 'stakes default: marriage, name and the era, never his job unless picked');
  ok(/could cost him his career as a psychiatrist/.test(forG(stakesLine({ ...base, level: 'job' }), 'he')), 'His job too: career with his own patient');
  ok(/little else would come of it/.test(forG(stakesLine({ ...base, level: 'little' }), 'he')), 'Not much: judgement and little more'); }
ok(!/divorce/.test(forG(stakesLine({ spouse: sp, decade: 2020 }), 'he')), 'no fault-divorce clause in modern stories');
ok(watchersOf({}).length === 0 && watchersOf({ present: ['Ruth'], knows: ['Ruth'] }).length === 0 && watchersOf({ present: ['Ruth'] })[0] === 'Ruth', 'who could see: only people really there, knowers left out, nobody made up');
const L = affairLines({ n: 'Easterman', u: 'Lamb', spouse: sp, hold: 'none', g: 'she', turn: 10, stage: 'started' });
ok(L.length === 1 && /she has with Lamb/.test(L[0]) && /She feels no guilt/.test(L[0]) && /needn’t come up/.test(L[0]), 'pick and gender fill the line; it never asks to be shown');
{ const E = affairLines({ n: 'Easterman', u: 'Lamb', spouse: sp, hold: 'nothing', turn: 10, stage: 'edge' })[0];
  ok(/would be an affair/.test(E) && /Nothing has really happened/.test(E) && /comes up rarely, and in passing/.test(E) && /tells himself nothing has happened/.test(E), 'on the edge: nothing has happened yet, toeing the line; the wife comes up only in passing');
  const D = affairLines({ n: 'Easterman', u: 'Lamb', spouse: sp, turn: 10, stage: 'long', talk: 'open', size: 'dramatic' })[0];
  ok(/going on a while/.test(D) && /side by side/.test(D) && /break out in big moments/.test(D), 'been going a while, spoken of openly, dramatic');
  const M = [...Array(48).keys()].map(t => affairLines({ n: 'E', u: 'L', spouse: sp, turn: t, stage: 'edge', seed: t }).filter(l => /small thing between/.test(l)).length).reduce((a, b) => a + b, 0);
  ok(M === 4, `small line-crossing moments on the edge: about one reply in twelve (${M} in 48)`);
  ok(autoStage('He kissed her mouth.') === 'started' && autoStage('She rubbed his temples.') === 'edge', 'Auto: kissing or sleeping together means it has started'); }
ok([...Array(30).keys()].filter(t => affairLines({ n: 'E', u: 'L', spouse: sp, turn: t }).some(l => /is married/.test(l))).length === 3 && affairLines({ n: 'E', u: 'L', spouse: sp, turn: 5, newest: 'his wedding ring' }).length === 1, 'one reply in ten, or when the marriage comes up');
ok(affairLines({ n: 'E', u: 'L', spouse: sp, turn: 7 }).some(l => /If it fits the moment, Margaret/.test(l)) && !affairLines({ n: 'E', u: 'L', spouse: sp, turn: 7, traces: 'off' }).length && !affairLines({ n: 'E', u: 'L', spouse: sp, turn: 3 }).length, 'traces one reply in sixteen; Off stops them');
{ const { traceOf } = await import('../../engine/affair.js'); const hid = [...Array(12).keys()].map(seed => traceOf({ spouse: sp, seed, card: 'An underground hidden facility. His wife visits and calls.' }));
  ok(hid.every(t => !/visit|call|letter/.test(t)), 'a hidden underground place: no visits, calls or letters, only ring, photo, home life');
  ok([...Array(12).keys()].map(seed => traceOf({ spouse: sp, seed, card: 'His wife visits monthly.' })).some(t => /visit/.test(t)) && ![...Array(12).keys()].map(seed => traceOf({ spouse: sp, seed, card: card })).some(t => /visit|call/.test(t)), 'visits and calls only when the card has them');
  ok(traceOf({ spouse: sp, seed: 1, recent: 'ring photo home life letter', card }) === '', 'used traces rest'); }
ok(affairLines({ n: 'E', u: 'L', spouse: sp, turn: 4, spouseKnows: true }).every(l => /Margaret knows about it/.test(l)), 'a spouse who knows is not a secret');
// Secrets: new and over.
const s1 = secretStep('new Easterman: sleeping with his patient Lamb');
ok(s1?.state === 'new' && s1.owner === 'Easterman' && /sleeping with his patient/.test(s1.text), 'hidden line can add a secret');
ok(secretStep('affair over')?.state === 'over' && secretStep('affair suspected')?.state === 'suspected', 'over and suspected read');
const all = secretListAll({ secrets: 'Having an affair with Lamb', secretDrop: [] }, [{ text: 'having an affair with Lamb at the clinic', pos: 3 }, { text: 'Killed the orderly', pos: 5 }]);
ok(all.length === 2 && all[1].added && /orderly/.test(all[1].text), 'a story secret that repeats a typed one is not added twice');
// In chat: a two-person scene gets the affair line; the story adds a secret and the page sees it.
reset({ v5: true }); C.name1 = 'Lamb'; C.name2 = 'Easterman';
C.characters = [{ name: 'Easterman', avatar: 'e.png', description: card, personality: '', scenario: 'Lamb is a patient at the clinic. Easterman has begun a secret affair with her.', first_mes: '', mes_example: '' }];
C.powerUserSettings = { persona_description: 'Lamb is a young woman, a patient at the clinic.' };
user('I wait in my room after lights out.');
bot('He slips in after the night nurse passes. "It stays between us," he says. ' + w('secrets: new Easterman: sleeping with his patient Lamb | feelings: Easterman desire +20 at Lamb'));
await rec();
let seen = 0, guideAsk = false;
for (let i = 0; i < 8; i++) { user(i === 5 ? '"Do you think about your wife?"' : 'I lean into him.'); const n = await note(); if (/Easterman is married to Margaret, who is in Boston; (what he has with Lamb is an affair|what is growing between him and Lamb would be an affair)/.test(n.note)) seen++; guideAsk ||= /new \[whose\]/.test(n.guide + n.note); bot('He holds her. ' + w('none')); await rec(); }
ok(seen >= 1 && seen <= 3, `two-person scene: affair line sent rarely, plus when the wife comes up (${seen} of 8)`);
{ const { clocksNow } = await import('../../app/story-threads.js'); const { target } = await import('../../app/chat.js'); const c = clocksNow(target(), C.chat).find(x => /Margaret finds out/.test(x.label)); ok(c && c.size === 8 && c.mode === 'ask', 'the affair gets a slow Ask-me clock: Margaret finds out'); }
ok(guideAsk, 'hidden line is asked for new secrets');
const { secretsNow } = await import('../../app/replies.js'); const { target } = await import('../../app/chat.js');
const sec = secretsNow(target(), C.chat);
ok(sec?.mine.some(x => x.added && /sleeping with his patient/.test(x.text)), 'story-added secret is on the list');
bot('Later. ' + w('secrets: sleeping with his patient over')); await rec();
ok(secretsNow(target(), C.chat).mine.find(x => x.added)?.state === 'over', 'story retires it');
{ const { knowsMarried } = await import('../../engine/affair.js');
  ok(knowsMarried({ claims: [{ claim: 'Easterman is married', stance: 'knows' }] }) === 'knows' && knowsMarried({ claims: [{ claim: 'he has a wife', stance: 'suspects' }] }) === 'suspects', 'Who knows what: knows / suspects he is married');
  ok(knowsMarried({ secretState: 'hidden' }) === 'no' && knowsMarried({ secretState: 'known' }) === 'knows', 'a marriage secret: hidden = she doesn\u2019t know, known = she knows');
  ok(knowsMarried({ text: 'Lamb knows he is married.', u: 'Lamb', n: 'Easterman' }) === 'knows' && knowsMarried({ text: 'Lamb doesn\u2019t know he\u2019s married.', u: 'Lamb', n: 'Easterman' }) === 'no', 'card or persona says whether she knows');
  ok(/Lamb knows he is married/.test(affairLines({ n: 'Easterman', u: 'Lamb', spouse: sp, turn: 10, herKnows: 'knows' })[0]) && /begun to suspect/.test(affairLines({ n: 'E', u: 'L', spouse: sp, turn: 10, secretState: 'suspected' })[0]), 'what she knows and a suspected secret go in the line'); }
{ const { getPair } = await import('../../app/chat.js'); const { affairInfo } = await import('../../app/note.js'); const { target } = await import('../../app/chat.js');
  const pr = getPair(`char:${target().avatar}`, 'user', true); pr.moods.married = 60; ok(affairInfo(target(), C.chat) === null, 'tagged Married to each other: not an affair'); pr.moods.married = 0;
  C.characters[0].scenario = ''; C.characters[0].description = 'Dr. Easterman, 1962 psychiatrist. He is married to his wife Margaret.'; pr.moods.secret_relationship = 60;
  ok(affairInfo(target(), C.chat)?.spouse?.name === 'Margaret', 'a Bonds tag (Secret relationship) makes it an affair'); }
{ const { bondData } = await import('../../app/replies.js'); const { affairInfo } = await import('../../app/note.js'); const { target, getPair } = await import('../../app/chat.js');
  getPair(`char:${target().avatar}`, 'user', true).moods.secret_relationship = 0;
  C.characters[0].description = 'Doctor Easterman runs the ward below ground. His wife Irene lives two thousand miles away.'; C.characters[0].scenario = '';
  const b = bondData(target()); b.roles = [{ id: 'married_away', dir: 'n' }];
  const i = affairInfo(target(), C.chat); ok(i?.spouse?.name === 'Irene' && i.herKnows === 'knows', 'Bonds role "married to someone else, and Lamb knows it": Irene, and she knows'); }
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
