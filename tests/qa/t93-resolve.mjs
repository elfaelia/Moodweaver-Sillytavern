// 5.1.32 (her ask): needs, body facts and need-like feelings resolve in logical ways. Someone eats and isn't hungry,
// a massage eases the ache, a tickle or being entertained ends the boredom, for whoever it was done to, never from
// figures of speech, plans, refusals or speech in quotes. Also: copied boards and lists don't pull a met need back,
// "not wet" doesn't turn wet on, and Where talk starts.
import { C, reset, user, bot, rec, ch, w, CH } from './sim.mjs';
import { worldFor } from '../../app/v5/world.js';
const A = await import('../../engine/resolve.js'), B = await import('../../engine/board.js'), F = await import('../../engine/v5/fold.js');
const R = await import('../../engine/report.js'), RP = await import('../../app/replies.js'), D = await import('../../engine/dials.js'), WV = await import('../../engine/weave.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };

// ---- Who did what ----
const cR = { char: { names: ['Doctor Easterman'], pro: 'he' }, user: { names: ['Lamb'], pro: 'she' }, cast: ['Nurse Mildred'] }, cU = { ...cR, first: true };
const acts = (t, c = cR) => { const a = A.actsIn(t, c); return ['char', 'user'].map(k => a[k].length ? `${k}:${a[k].map(x => x.act.id).sort().join(',')}` : '').filter(Boolean).join(';'); };
const cases = [
    [cR, 'He eats the stew and has seconds.', 'char:meal'], [cR, 'He does not eat a thing.', ''], [cR, 'He is going to eat later.', ''],
    [cR, '"Eat," he says. He pushes the plate away.', ''], [cR, 'He drinks her in, all of her.', ''], [cR, 'He eats her out until she shakes.', ''],
    [cR, 'He dries her tears with his thumb.', ''], [cR, 'He towels off and changes into dry clothes.', 'char:dry'], [cR, 'He refuses to put the gun down.', ''],
    [cR, 'He holsters the revolver.', 'char:disarm'], [cR, 'He unties her wrists slowly.', 'user:untie'], [cR, 'She massages his back until the knots give.', 'char:massage'],
    [cR, 'He tickles her until she shrieks with laughter.', 'char:play;user:play'], [cR, 'He feeds her the soup, spoon by spoon.', 'user:feed'], [cR, 'She is fed up with him.', ''],
    [cR, 'He watches her eat.', 'user:meal'], [cR, 'He laughs bitterly.', ''], [cR, 'He holds her down by the throat.', ''], [cR, 'He holds her close.', 'char:touch;user:touch'],
    [cR, 'Her headache eases at last.', 'user:painkiller'], [cR, 'He gives her two aspirin.', 'user:painkiller'], [cR, 'He wraps her in a blanket.', 'user:warm'],
    [cR, 'He cannot sleep.', ''], [cR, 'He comes hard, groaning into her neck. His cock throbs.', 'char:climax'], [cR, 'He makes her come twice, his fingers inside her.', 'user:make_climax'],
    [cR, 'He comes into the room.', 'char:arrive'], [cR, 'Mildred eats her lunch.', ''], [cR, 'He held her gaze.', ''], [cR, 'He wipes the blood off her face.', 'user:wash_bit'],
    [cR, 'The rest of the evening passes quietly.', ''], [cR, 'He is pissed off.', ''], [cR, 'Did he eat?', ''], [cR, 'He plays her like a fiddle.', ''], [cR, 'He warms to her.', ''],
    [cU, 'I take two aspirin and lie down.', 'user:painkiller,rest'], [cU, 'I eat the sandwich, every crumb.', 'user:meal'], [cU, 'I want to eat but the plate is gone.', ''],
    [cU, 'I feed him the stew and he eats it all.', 'char:feed,meal'], [cU, "I'm famished but I eat the whole plate.", 'user:meal'], [cU, 'Lamb pulls her dress up over her hips.', ''],
    [cU, 'She pulls her dress back on.', 'user:dress'], [cU, 'I tickle him.', 'char:play;user:play'], [cU, 'He bathes me.', 'user:bathe'], [cU, 'I wonder if I should get dressed.', ''],
];
let wrong = 0; for (const [c, t, want] of cases) { const got = acts(t, c); if (got !== want) { wrong++; console.log('   ', JSON.stringify(t), '->', got || '-', '(want', want || '-', ')'); } }
ok(!wrong, `who did what, across ${cases.length} lines (care goes to the one it's done to; plans, refusals, quotes and figures of speech don't count)`, wrong);

// ---- Needs ----
const sim = steps => B.simulateNeeds(steps, { self: true });
const met = (t, c = cR, k = 'char') => A.needsMet(A.actsIn(t, c)[k]);
{ const s = sim([{ board: { physical: 'hungry' } }, { board: { physical: 'hungry' }, met: met('He eats the stew and has seconds.') }, { board: { physical: 'hungry' } }, { board: { physical: 'hungry' } }]);
  ok(s.values.hunger >= 85, 'he eats: hunger fine, and a board copying "hungry" afterwards doesn\'t pull it back', s.values.hunger); }
{ const s = sim([{ board: { physical: 'hungry' } }, { board: { physical: 'hungry' } }, { board: { physical: 'still hungry, stomach growling' } }]);
  ok(s.values.hunger <= 35, 'without eating, hungry stays', s.values.hunger); }
{ const s = sim([{ board: { physical: 'hunger sated' } }]); ok(s.values.hunger >= 90, '"hunger sated" reads as fed', s.values.hunger); }
{ const s = sim([{ board: { physical: 'pain easing' } }]); ok(s.values.comfort >= 70, '"pain easing" is comfort coming back', s.values.comfort); }
{ const s = sim([{ board: { physical: 'no longer hungry' } }]); ok(s.values.hunger >= 80, '"no longer hungry" says it was met', s.values.hunger); }
{ const s = sim([{ board: { physical: 'bored stiff' } }, { board: { physical: 'bored stiff' }, met: met('He tickles her until she shrieks with laughter.', cR, 'user') }]);
  ok(s.values.fun > 30, 'tickling fills fun', s.values.fun); }
{ const s = sim([{ board: { physical: 'back aching' } }, { board: { physical: 'back aching' }, met: met('She massages his back until the knots give.') }]);
  ok(s.values.comfort >= 60, 'a back rub fills comfort', s.values.comfort); }
{ const t = B.needsInText("I'm hungry for him, starving for attention and bursting to tell him."); ok(!t.hunger && !t.bladder, '"hungry for him", "starving for attention", "bursting to tell" aren\'t hunger or bladder', t); }
{ const t = B.needsInText('My cut stings and bleeds.'); ok(t.health <= 38, 'her cut lowers her health', t); }

// ---- Facts and feelings in the fold ----
const ctx = { char: 'Doctor Easterman', player: 'Lamb', members: [], genders: { char: 'he', player: 'she' } };
const step = (W, pos, report, text = '', said = '', hours = 1 / 6) => { const a = A.actsIn(text, cR), b = A.actsIn(said, cU);
    return F.stepWorld(W, { pos, user: false, who: 'Doctor Easterman', hours, report, acts: { char: [...a.char, ...b.char], user: [...a.user, ...b.user] }, ease: { char: A.easesBody([...a.char, ...b.char]), user: A.easesBody([...a.user, ...b.user]) } }, ctx); };
const him = W => Object.values(W.people).find(p => p.role === 'char'), her = W => Object.values(W.people).find(p => p.role === 'user');
const fv = (p, id) => Object.values(p?.feel ?? {}).find(x => x.id === id)?.v ?? 0;
{ const W = F.freshWorld(); step(W, 1, { facts: [{ id: 'hungry' }] }); step(W, 3, { facts: [{ id: 'hungry' }] }, 'He eats the stew and has seconds.'); step(W, 5, { facts: [{ id: 'hungry' }] });
  ok(!him(W).facts.on.hungry, 'he eats: hungry ends, and a report copying it straight after doesn\'t bring it back'); }
{ const W = F.freshWorld(); step(W, 1, { facts: [{ id: 'sore' }] }); step(W, 3, null, 'She massages his back until the knots give.'); step(W, 5, null, 'She rubs his shoulders again.');
  ok(!him(W).facts.on.sore, 'sore ends after two rubs (it needed twenty)'); }
{ const W = F.freshWorld(); step(W, 1, { facts: [{ id: 'aching' }] }); step(W, 3, null, 'He rubs his own neck.'); F.stepWorld(W, { pos: 4, user: false, who: 'Doctor Easterman', hours: 0, report: { youIds: ['headache'] } }, ctx);
  step(W, 5, null, 'He rubs his own neck.'); ok(her(W)?.facts.story.ids.includes('headache'), 'his own rub doesn\'t ease her headache'); }
{ const W = F.freshWorld(); F.stepWorld(W, { pos: 1, user: false, who: 'Doctor Easterman', hours: 0, report: { youIds: ['restrained', 'hungry'] } }, ctx);
  step(W, 3, { youIds: ['restrained', 'hungry'] }, 'He unties her wrists slowly and feeds her the soup.'); step(W, 5, { youIds: ['restrained', 'hungry'] });
  ok(!her(W).facts.story.ids.includes('restrained') && !her(W).facts.story.ids.includes('hungry'), 'untied and fed: her list copying them doesn\'t bring them back', her(W).facts.story.ids); }
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf('Doctor Easterman: bored strongly') }); step(W, 3, { landed: R.landedOf('Doctor Easterman: entertained clearly / her jokes') }); step(W, 5, { landed: R.landedOf('Doctor Easterman: amused clearly / her jokes') });
  ok(fv(him(W), 'bored') === 0, 'entertained and amused end bored', fv(him(W), 'bored')); }
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf('Doctor Easterman: bored clearly') }); step(W, 3, null, 'Lamb tickles him until he laughs.');
  ok(fv(him(W), 'bored') === 0, 'being tickled ends bored', fv(him(W), 'bored')); }
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf('Doctor Easterman: horny strongly at Lamb') }); step(W, 3, null, 'He comes hard inside her, his cock pulsing.');
  ok(fv(him(W), 'horny') === 0, 'his climax ends his arousal', fv(him(W), 'horny')); }
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf('Doctor Easterman: horny strongly at Lamb') }); step(W, 3, null, 'He makes her come twice, his fingers inside her.');
  ok(fv(him(W), 'horny') > 30, 'her climax isn\'t his release', fv(him(W), 'horny')); }
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf('Doctor Easterman: lonely strongly at his wife') }); step(W, 3, null, 'Lamb hugs him.');
  ok(fv(him(W), 'lonely') > 30, 'a hug from Lamb doesn\'t end missing his wife', fv(him(W), 'lonely')); }
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf('Doctor Easterman: angry strongly at Lamb / she lied') }); step(W, 3, { landed: R.landedOf('Doctor Easterman: calm clearly') });
  ok(fv(him(W), 'angry') >= 40, 'ordinary opposites don\'t cancel (angry and calm can both be there)', fv(him(W), 'angry')); }
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf('Doctor Easterman: horny strongly at Lamb') }); step(W, 3, null, '', '', 72);
  ok(fv(him(W), 'horny') < 45, 'arousal at someone fades slowly instead of lasting for days', fv(him(W), 'horny')); }
{ const W = F.freshWorld(); step(W, 1, { landed: R.landedOf('Lamb: missing them strongly at Doctor Easterman') }); step(W, 3, null, 'Easterman comes home late.');
  ok(fv(her(W), 'missing_them') === 0, 'him coming home ends her missing him'); }
