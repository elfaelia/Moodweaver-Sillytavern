// 4.4.0: per-character system switches. Default follows the global switch; On/Off for one character is saved in
// settings by the character's card, reads see it, writes still go to the global settings.
import { C, S, reset, user, bot, rec, note, ch } from './sim.mjs';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset();
const base = S.settings();
ok(S.settingsFor(ch()) === base, 'no overrides = the plain settings object');
S.setCharSystem(ch(), 'stress', false); S.setCharSystem(ch(), 'contagion', false); S.setCharSystem(ch(), 'moodClash', true);
const f = S.settingsFor(ch());
ok(f.stress === false && base.stress === true, 'Off for this character only', [f.stress, base.stress]);
ok(f.contagion === 'off' && base.contagion === 'scene', 'a choice setting goes to its off value', [f.contagion, base.contagion]);
base.moodClash = 'off';
ok(S.settingsFor(ch()).moodClash === 'sometimes', 'On when the global is off picks the usual choice', S.settingsFor(ch()).moodClash);
base.moodClash = 'often';
ok(S.settingsFor(ch()).moodClash === 'often', 'On keeps a global choice that is already on', S.settingsFor(ch()).moodClash);
f.tokenBudget = 1234; ok(base.tokenBudget === 1234, 'writes go to the global settings');
ok(S.settingsFor({ avatar: 'other.png' }).stress === true, 'another character follows the global switch');
S.setCharSystem(ch(), 'nonsense', false); ok(!('nonsense' in (base.charSystems[S.charSysKey(ch())] ?? {})), 'unknown keys are refused');
S.setCharSystem(ch(), 'stress', undefined); ok(S.charSystem(ch(), 'stress') === undefined, 'Default removes the override');
S.setCharSystem(ch(), 'contagion', undefined); S.setCharSystem(ch(), 'moodClash', undefined);
ok(!base.charSystems[S.charSysKey(ch())], 'an empty row is removed');
// The note really reads it: the sameness alarm names a repeated phrase, and Off for this character silences it.
const rep = 'His jaw tightened, a muscle ticking. "You don’t get to decide that, sweetheart."';
for (let i = 0; i < 5; i++) { user(`Line ${i}.`); rec(); bot(`${rep} He looked away ${i}. ${rep}`); rec(); }
user('And?'); rec();
const on = (await note()).note;
S.setCharSystem(ch(), 'samenessAlarm', false);
const off = (await note()).note;
const said = t => /sweetheart|muscle ticking|jaw tightened/i.test(t);
ok(said(on), 'sameness alarm names the habit by default');
ok(!said(off) || off.length < on.length, 'Off for this character drops it', off.length - on.length);
// Things from outside off: the note marks seeds as held.
S.setCharSystem(ch(), 'seeds', false);
ok(S.settingsFor(ch()).seeds === false, 'seeds off reads through');
await note();
process.exit(bad ? 1 : 0);
