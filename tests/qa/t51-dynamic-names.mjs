// 4.4.0: dynamic names are for the player's page. Default 'one': one named dynamic, no second card, no combos, no
// "caught in" label (what each wants stays), at most one line about something meeting the dynamic, and the hidden line
// doesn't ask Claude to name the dynamic. 'none': no names at all. 'all': the old stack. Per character via Just for.
import { C, S, reset, user, bot, rec, note, ch, meta, w } from './sim.mjs';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset();
const beats = ['He pins her wrist to the desk and kisses her hard.', 'He brings her coffee and says nothing about last night.', 'He locks the door. "You stay until I say."', 'He laughs at her joke despite himself.', 'He grabs her chin. "Look at me."', 'He tucks the blanket around her while she sleeps.'];
for (let i = 0; i < beats.length; i++) { user(`She answers ${i}.`); rec(); bot(beats[i] + w(`moods fond +4, possessive +6 | sides: ${C.name2} desire +3, fear +1; ${C.name1} attach +3, fear +2`)); rec(); }
user('She looks up at him.'); rec();
const b = () => Object.values(meta().bond)[0];
if (b()) b().mode = 'story';
const count = t => (t.match(/right now, |and also right now|underneath, slower|together, |what they're caught in/gi) ?? []).length;
const base = S.settings();
ok(base.dynamicNames === 'one', 'default is one', base.dynamicNames);
const one = await note();
base.dynamicNames = 'all'; const all = await note();
base.dynamicNames = 'none'; const none = await note();
base.dynamicNames = 'one';
console.log('labels  one', count(one.note), ' all', count(all.note), ' none', count(none.note));
ok(!/and also right now|together, |what they're caught in/i.test(one.note), 'one: no second card, combos or caught-in label');
ok((one.note.match(/right now, /gi) ?? []).length <= 1, 'one: at most one named dynamic right now');
ok(count(all.note) >= count(one.note), 'all sends at least as many labels as one', [count(all.note), count(one.note)]);
ok(!/right now, [a-z]/i.test(none.note) && !/underneath, slower to change, |together, |caught in/i.test(none.note), 'none: no dynamic names');
ok(/what they have right now \(/i.test(none.note) || !/right now, /i.test(all.note), 'none: still says what it is like right now');
ok(!/ inside (?!what they have)[a-z' ]+:/.test(none.note), 'none: link lines say what they have, not a name');
const dynAsk = t => /\bdynamic: (only if|what it is)|The dynamic is [^.]*: name a new one|name the one there is/.test(t);
ok(!dynAsk(one.guide + one.note), 'one: the hidden line does not ask Claude to name the dynamic');
ok(dynAsk(all.guide + all.note) || b()?.fixed, 'all: the old ask is still there in story mode');
// per character: Off = none, On = one even when the global is none
S.setCharSystem(ch(), 'dynamicNames', false);
ok(S.settingsFor(ch()).dynamicNames === 'none', 'Off for this character = none');
base.dynamicNames = 'none'; S.setCharSystem(ch(), 'dynamicNames', true);
ok(S.settingsFor(ch()).dynamicNames === 'one', 'On for this character when the global is none = one');
base.dynamicNames = 'all';
ok(S.settingsFor(ch()).dynamicNames === 'all', 'On keeps all when the global is all');
S.setCharSystem(ch(), 'dynamicNames', undefined); base.dynamicNames = 'one';
console.log(bad ? `${bad} wrong` : 'dynamic names ok'); process.exit(bad ? 1 : 0);
