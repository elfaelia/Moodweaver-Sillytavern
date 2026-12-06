// 4.1 people in depth: unresolved/resolved, faces, motives, self, patterns, offscreen; swipes take them back; the note sends
// unresolved feelings and agreed readings only.
import { C, R, CH, reset, user, bot, swipe, rec, st, meta, w, note } from './sim.mjs';
const M = await import('../../app/model.js');
reset(); st();
const ch = () => CH.target();
user('Where were you Thursday?');
bot('He slams the drawer.' + w('moods angry +25 | unresolved Lily: hurt at Damien / he slammed the drawer; Damien: guilty at Lily | face: Damien to Lily: calm | motive: Damien: keep the marriage +2 (against keeping Lily); keeping Lily +3 | self: Damien: "I always fix it" | pattern: Damien: goes cold when cornered likely | offscreen: his wife is calling the office'));
rec(); let n = await note();
console.log('unresolved char:', JSON.stringify(M.unresolvedOf(ch(), 'char')));
console.log('unresolved user:', JSON.stringify(M.unresolvedOf(ch(), 'user')));
console.log('motives:', JSON.stringify(M.motives(ch(), 'char')));
console.log('self:', JSON.stringify(M.selfImage(ch(), 'char')), '| possible:', JSON.stringify(M.possible(ch())));
console.log('readings:', JSON.stringify(M.readings(ch(), 'char')));
console.log('note has unresolved:', /Unresolved \(stays/.test(n.note), '| guide has it:', /Unresolved \(stays/.test(n.guide), '| note has reading:', /Moodweaver's reading/.test(n.note));
const rd = M.readings(ch(), 'char').find(r => r.id.startsWith('said:'));
await M.answerReading(ch(), rd.id, 'yes'); n = await note();
console.log('after yes, note has reading:', /Moodweaver's reading/.test(n.note), n.note.match(/Moodweaver's reading[^\n]*/)?.[0]);
await M.answerReading(ch(), rd.id, 'no'); n = await note();
console.log('after no, note has reading:', /Moodweaver's reading/.test(n.note));
swipe('He shrugs.' + w('moods calm +10')); rec(); n = await note();
console.log('after swipe: unresolved', JSON.stringify(M.unresolvedOf(ch(), 'user')), '| note has unresolved:', /Unresolved \(stays/.test(n.note));
reset(); st();
user('a'); bot('He hurts her.' + w('unresolved Lily: hurt at Damien / the slap')); rec();
user('b'); bot('He apologises properly.' + w('resolved Lily: hurt at Damien')); rec();
console.log('after resolved:', JSON.stringify(M.unresolvedOf(ch(), 'user')));
console.log('story log events:', JSON.stringify(R && (await import('../../app/storylog.js')).storyLog(ch()).map(r => r.events.map(e => e.k + ':' + e.text))));