ok(R.landedOf('Doctor Easterman: desperate for it strongly at Lamb')[0]?.feeling === 'desperate for it', '"desperate for it" isn\'t cut at "for"');
ok(B.feelingId('wants to be alone') === 'socially_drained', '"wants to be alone" isn\'t lonely');
ok(WV.factStep('no longer wet').off && WV.factStep('wet (off)').off && WV.factStep('off: hungry').off && !WV.factStep('wet').off, '"no longer wet", "wet (off)" and "off: hungry" end the fact');
// ---- Wants ----
{ const p = { wants: [{ text: 'kiss Lamb', stage: 'restraining', at: 1, since: 1 }] }; F.stepWant(p, { want: 'finally kisses Lamb in the hall', stage: 'acted' }, 3);
  ok(p.wants.length === 1 && p.wants[0].stage === 'acted', 'done in other words moves the same want, not a second one', p.wants); }
ok(R.wantStepsOf('Doctor Easterman: kiss Lamb / finally did')[0]?.stage === 'acted', '"finally did" counts as done');
// ---- Where talk starts ----
ok(D.speechStartLine({ enabled: true, dials: { speech: 2 } }, 'Easterman') === '', 'Normal adds nothing');
ok(/opening paragraph/.test(D.speechStartLine({ enabled: true, dials: { speech: 1 } }, 'Easterman')), 'First paragraph');
{ const seen = new Set(); for (let i = 0; i < 60; i++) seen.add(D.speechStartLine({ enabled: true, dials: { speech: 3 } }, 'Easterman', i * 7919));
  ok(seen.size === 3, 'Varies uses all three places', seen.size); }
