// Longer guide stability run: 30 replies with side characters coming and going, secrets, stress, needs, memories,
// feelings rising and lingering, turn-ons lit, a clock, a crime word, an intimate scene. Counts guide changes.
import { C, R, CH, reset, user, bot, rec, st, meta, w, note } from './sim.mjs';
reset();
const s = st(); s.secrets = 'He is having an affair with his secretary Ruth\nHe owes money to the mob';
const cast = CH.getCast(CH.target()); cast.push({ id: 'mae1', name: 'Mae Jones', inScene: false, state: undefined }); CH.getCast(CH.target());
const board = present => `\n<div class="ihyll-style">\u{1F4C5} <b>Date:</b> Monday <b>Time:</b> 9:00 PM <b>Location:</b> kitchen <b>Present:</b> ${present}</div>`;
const fields = ['moods angry +20', 'moods afraid +15 | needs hunger low', 'moods lustful +20 | sparked: rough hands', 'moods angry +10 | stress +12', 'moods tender +10 | remember: he kissed her in the rain',
  'moods guilty +10 | secrets affair suspected', 'moods angry off | clock: police closing in +1', 'moods jealous +15 | cast: Mae: amused +10', 'moods afraid off | stress -5', 'moods lustful +20 | desire arousal +10'];
const said = ['Hi.', 'Who is Ruth?', 'Mae, come in.', 'I saw the knife.', 'Kiss me.', 'The police called.', 'Are you hungry?', 'Leave, Mae.', 'Tell me the truth.', 'Come to bed.'];
let prev = null, changes = 0;
for (let i = 0; i < 30; i++) {
  user(said[i % said.length]); rec(); const g = (await note()).guide;
  if (prev !== null && g !== prev) { changes++; const a = prev.split('\n'), b = g.split('\n');
    console.log(`reply ${i}: CHANGED`); for (const x of a.filter(x => !b.includes(x))) console.log('   - ' + x.slice(0, 200)); for (const x of b.filter(x => !a.includes(x))) console.log('   + ' + x.slice(0, 200)); }
  prev = g;
  const present = i % 7 > 2 && i % 7 < 6 ? 'Damien, Lily, Mae Jones' : 'Damien, Lily';
  bot(`He answers. Reply ${i}.` + board(present) + w(fields[i % fields.length])); rec();
}
console.log(`guide changes over 30 replies: ${changes} (${prev.length} chars)`);
