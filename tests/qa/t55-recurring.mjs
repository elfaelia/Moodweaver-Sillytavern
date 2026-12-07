// 4.8.0: what keeps happening between them. Patterns are read from the side steps and reasons, fade when they stop,
// go to Claude as history when they first become active, and rest otherwise.
import { C, reset, user, bot, rec, note, ch, w, S } from './sim.mjs';
const M = await import('../../app/model.js'), Rc = await import('../../engine/recurring.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const step = (i, c = {}, u = {}, why = {}, acts) => ({ i, pos: i * 2, c, u, why, acts: acts ?? { c: '', u: '' } });
const RC = { c: 'reach', u: 'retreat' }, RU = { c: 'retreat', u: 'reach' };
// Pursuit and retreat.
let r = Rc.recurring([step(0, { a: 4 }, { a: -4 }, {}, RC), step(3, { d: 3 }, { a: -3 }, {}, RC), step(7, { a: 5 }, { d: -4 }, {}, RC), step(9)], { now: 9 });
ok(r.some(x => x.id === 'pursue:c' && x.state === 'active' && x.count === 3), 'one reaches, the other pulls back, three times', r);
ok(!Rc.recurring([step(0, { a: 4 }, { a: -4 }, {}, RC), step(30)], { now: 30 }).length, 'once is not a pattern');
r = Rc.recurring([step(0, { a: 4 }, { a: -4 }, {}, RC), step(3, { d: 3 }, { a: -3 }, {}, RC), step(7, { a: 5 }, { d: -4 }, {}, RC), step(30)], { now: 30 });
ok(r.find(x => x.id === 'pursue:c')?.state === 'fading', 'stops, and fades');
r = Rc.recurring([...Array(8)].map((_, i) => step(i * 3, {}, {}, {}, i % 2 ? RC : RU)), { now: 21 });
ok(r.some(x => x.id === 'pushpull') && !r.some(x => x.id.startsWith('pursue')), 'both ways about as often: one push-and-pull pattern', r.map(x => x.id));
// 4.9.1: behaviour, not feelings. He pushes her away while his attachment rises; she reaches while disappointed.
r = Rc.recurring([0, 3, 6].map(i => step(i, { a: 4 }, { g: -4, a: -3 }, {}, RU)).concat(step(8)), { now: 8 });
ok(r.some(x => x.id === 'pursue:u') && !r.some(x => x.id === 'pursue:c'), 'she reaches, he pushes away, whatever the feelings say', r.map(x => x.id));
r = Rc.recurring([0, 3, 6].map(i => step(i, { a: 4 }, { a: -4 })).concat(step(8)), { now: 8 });
ok(!r.some(x => x.id.startsWith('pursue') || x.id === 'pushpull'), 'feelings alone (warm one side, cool the other) are not pursuit', r.map(x => x.id));
const kenny = Rc.actsOf({ why: { c: { a: 'he pushed her away with a crude joke, to protect her' }, u: { g: 'disappointed, but she reached for him anyway' } } }, { c: 'Kenny', u: 'Ellie', cp: 'he', up: 'she' });
ok(kenny.c === 'retreat' && kenny.u === 'reach', 'who did what, from the reasons', kenny);
ok(Rc.actsOf({ hd: [{ who: 'Kenny', way: 'pushaway', did: 'crass jokes' }] }, { c: 'Kenny', u: 'Ellie' }).c === 'retreat', 'and from how they handled it');
r = Rc.recurring([step(0, { a: 4 }, { a: -4 }, {}, RC), step(3, { d: 3 }, { a: -3 }, {}, RC), step(7, { a: 5 }, { d: -4 }, {}, RC), step(80)], { now: 80 });
ok(!r.length, 'long gone: dropped entirely', r);
// Hurt then mending.
r = Rc.recurring([step(0, {}, { t: -6 }), step(1, {}, { t: 3, a: 2 }), step(5, {}, { x: 6 }), step(7, {}, { t: 4 })], { now: 7 });
ok(r.find(x => x.id === 'mend:u')?.state === 'active', 'hurt, then mended, twice', r);
// 4.9.1: a storm is not them hurting each other.
r = Rc.recurring([step(0, {}, { x: 6 }, { u: { x: 'the storm terrified her' } }), step(1, {}, { t: 4, x: -2 }, { u: { t: 'he held her through the storm' } }), step(5, {}, { x: 6 }, { u: { x: 'thunder again, she was frightened' } }), step(6, {}, { t: 4 }, { u: { t: 'he held her till it passed' } })], { now: 6 });
ok(!r.some(x => x.id.startsWith('mend')), 'fear of a storm and comfort after it: not hurt-then-mending between them', r.map(x => x.id));
r = Rc.recurring([step(0, {}, { t: -6 }, { u: { t: 'he hit her' } }), step(1, {}, { t: 4 }, { u: { t: 'he said sorry and held her' } }), step(5, {}, { x: 6 }, { u: { x: 'he threatened her' } }), step(6, {}, { t: 4 }, { u: { t: 'he apologised' } })], { now: 6 });
ok(r.some(x => x.id === 'mend:u'), 'his harm, then his apology: it is', r.map(x => x.id));
// Coming back to the same thing, but not an echo in the very next reply.
const lie = t => ({ u: { t } });
r = Rc.recurring([step(0, {}, { t: -4 }, { u: { t: 'he lied about Thursday' } }), step(1, {}, { t: -3 }, { u: { t: 'he lied about Thursday' } }), step(5, {}, { t: -4 }, { u: { t: 'another lie about Thursday' } }), step(10, {}, { t: -2 }, { u: { t: 'the Thursday lie again' } })], { now: 10 });
const same = r.find(x => x.id.startsWith('same:u'));
ok(same && same.count === 3, 'the same grievance three times, the echo next door not counted', r);
// Rituals: the same warm thing, spread out.
let r2;
r = Rc.recurring([step(0, { a: 3 }, {}, { c: { a: 'she let him make her tea at midnight' } }), step(6, { a: 2 }, {}, { c: { a: 'tea at midnight again' } }), step(12, { a: 3 }, {}, { c: { a: 'their midnight tea' } })], { now: 12 });
ok(r.some(x => x.id.startsWith('ritual:c') && x.state === 'active'), 'a ritual of sorts', r);
r2 = Rc.recurring([step(0, { a: 3 }, {}, { c: { a: 'missing her but avoiding her' } }), step(6, { a: 2 }, {}, { c: { a: 'missing her, still avoiding her' } }), step(12, { a: 3 }, {}, { c: { a: 'misses her but avoiding her' } })], { now: 12 });
ok(!r2.some(x => x.id.startsWith('ritual')), 'missing her but avoiding her is not a ritual', r2.map(x => x.id));
ok(/for Damien, something of a ritual: their midnight tea \(3 times lately\)/.test(Rc.patternText(r.find(x => x.id.startsWith('ritual')), 'Damien', 'Lily')), 'ritual in plain words');
// Going further: harm and warmth apart.
const esc = [...Array(18)].map((_, i) => step(i, {}, { x: i < 6 ? 1 : i < 12 ? 2 : 4 }));
ok(Rc.recurring(esc, { now: 17 }).some(x => x.id === 'further:hurt'), 'each round of hurt goes further');
ok(!Rc.recurring(esc, { now: 17 }).some(x => x.id === 'further:warm'), 'not read as warmth going further');
// Thawing.
r = Rc.recurring([...Array(8)].map((_, i) => step(i, { g: 2 })), { now: 7 });
ok(r.some(x => x.id === 'thaw:c'), 'warming, a little at a time');
r = Rc.recurring([...Array(8)].map((_, i) => step(i, { g: 2 })).concat(step(47)), { now: 47 });
ok(!r.some(x => x.id === 'thaw:c' && x.state === 'active'), 'forty quiet replies later it is no longer active', r.map(x => `${x.id}:${x.state}`));
r = Rc.recurring([...Array(8)].map((_, i) => step(i, { g: 2 })).concat(step(107)), { now: 107 });
ok(!r.some(x => x.id === 'thaw:c'), 'a hundred quiet replies later it is gone', r.map(x => x.id));
// In the chat.
reset(); const L = C.name1, D = C.name2;
user('Hi.'); rec(); bot('He nods.' + w('moods calm +1')); rec();
const reach = i => { user(`She leans in ${i}.`); rec(); bot(`He steps back ${i}.` + w(`moods tense +2 | sides: ${L} attach +4 (she reached for him); ${D} attach -4 (he stepped away)`)); rec(); };
const quiet = i => { user(`Dinner ${i}.`); rec(); bot(`They eat ${i}.` + w('moods calm +1')); rec(); };
reach(1); quiet(1); quiet(2); reach(2); quiet(3); quiet(4);
user('She leans in 3.'); rec(); bot('He steps back 3.' + w(`moods tense +2 | sides: ${L} attach +4 (she reached for him again); ${D} attach -4 (he stepped away again)`)); rec();
user('After.'); rec();
let n = await note();
const line = n.note.match(/[^\n]*What has kept happening[^\n]*/)?.[0] ?? '';
ok(/Lily reaches, Damien pulls back \(3 times lately\)/.test(line) && /patterns break, and plenty of scenes are just ordinary/.test(line), 'just became active: goes as history', line);
const sent = []; for (let i = 0; i < 6; i++) { bot(`Quiet ${i}.` + w('moods calm +1')); rec(); user(`Next ${i}.`); rec(); n = await note(); sent.push(/What has kept happening/.test(n.note)); }
ok(sent.filter(Boolean).length <= 1, 'then it rests', sent);
ok(M.recurring(ch()).some(x => x.id === 'pursue:u'), 'model list for the page');
S.setCharSystem(ch(), 'recurring', false);
ok(M.recurringLine(ch()).line === '' || !(await note()).note.includes('What has kept happening'), 'switched off for this character');
S.setCharSystem(ch(), 'recurring', null);
console.log(bad ? `${bad} wrong` : 'recurring ok'); process.exit(bad ? 1 : 0);