ok(D.cleanDials({ speech: 3 }).speech === 3, 'the setting is kept');

// ---- In a chat ----
reset({ v5: true }); C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41.', personality: '', scenario: '', first_mes: '', mes_example: '' };
{ const st = CH.getState(ch()); st.enabled = true; st.gender = 'he'; const me = CH.getUserState(); me.enabled = true; me.gender = 'she';
  user("I'm starving. My stomach growls."); rec(); bot('He sets down a plate.' + w('moment: supper')); rec();
  ok(RP.userNeedsFor(ch(), C.chat).find(n => n.id === 'hunger')?.value <= 35, 'her hunger from her words');
  user('I eat every bite of the stew.'); rec(); bot('He watches.' + w('moment: she eats')); rec();
  ok(RP.userNeedsFor(ch(), C.chat).find(n => n.id === 'hunger')?.value >= 85, 'her eating fills it', RP.userNeedsFor(ch(), C.chat).find(n => n.id === 'hunger'));
  user('I sit with him.'); rec(); bot('He is hungry and tired.' + w('moment: late | facts: hungry')); rec();
  ok(Object.values(worldFor(ch()).people).find(p => p.role === 'char')?.facts.on.hungry, 'his hungry from the report');
  user('I feed him the rest of my bread.'); rec(); bot('He eats it.' + w('moment: fed | facts: hungry')); rec();
  ok(!Object.values(worldFor(ch()).people).find(p => p.role === 'char')?.facts.on.hungry, 'her feeding him ends his hungry, even with the report copying it'); }
console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0);
