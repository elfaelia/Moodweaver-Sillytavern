// 2.3.1: deleting messages from the end puts back what they changed; swipes and hand edits are left alone.
import { checkpoint, rewind } from '../engine/rewind.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('✗', m); } };
const meta = { characters: { a: { moods: { calm: 50 } } }, bond: { x: { dyn: 'Strangers' } } }, chat = [];
const say = (mes, user = false) => { chat.push({ mes, is_user: user, name: user ? 'You' : 'Him', send_date: `t${chat.length}`, swipe_id: 0 }); };
say('hi'); checkpoint(meta, chat);
say('hello', true); checkpoint(meta, chat);
say('r1'); meta.characters.a.moods.calm = 30; meta.characters.a.moods.angry = 40; meta.bond.x.dyn = 'Rivals'; checkpoint(meta, chat);
say('m2', true); checkpoint(meta, chat);
say('r2'); meta.characters.a.moods.angry = 70; meta.bond.x.dyn = 'Enemies'; checkpoint(meta, chat);
// Hand edit after r2 to a field r2 didn't touch, and to one it did.
meta.characters.a.moods.calm = 10;
// Delete m2 and r2.
chat.splice(3, 2);
ok(rewind(meta, chat) > 0, 'rewind ran');
ok(meta.characters.a.moods.angry === 40, `angry back to 40 (${meta.characters.a.moods.angry})`);
ok(meta.bond.x.dyn === 'Rivals', 'dynamic back');
ok(meta.characters.a.moods.calm === 10, 'hand edit kept');
// Delete r1 too: angry goes away, calm stays as set by hand.
chat.splice(2, 1); rewind(meta, chat);
ok(!('angry' in meta.characters.a.moods), 'angry removed');
ok(meta.bond.x.dyn === 'Strangers', 'dynamic back to start');
// A swipe (same length) does not rewind.
say('r1b'); meta.characters.a.moods.sad = 20; checkpoint(meta, chat);
chat[chat.length - 1] = { ...chat.at(-1), swipe_id: 1, send_date: 'tx' };
ok(rewind(meta, chat) === 0, 'swipe leaves it to the ledger');
ok(meta.characters.a.moods.sad === 20, 'swipe: values untouched');
// Off switch.
say('r3'); meta.characters.a.moods.sad = 90; checkpoint(meta, chat); chat.pop();
ok(rewind(meta, chat, false) === 0 && meta.characters.a.moods.sad === 90, 'off leaves it');
console.log(fail ? `${fail} failed` : 'rewind: all passed'); process.exit(fail ? 1 : 0);
