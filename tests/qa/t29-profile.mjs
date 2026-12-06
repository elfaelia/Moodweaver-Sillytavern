// 4.0.3 relationship profile per side, expectations held and broken, and what the note sends.
import { C, R, CH, reset, user, bot, swipe, rec, st, meta, w, note } from './sim.mjs';
const M = await import('../../app/model.js');
reset(); st();
const ch = () => CH.target();
const lines = ['sides Damien attach +6; Lily fear +4 | remember: he waited for her in the rain', 'sides Lily fear +8 | control Damien +5 | expects Lily: he gets rough when she asks about Thursday', 'sides Damien attach +3 | expects Damien: she always comes back', 'sides Lily attach +5, trust -6', 'moods calm +5'];
for (let i = 0; i < 12; i++) { user('m' + i); bot('Reply ' + i + '.' + w(lines[i % lines.length])); rec(); await note(); }
user('x'); bot('She does not come back.' + w('expects Damien: she always comes back (broken)')); rec(); const n = await note();
const show = (k, v) => console.log(k.padEnd(10), JSON.stringify(v).slice(0, 600));
show('char', M.profile(ch(), 'char')); show('user', M.profile(ch(), 'user')); show('cast', M.profile(ch(), 'mae'));
show('exp char', M.expectations(ch(), 'char')); show('exp user', M.expectations(ch(), 'user'));
console.log('note:', n.note.match(/What they have come to expect[^\n]*/)?.[0]);
swipe('She comes back.' + w('moods calm +5')); rec();
show('after swipe', M.expectations(ch(), 'char'));
