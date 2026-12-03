// Pain written as a sensation with a route or a temperature (3.6.4): every one she has hit is caught, and nothing everyday is. Run: node tests/pain.mjs
import { findPatterns } from '../engine/patterns.js';
const pad = ' He looks across the room at the crowded bar for a while.';
const yes = ['My left hip sends a hot jab down the outside of my thigh.', 'When I straighten, a slow hot pull runs from the joint into my thigh that I grit through.',
 'A sharp ache shoots up her wrist.', 'Pain shoots down his leg when he stands.', 'His knee answers with a bright twinge.', 'There is a hot twinge in his hip as he sits.',
 'An electric jolt of pain races up his spine.', 'The ache climbs into her shoulder.', 'My lower back fires off a warning as I bend.', 'A dull throb works its way down to his ankle.',
 'He winces as the stiffness spreads through his knee.', 'My hip throws a spasm into my thigh.', 'I start us turning again, and my hip burns for it.', 'His knee screams in protest as he kneels.'];
const no = ['His hand slides down the outside of her thigh.', 'He pours a shot of whiskey and slides it across the bar.', 'A line of light runs across the floor from the door.',
 'His back aches. He stands slowly.', 'He takes two tries to stand, jaw tight.', '"My hip sends a hot jab down my leg," he says.', 'Heat runs up her neck when he smiles.', 'She pulls him down onto the bed.', 'The whiskey burns going down.', 'His cheeks burn when she laughs.'];
let bad = 0;
for (const [list, want] of [[yes, true], [no, false]]) for (const t of list) {
    const got = findPatterns([t + pad, 'He orders a beer and waits at the counter for it.', 'The band plays a slow song and the floor fills up.']).some(p => /pain written as a sensation/.test(p.label));
    if (got !== want) { bad++; console.log(want ? 'MISSED' : 'FALSE ', t); }
}
// 3.6.4: what someone doesn't do, then what they do (quoted back by the "No not X, but Y" row).
const { findContrasts } = await import('../engine/patterns.js');
for (const [t, want] of [["The piano girl finishes the waltz. I don't let Ellie step down. I tighten my arms around her.", true], ["He doesn't answer; he pours another drink.", true],
    ["I don't say anything. Instead I pull her closer.", true], ["He doesn't like jazz. The band plays on and Ellie laughs.", false], ["I can't find my keys. She laughs at me.", false]])
    if ((findContrasts([t]).length > 0) !== want) { bad++; console.log(want ? 'MISSED' : 'FALSE ', t); }
console.log(bad ? `${bad} wrong` : 'pain ok'); process.exit(bad ? 1 : 0);
