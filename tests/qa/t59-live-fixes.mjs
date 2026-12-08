// 4.10.2: stopgap fixes for a live roleplay. OOC notes and hypotheticals aren't things that happened; timing counts
// replies, not chat messages; a closing that matches no open reason closes nothing; a shape's generic wants go only
// where she wrote that want herself.
import { C, S, reset, user, bot, rec, note, meta, w } from './sim.mjs';
const O = await import('../../engine/ooc.js'), RD = await import('../../engine/readings.js'), U = await import('../../engine/util.js');
const Sd = await import('../../engine/sides.js'), SH = await import('../../data/catalogue/shapes.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };

// (a) OOC and hypotheticals
ok(O.inStory('She kisses him. ((what if she left him tomorrow?))') === 'She kisses him.', '(( )) dropped');
ok(O.inStory('She pulls away. (OOC: can he be meaner?)') === 'She pulls away.', '(OOC: ...) dropped');
ok(O.inStory('He sighs.\nOOC: brb') === 'He sighs.', 'OOC: line dropped');
ok(O.inStory('[OOC: lol] She smiles.') === 'She smiles.', '[OOC: ...] dropped');
ok(O.inStory('(brb, dinner)') === '', 'a whole line in brackets is a note');
ok(O.inStory('She smiles (a small one) at him.') === 'She smiles (a small one) at him.', 'brackets inside prose stay');
ok(O.inStory('What if she left? She stays, kissing him.') === 'She stays, kissing him.', 'a what-if sentence dropped, the rest stays');
ok(O.inStory('Hypothetically, if she ran, would he follow?') === '', 'hypothetically dropped');
ok(/What if they find us/.test(O.inStory('"What if they find us?" she whispers.')), 'a character asking what if, in quotes, is in the story');
ok(O.inStory('She walks out the door without him.') === 'She walks out the door without him.', 'a real leaving stays');
ok(!RD.triggersIn('She sits with him. ((what if she leaves him tomorrow?))').includes('leaving'), 'no leaving trigger from an OOC what-if', RD.triggersIn('She sits with him. ((what if she leaves him tomorrow?))'));
ok(!RD.triggersIn('OOC: would he be jealous if she flirted with someone else?').includes('elsewhere'), 'no jealousy trigger from an OOC question');
ok(RD.triggersIn('She grabs her coat and walks out.').includes('leaving'), 'a real walk-out still triggers');
ok(RD.readingsNow({ possessive: 70 }, '((what if she went home with someone else?))', [], 'Nate', 'Uma').length === 0, 'no reading from OOC');

// (b) timing counts replies
const chat = []; const gens = [];
for (let i = 0; i < 8; i++) { chat.push({ is_user: true, mes: 'u' }); gens.push({ len: chat.length, turn: U.turnOf(chat) }); chat.push({ is_user: false, mes: 'c' }); }
ok(gens.every(g => g.len % 2 === 1), 'chat length at generation is always odd here (why "every other reply" broke)', gens.map(g => g.len));
ok(gens.map(g => g.turn).join(',') === '1,2,3,4,5,6,7,8', 'turn counts one per reply', gens.map(g => g.turn));
ok(U.turnOf(chat.slice(0, -1)) === 8 && U.turnOf(chat) === 9, 'a swipe (reply left out) gets the same number as the reply it replaces');
const B = await import('../../engine/bond.js');
const dark = { dynamic: { key: 'Comfortable silence', group: 'romance' }, under: { key: 'Glass box', group: 'captor' } };
const same = { dynamic: { key: 'Comfortable silence', group: 'romance' }, under: { key: 'Slow Sundays', group: 'romance' } };
const sends = (bd, mode, ats) => ats.map(a => B.underPlan(bd, mode, a)).filter(Boolean);
const replies = [1, 2, 3, 4, 5, 6, 7, 8], oldOdd = gens.map(g => g.len);
ok(sends(dark, 'one', oldOdd).length === 0, 'old timing (chat length) never sent a darker layer underneath', sends(dark, 'one', oldOdd));
ok(sends(dark, 'one', replies).length === 4 && sends(dark, 'one', replies).filter(x => x === 'named').length === 2, 'darker layer underneath: every other reply, named one in four (One)', sends(dark, 'one', replies));
ok(sends(dark, 'none', replies).length === 4 && sends(dark, 'none', replies).every(x => x === 'unnamed'), 'None: every other reply, never named');
ok(sends(same, 'one', replies).length === 2 && sends(same, 'one', replies).every(x => x === 'unnamed'), 'same kind: one reply in four, unnamed');
ok(sends(dark, 'all', replies).length === 8, 'All: every reply');
const cues = replies.map(a => B.cueNow('Nate keeps Uma close and watches every door she passes: a door left unlocked, his footsteps at night', a));
ok(cues.filter(c => /footsteps/.test(c)).length === 2, 'the example list goes one reply in four', cues);
ok(oldOdd.filter(a => /footsteps/.test(B.cueNow('Nate keeps Uma close and watches every door she passes: a door left unlocked, his footsteps at night', a))).length === 4, 'old timing sent the example list every other reply, not one in four');
reset();
const beats = ['He pins her wrist to the desk and kisses her hard.', 'He brings her coffee and says nothing about last night.', 'He locks the door. "You stay until I say."'];
for (let i = 0; i < 6; i++) { user(`She answers ${i}.`); rec(); bot(beats[i % beats.length] + w(`moods fond +4, possessive +6 | sides: ${C.name2} desire +3, fear +1; ${C.name1} attach +3, fear +2`)); rec(); }
user('She looks up.'); rec(); const notes = [(await note()).note];

// (c) closings never guess
const step = (why, life, until) => ({ s: { sd: { c: { t: -5 }, u: {}, r: { c: { t: { why, life, until } } } } } });
const lied = step('he lied about Thursday', 'u', 'he owns it');
ok(Sd.closingsOf([lied, step('she hugged him', 'r')]).size === 0, 'a [resolved] about something else closes nothing');
ok(Sd.closingsOf([lied, step('he admitted the lie', 'r')]).size === 1, 'a [resolved] about the lie closes it');
ok(Sd.closingsOf([lied, step('the ring came back', 'u'), step('he returned the ring', 'fg')]).has('1|c|t'), 'the matching one closes, not the newest');
ok(!Sd.closingsOf([lied, step('the ring came back', 'u'), step('he returned the ring', 'fg')]).has('0|c|t'), 'and the lie stays open');

// (d) shape wants only where she named them
ok(SH.shapeLine('captor', 'Nate', 'Uma', 'n', { label: false, named: [[], []] }) === '', 'no generic wants when she named none');
const named = SH.shapeLine('captor', 'Nate', 'Uma', 'n', { label: false, named: [['Uma to stay with him for good'], []] });
ok(/Nate wants Uma to stop fighting it and want to stay/.test(named) && !/a way out/.test(named), 'only the want she named goes', named);
ok(/Nate wants Uma/.test(SH.shapeLine('captor', 'Nate', 'Uma', 'n')) && /a way out/.test(SH.shapeLine('captor', 'Nate', 'Uma', 'n')), 'panel and old callers still get both');
const n0 = notes.at(-1);
ok(!/stop fighting it|wants a way out/.test(n0), 'the note sends no generic shape want she never wrote');
console.log(bad ? `${bad} wrong` : 'live fixes ok'); process.exit(bad ? 1 : 0);
