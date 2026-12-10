// 5.1.13: replies that open on paragraphs of narration before anyone speaks are caught as a habit.
const P = await import('../../engine/patterns.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const nar = i => `He takes her wrist under the duvet and holds it there for a while, number ${i}, counting her breathing against the clock on the wall.`;
const long = i => `${nar(i)}\n\nThe file in his office has the name of a chapel in it, gray stone, and a girl who knelt there every Sunday, version ${i}.\n\n"You needn't hunt for a word, doll," he says, number ${i}.`;
const early = i => `"Come here," he says, reply ${i}, and pats the sheet beside him while the rain keeps on at the window.\n\n${nar(i)}`;
const has = texts => P.findPatterns(texts, { max: 20 }).some(p => /before anyone speaks/.test(p.label));
ok(has([1, 2, 3, 4].map(long)), 'four replies with two paragraphs before speech: caught');
ok(!has([1, 2, 3, 4].map(early)), 'talk early: not caught');
ok(!has([long(1), early(2), early(3), long(4)]), 'only now and then: not caught');
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
