// 5 S5: the dice tray. Spare dice in the note, kept on the reply, the hidden line's use checked against them, her
// switch, social checks on her said as how well the attempt goes, and fallout from a bad result coming due later.
import { C, reset, user, bot, rec, ch, w, note, CH, N, ST, S } from './sim.mjs';
import { checkLines } from '../../engine/checks.js';
import { resultOf, rollFallout, falloutDue, spareDraws } from '../../engine/v5/dice.js';
import { recordTray, diceLog } from '../../app/v5/dicelog.js';
import { worldFor } from '../../app/v5/world.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
// Social contests on her, v5: the attempt, never her reaction.
const him = { name: 'Easterman', all: [{ id: 'lying', prompt: 'lying', level: 6 }], lit: [{ id: 'lying', prompt: 'lying', level: 6 }], moods: { lying: 60 } };
const her = { name: 'Lamb', all: [{ id: 'reading_people', prompt: 'reading people', level: 0 }], lit: [], moods: {} };
let any = '';
for (let seed = 1; seed < 40; seed++) { const r = checkLines([him, her], seed, { player: 'Lamb', char: 'Easterman', v5: true }); any += JSON.stringify(r.by); }
ok(/lies well|gives something away/.test(any) && /the player\\u2019s to write|the player’s to write/.test(any), 'v5: a lie on her says how well it is told', any.slice(0, 200));
ok(!/Lamb believes it|Lamb sees through it|fooled along with/.test(any), 'v5: never what she believes');
const herDo = { ...her, lit: [{ id: 'lying', prompt: 'lying', level: 3 }], all: [{ id: 'lying', prompt: 'lying', level: 3 }], moods: { lying: 60 } };
const himRead = { name: 'Easterman', all: [{ id: 'reading_people', prompt: 'reading people', level: 2 }], lit: [], moods: {} };
ok(Object.keys(checkLines([himRead, herDo], 3, { player: 'Lamb', char: 'Easterman', v5: true, noDo: 'Lamb' }).by).length === 0, 'her switch off: her own attempts are not rolled');
ok(Object.keys(checkLines([himRead, herDo], 3, { player: 'Lamb', char: 'Easterman', v5: true }).by).length > 0, 'her switch on: they are');
ok(resultOf(14, 20) === 'brilliant' && resultOf(10, 12) === 'mixed' && resultOf(1, 0) === 'disaster' && resultOf(1, 9) === 'poor' && resultOf(5, 8) === 'mixed' && resultOf(20, 15) === 'brilliant' && resultOf(4, 4) === 'disaster', 'results table');
// The tray in the note, kept on the reply, checked.
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CH.getState(ch()); st.enabled = true; st.gender = 'he';
user('Hi.'); rec(); bot('Hello.' + w('moment: greeting')); rec();
user('Can you pick this lock?'); rec();
ST.run.diceSalt = 12345; await N.syncPrompt(true);
const n1 = C.prompts['moodweaver-state'] ?? '', g1 = C.prompts['moodweaver-guide'] ?? '';
const tray = n1.match(/Spare dice[^\n]*/)?.[0] ?? '';
ok(/Spare dice, only if someone tries something uncertain/.test(tray), 'tray line in the note', tray);
ok(/For Lamb, a die decides how an attempt the player's message leaves open turns out, and the reply shows that outcome .*what Lamb feels or chooses about it stays the player's/.test(tray), 'her part of the tray (switch on): the reply may show her fumble');
ok(/drew: when a spare die was used/.test(g1 + n1), 'the hidden line asks for drew');
let draws = ST.run.trayGen?.draws ?? [];
{ user('Lovely weather today.'); rec(); bot('It is.' + w('moment: weather')); rec(); user('The sun is out.'); rec(); await N.syncPrompt(true);
  // 5.1.58: the tray goes every reply, so any attempt Claude writes has a die waiting (it was only when attempt words showed).
  ok(/Spare dice/.test(C.prompts['moodweaver-state'] ?? ''), 'a quiet scene gets the tray too'); C.chat.splice(-3); await N.syncPrompt(true); draws = ST.run.trayGen?.draws ?? []; }
ok(draws.length === 3, 'tray kept for this generation', ST.run.trayGen);
const d0 = draws[0], tot = d0 - 1;
bot('He tries the lock with a hairpin and it jams.' + w(`moment: he tries the lock | drew: ${d0} - 1 (Doctor Easterman, picking the lock) = ${tot} ${resultOf(d0, tot)}; 99 + 1 (Doctor Easterman, again) = 7 good`));
ok(recordTray(), 'dice recorded on the reply');
rec();
const log = diceLog(ch());
const used = log[0]?.used ?? [];
ok(used.length === 2 && used[0].ok === true, 'a correct draw adds up', used[0]);
ok(used[1]?.ok === false && /not one of the dice/.test(used[1].why.join(' ')), 'a wrong draw is caught', used[1]);
// Fallout: a disaster rolls its shape now and comes due later.
const f = rollFallout('k1', { result: 'disaster', who: 'Doctor Easterman', what: 'the lock', pos: 10, hours: 0 });
ok(f && ['small', 'real', 'serious'].includes(f.size) && f.dueAt > 10, 'fallout shape rolled at once', f);
ok(!falloutDue([f], 10, 0).length && falloutDue([f], f.dueAt, 0).length === 1, 'due later, not now');
ok(rollFallout('k1', { result: 'mixed' }) === null && rollFallout('k1', { result: 'good' }) === null, 'ordinary results leave no fallout');
// Her switch off: the tray says her attempts are hers.
S.settings().rollHer = false;
user('I try to slip the cuffs.'); rec(); await N.syncPrompt(true);
ok(/Not for Lamb: how Lamb's attempts go is the player's to write/.test(C.prompts['moodweaver-state'] ?? ''), 'switch off: tray leaves her attempts to her');
S.settings().rollHer = true;
// Fallout reaches the note once due (a disaster on a spare die).
reset({ v5: true });
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
CH.getState(ch()).enabled = true;
let seen = false;
for (let k = 0; k < 6 && !seen; k++) {
  user('Try it.'); rec(); ST.run.diceSalt = 777 + k; await N.syncPrompt(true);
  const d = ST.run.trayGen.draws[0];
  bot('He tries.' + w(`moment: he tries | drew: ${d} - 9 (Doctor Easterman, the forged papers) = ${d - 9} ${resultOf(d, d - 9)}`)); recordTray(); rec();
  const W = worldFor(ch()); seen = (W.fallout ?? []).length > 0;
}
ok(seen, 'a disaster on a spare die schedules fallout');
let surfaced = '';
for (let k = 0; k < 20 && !surfaced; k++) { user('Later.'); rec(); bot('Time passes.' + w('moment: time passes')); rec(); const { note: nn } = await note(); surfaced = nn.match(/Fallout due:[^\n]*/)?.[0] ?? ''; }
ok(/Fallout due: a (small|real|serious) consequence from earlier, when Easterman's try at the forged papers went (very )?badly/.test(surfaced), 'fallout surfaces when due', surfaced);
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
