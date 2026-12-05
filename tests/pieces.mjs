// In-story HTML pieces (3.13.14): the texts, notes and pages the preset's HTML toggle draws are left out of the
// pattern breaker and swipe memory, while the prose around them and the info board are read as before.
// Run: node tests/pieces.mjs
import { dropPieces } from '../engine/util.js';
import { craftHits } from '../engine/patterns.js';
import { rejectedTakes } from '../engine/swipes.js';
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('WRONG', what); } };
const thread = 'The phone buzzes against the counter, twice.\n\n<div style="width:100%;max-width:360px;background:#000">\n<div style="text-align:center">K</div>\n<div style="display:flex;justify-content:flex-end"><div style="background:#0a84ff">you said 10 mins</div></div>\n<div style="display:flex"><div style="background:#262628">got held up</div></div>\n</div>\n\nThe dots sit there. Then they stop.';
const out = dropPieces(thread);
check(!/held up|10 mins|style=/.test(out), 'thread cut whole');
check(/phone buzzes/.test(out) && /dots sit there/.test(out), 'prose kept');
const board = '<div class="ihyll-style">\n<b>Date:</b> Monday<br>\n<b>State:</b> tense\n</div>\nHe waits by the door.';
check(dropPieces(board) === board, 'info board untouched');
check(dropPieces('Before <span style="color:red">red</span> after <hr style="border:0"> end') === 'Before \n after   end', 'span and void tags');
check(dropPieces('Prose. <div style="x"><p>never closed') === 'Prose. \n', 'unclosed piece cut to the end');
check(dropPieces('<div style="a"><div>one</div></div> mid <div style="b">two</div> tail').replace(/\s+/g, ' ').trim() === 'mid tail', 'two pieces');
// A talking-body slip inside a text message is the character writing, not the narrator: not caught.
const piece = '<div style="background:#000"><div style="background:#262628">my hip will have an opinion on that tomorrow lol</div></div>';
check(!(craftHits([`He reads it twice.\n\n${piece}\n\nThen he puts the phone face down.`]).get('prose_no_talking_body')?.quotes ?? []).length, 'slip inside a piece ignored');
check((craftHits(['"My hip will have an opinion on that tomorrow," he says.']).get('prose_no_talking_body')?.quotes ?? []).length > 0, 'slip in prose still caught');
const takes = rejectedTakes({ is_user: false, swipe_id: 1, swipes: [`She opens the note on the table and reads it slowly, twice over.\n\n${piece}`, 'new take'] });
check(takes.length === 1 && !/opinion/.test(takes[0]), 'swipe memory skips the piece');
console.log(bad ? `${bad} wrong` : 'pieces ok'); process.exit(bad ? 1 : 0);
