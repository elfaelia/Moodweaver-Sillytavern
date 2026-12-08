// 5 (her ask, Dec 7): the harder dial steps change the game for Moodweaver 5 characters, a classic character plays as
// in 4.11, and each step's effect text matches what the code does.
const { dialEffects, dialEffectText } = await import('../../engine/dials.js');
const { checkLines } = await import('../../engine/checks.js');
const { pickCombos } = await import('../../engine/v5/combos.js');
const { reset, ch } = await import('./sim.mjs');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const S = (dials = {}, dial = 1) => ({ enabled: true, dial, dials });
const v5 = { v5: true };
// Classic unchanged.
const c = dialEffects(S({ danger: 4, ending: 4 }, 4));
ok(c.dc === 16 && c.swing === 1 && c.heal === 0.5 && c.worse === 0 && c.cost === false, 'classic keeps 4.11 numbers', c);
const v = dialEffects(S({ danger: 4, ending: 4, drive: 3, rolls: 3, body: 3 }, 4), v5);
ok(v.dc === 16 && v.swing === 2 && Math.abs(v.heal - 0.28) < 0.001 && v.worse === 2 && v.cost === true, 'v5 top steps bite harder (dice bar from the Dice dial only)', v);
ok(dialEffects(S({ danger: 4, ending: 4 }), v5).dc === 12, 'danger and ending no longer move the dice bar in v5');
ok(v.clocks > dialEffects(S({ drive: 1 }, 4), v5).clocks, 'the world leading speeds clocks in v5');
ok(dialEffects(S({}, 0), v5).comboRest === 12 && dialEffects(S({}, 4), v5).comboRest === 4, 'combo rest follows the first dial');
// Worse: the same rolls give more clear failures at Anything goes; cost: passes become paid.
const people = [{ name: 'Easterman', lit: [{ id: 'medicine', prompt: 'medicine', level: 0 }] }];
const tiers = fx => Array.from({ length: 400 }, (_, i) => checkLines(people, i, { ...fx, char: 'Easterman', player: 'Lamb' }).rolls[0]?.tier).filter(Boolean);
const t0 = tiers(dialEffects(S({}), v5)), t4 = tiers(dialEffects(S({ rolls: 3, ending: 3 }), v5));
const count = (l, t) => l.filter(x => x === t).length;
ok(count(t4, 'bad') > count(t0, 'bad') * 1.5, 'Dice Brutal: more misses go clearly wrong', [count(t0, 'bad'), count(t4, 'bad')]);
ok(count(t4, 'paid') > 0 && count(t4, 'pass') === 0, 'Grim: plain passes come at a price', [count(t4, 'paid'), count(t4, 'pass')]);
const paid = checkLines(people, t4.indexOf('paid'), { ...dialEffects(S({ rolls: 3, ending: 3 }), v5), char: 'Easterman', player: 'Lamb' }).by.Easterman?.[0] ?? '';
ok(/cost|price|lost/.test(paid), 'a paid success says so', paid);
// Rest: a combo shown 5 replies ago comes back at Chaos (4) but not at Steady (8).
const cands = [{ key: 'a', kind: 'x', text: 'Something sharp meets something soft.', weight: 1 }];
ok(pickCombos(cands, { turn: 10, shown: { a: 5 }, rest: 4 }).length === 1 && pickCombos(cands, { turn: 10, shown: { a: 5 }, rest: 8 }).length === 0, 'combo rest is honoured');
// Panel text.
ok(dialEffectText('danger', 1) === '' && dialEffectText('talk', 4) === '', 'middle steps and talk show nothing');
ok(/dice bar \+4/.test(dialEffectText('rolls', 3)) && /2\.5× slower/.test(dialEffectText('danger', 4)), 'Dice and Danger list their effects', [dialEffectText('rolls', 3), dialEffectText('danger', 4)]);
ok(/price/.test(dialEffectText('ending', 2)), 'ending steps list their costs', dialEffectText('ending', 2));
ok(/wildcard 50%/.test(dialEffectText('turns', 4)), 'Chaos lists its wildcard chance');
// Difficulty presets and Custom.
const D = await import('../../engine/dials.js');
const hard = { enabled: true, dials: Object.fromEntries(D.DIFF_KEYS.map((k, i) => [k, D.DIFF_PRESETS[2][i]])) };
ok(D.diffNow(hard) === 2 && D.diffNow({ enabled: true, dials: { ...hard.dials, odds: 0 } }) === -1, 'Difficulty reads Hard, and Custom once a dial moves off the preset');
ok(D.diffNow({ enabled: true, dials: {} }) === 1, 'a fresh story is Normal');
ok(dialEffects({ enabled: true, dials: { strain: 3 } }, v5).tipShift < 0 && dialEffects({ enabled: true, dials: { body: 0 } }, v5).needs === 'gentle' && dialEffects({ enabled: true, dials: { world: 0 } }, v5).pressure === 'never', 'Stress, Body and World reach their systems');
// Time, and the Body and World sentences.
ok(/moment by moment/.test(D.timeLine({}, 0)) && /hours or days/.test(D.timeLine({}, 3)) && /own pace/.test(D.timeLine({}, 1)), 'Time steps change the scene line');
ok(!D.stuckAt({ repeat: true, same: true }, 0) && D.stuckAt({ asked: true }, 0) && D.stuckAt({ repeat: true }, 2) && !D.stuckAt({ repeat: true }, 1), 'Slow never calls a scene stuck unless asked; Fast does on one signal');
const para = D.dialParagraph({ enabled: true, dial: 1, dials: { body: 3, world: 3 } }, 'Easterman', 'Lamb', { v5: true });
ok(/Nothing heals by the next scene/.test(para) && /don\u2019t forgive|don't forgive|don’t forgive/.test(para), 'Gruelling and Unforgiving reach the note', para);
ok(!/Nothing heals/.test(D.dialParagraph({ enabled: true, dial: 1, dials: { body: 3 } }, 'E', 'L')), 'classic never sends the Body sentence');
// The Story dials page renders for a v5 character (Custom shows when a dial is off its preset).
reset({ v5: true });
const SEC = await import('../../panel/sections.js');
const html = SEC.dialBlock5({ enabled: true, dial: 1, dials: { ...Object.fromEntries(D.DIFF_KEYS.map(k => [k, 2])), odds: 0 } }, ch());
ok(/Custom/.test(html) && /data-story-difficulty="4"/.test(html) && /data-bond-speed="slow"/.test(html) && /Mood fade/.test(html) && /Fine-tune/.test(html), 'dials page: Difficulty, Custom, Bond speed, Mood fade, Fine-tune');
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
