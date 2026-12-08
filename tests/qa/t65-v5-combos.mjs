// 5 (all-in-one): combos of every kind under one cap ("Combos at once", 1 to 3), only what the scene touches, resting
// after they go out, sent as one paragraph with a framing sentence, never a line that writes the player's character's
// reactions, and none of the old orders ("needs to", "right now", a list of three ways it shows).
import { COMBOS, COMBO_CUTS } from '../../engine/reactive.js';
import { SKILL_COMBOS } from '../../data/catalogue/skills.js';
import { pickCombos, comboPara5, herSafe, COMBO_REST, comboCap } from '../../engine/v5/combos.js';
import { COMBO_FRAME5 } from '../../engine/v5/craft.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const ORDERS = /(?<!rarely )\bneeds? to\b|\bright now\b|\bmakes? it (?:a|last|proper)\b|\bevery resolve\b|: [a-z ,']+, [a-z ,']+, [a-z ,']+ and /i;
const texts = [...COMBOS.map(c => c[2]('Easterman', 'Lamb')), ...SKILL_COMBOS.map(c => c[2].replaceAll('{n}', 'Easterman').replaceAll('{u}', 'Lamb'))];
const orders = texts.filter(t => ORDERS.test(t));
ok(orders.length === 0, 'no combo line is an order or a checklist of three', orders.slice(0, 4));
const herLines = texts.filter(t => /\bLamb (?:may|might|will|would|obeys|feels|blushes|gives in)\b|makes Lamb [a-z]+/.test(t));
ok(herLines.length === 0, "no combo line says what the player's character does or feels", herLines.slice(0, 4));
ok(COMBO_CUTS.length >= 6 && COMBO_CUTS.every(([name, why]) => name && why), 'every cut and merge is listed for the review sheet');
ok(!COMBOS.some(c => ['Craving met', 'Snap', 'Breaking point', 'Claim', 'Prize'].includes(c[0])), 'cut and merged combos are gone from the live list');
// The picker.
const cands = [
    { key: 'turn:Mine', text: 'possessiveness meets what Lamb just did', weight: 3, uses: ['turn:Mine'] },
    { key: 'skill:a', text: 'Easterman can read the feeling under her face', weight: 2, uses: ['E:psychology'] },
    { key: 'skill:b', text: 'Easterman knows which doubts would take root', weight: 2, uses: ['E:psychology'] },
    { key: 'nature:x', text: 'Easterman is cold by nature and Lamb is warm', weight: 2, uses: ['n:cold'] },
    { key: 'clash:y', text: 'Lamb may soften him', weight: 1, uses: [] },
];
ok(pickCombos(cands, { cap: 1, turn: 5, u: 'Lamb' }).length === 1, 'the cap is shared across every kind (1)');
const three = pickCombos(cands, { cap: 3, turn: 5, u: 'Lamb' });
ok(three.length === 3 && !three.some(p => p.key === 'skill:b'), 'never two about the same skill or trait', three.map(p => p.key));
ok(!three.some(p => p.key === 'clash:y'), "a line guessing what the player's character may do is never sent");
const rest = pickCombos(cands, { cap: 3, turn: 7, shown: { 'turn:Mine': 5 }, u: 'Lamb' });
ok(!rest.some(p => p.key === 'turn:Mine'), `a combo rests ${COMBO_REST} replies after it went out`);
ok(pickCombos(cands, { cap: 3, turn: 5, shown: { 'turn:Mine': 5 }, u: 'Lamb' }).some(p => p.key === 'turn:Mine'), 'a swipe of the same reply keeps its combo');
ok(pickCombos(cands, { cap: 3, turn: 5 + COMBO_REST, shown: { 'turn:Mine': 5 }, u: 'Lamb' }).some(p => p.key === 'turn:Mine'), 'and it can come back once rested');
const para = comboPara5(three);
ok(para.length === 1 && para[0].startsWith(COMBO_FRAME5) && !/\n|^- /m.test(para[0]), 'several combos go as one paragraph with the framing sentence, never a list', para);
ok(herSafe('Easterman is crude and Lamb is innocent: every filthy thing he says makes Lamb blush', 'Lamb') === 'Easterman is crude and Lamb is innocent', "a nature line keeps the meeting and drops her reaction");
ok(comboCap('3') === 3 && comboCap('9') === 1 && comboCap(undefined) === 1, 'Combos at once is 1, 2 or 3, and 1 by default');
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
