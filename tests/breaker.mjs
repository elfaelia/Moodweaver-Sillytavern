// Pattern breaker (3.13.8): her three slips are caught, the everyday lines are not, and the caught ones come back as
// plain edits in the last step, with British words swapped under an American setting. Run: node tests/breaker.mjs
import { craftHits, findContrasts } from '../engine/patterns.js';
import { draftCheck } from '../engine/house-style.js';
import { britishIn, folksyIn } from '../engine/locale.js';
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('WRONG', what); } };
const row = (id, t) => (craftHits([t]).get(id)?.quotes ?? []).length > 0;
for (const [t, want] of [['"My hip will have an opinion on that tomorrow," he says.', true], ['His knee has opinions about the stairs.', true], ['"My back\'s gonna have something to say about this."', true],
    ['His hip aches when he stands.', false], ['"I have an opinion on that," he says.', false]]) check(row('prose_no_talking_body', t) === want, `talking body: ${t}`);
for (const [t, want] of [['The kitchen is warm and cozy tonight.', true], ['She kisses him, slow and deep, against the door.', true], ['They pass the salt and pepper.', false], ['He knows right and wrong.', false]])
    check(row('prose_no_tacked_pairs', t) === want, `pairs: ${t}`);
for (const [t, want] of [['"I don\'t beg. I take."', true], ['"I don\'t do sweet," he says. "I do honest."', true], ["He doesn't run. He's already won.", true], ["He doesn't apologise. Just pours another.", true],
    ["He doesn't like jazz. The band plays on.", false], ["I can't find my keys. She laughs at me.", false], ["I don't drink. I don't smoke either.", false]]) check((findContrasts([t]).length > 0) === want, `contrast: ${t}`);
// A slip ten replies back still reaches the last step; the step names the edit and quotes the slip.
const replies = ['The kitchen is warm and cozy tonight.', ...Array(9).fill('He sets the mug down by the sink and asks about her day at work.')];
const hits = craftHits(replies), step = draftCheck([{ id: 'prose_no_tacked_pairs' }, { id: 'prose_no_not_but' }], hits, britishIn(['"I reckon you\'re knackered, love."']));
check(hits.get('prose_no_tacked_pairs')?.lingering && !hits.get('prose_no_tacked_pairs')?.recent, 'lingering slip kept');
check(/keep the truer one/.test(step) && /warm and cozy/.test(step), 'edit with quote');
check(/think for “reckon”/.test(step) && /beat for “knackered”/.test(step), 'british swap');
check(!/not_but|delete the first/.test(step), 'uncaught row left out');
check(draftCheck([{ id: 'prose_no_tacked_pairs' }], new Map()) === '', 'nothing caught, nothing sent');
// 4.0.4: country talk in the character's own speech that their sample lines never use.
const cowboy = ['He waits by the window. Some of \'em were real quiet out there, he thinks.', '"Amy\'s gonna be a wife real soon, she\'s got a husband waiting on her. Some of \'em she oughtn\'t be handing out, darlin\'." He smiles.'];
const urbane = 'It recalls to me: under hypnosis, my wife once admitted she had never loved me. You\'re gonna sit still for me now. I wanna see the chart.';
const found = folksyIn(cowboy, urbane, 9);
check(found.includes("'em") && found.includes("oughtn't") && found.includes('real soon') && found.includes('waiting on her') && found.includes("darlin'"), 'folksy found in speech');
check(!found.some(f => /gonna|wanna|quiet/.test(f)), 'gonna/wanna never flagged, narration not read');
check(folksyIn(cowboy, '', 9).length === 0, 'no samples, nothing flagged');
check(!folksyIn(cowboy, urbane + ' I\'ll see you real soon, darlin\'.', 9).some(f => /real soon|darlin/.test(f)), 'forms the samples use are his');
check(/country talk/.test(draftCheck([], new Map(), [], { name: 'Easterman', words: ['real soon'] })), 'folksy step sent');
console.log(bad ? `${bad} wrong` : 'breaker ok'); process.exit(bad ? 1 : 0);
