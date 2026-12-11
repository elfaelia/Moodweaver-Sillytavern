// 5.1.49 (her ask: combos picked only when they make sense in context, and none is a normal outcome). Ordinary
// scenes (breakfast, a walk, paperwork, a check-up, a row, a kiss, sex, a storm, cards) must not wake combos through
// everyday words, while a scene that is about a combo's subject still wakes it.
import { NATURE_ROWS } from '../../engine/nature.js';
import { wakes, wakeHits, sceneText, tellingWords, isEveryday } from '../../engine/v5/wake.js';
import { touchedFor } from '../../engine/period.js';
import { PERIOD } from '../../data/catalogue/period.js';
import { findCombos } from '../../engine/reactive.js';
import { pickMeetings } from '../../engine/v5/meet.js';
import { touchedMind } from '../../engine/skills.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const SCENES = {
breakfast: `Lamb butters her toast and asks whether he slept at all. "You look tired, Doctor." Easterman sets his coffee down and folds the newspaper. "I slept enough." He watches her eat for a while, then tells her the cook has made the eggs the way she likes them. She smiles and says thank you, and he feels something ease in his chest. The window behind her is grey with morning light, and he thinks about the files waiting on his desk.`,
walk: `Lamb walks beside him down the corridor, her hand brushing his sleeve. "Can we go to the atrium later?" Easterman keeps his pace even and looks down at her. "If you finish your exercises." The corridor is quiet except for their footsteps. He notices she is wearing the blue cardigan again, and he says nothing about it, though he likes it. She hums a little tune, and he lets her, and they turn the corner toward the ward.`,
paperwork: `Lamb sits on the stool in his office and swings her feet while he writes. "What are you writing?" Easterman does not look up. "Notes. Your numbers are better this week." He signs the page and sets the pen down, then reads back over what he wrote. The clock on the wall ticks. She asks if she can see, and he tells her no, but gently, and slides a sweet across the desk to her instead.`,
checkup: `Lamb holds out her arm for the cuff. "Is it going to pinch?" Easterman wraps the cuff around her arm and pumps it, eyes on the dial. "A little. Breathe normally." He listens through the stethoscope, then writes the reading down. Her pulse is quick under his fingers and he tells her she did well. She asks if she can have her book back after, and he says yes, and puts it in her hands himself.`,
argument: `"You never let me do anything," Lamb snaps, and throws the book on the bed. Easterman stands very still in the doorway. "That is not true, and you know it." His voice is low and even. She folds her arms and won't look at him. He tells her she will not speak to him like that, then softens a fraction and asks what happened. She says nothing for a long time, then admits she is bored and lonely and tired of the same four walls.`,
tender: `Lamb curls up against his side on the little sofa and closes her eyes. "Stay a bit?" Easterman rests his hand on her hair. "A while." The lamp makes a small circle of light. He listens to her breathing slow down and thinks that he could sit here all night. She murmurs that she missed him today, and he presses his mouth to the top of her head and tells her he missed her too.`,
kiss: `Lamb tips her face up and kisses him, slow, and then again. Easterman's hand finds her waist and holds her there. "Lamb." She smiles against his mouth and says his name back, softer. He kisses her properly then, one hand at the back of her neck, and she makes a small sound that goes straight through him. When they part he rests his forehead against hers and breathes.`,
sex: `Lamb pulls him down onto the bed and fumbles with his tie. "Please." Easterman catches her wrists and pins them above her head, and she arches up into him. "Patience." He kisses down her throat and undoes the buttons of her nightgown one at a time. She is warm and flushed and trembling, and he tells her how good she is, how beautifully she waits for him. Then he takes her slowly, and she clings to him, gasping his name.`,
afterglow: `Lamb lies tangled in the sheets, her head on his chest. "That was nice." Easterman laughs quietly and strokes her back. "Nice." The room smells of sweat and soap. He traces small circles on her shoulder and listens to the rain against the window. She asks if he has to go back to work, and he says not yet, and pulls the blanket up over both of them.`,
meal: `Lamb pushes her peas around the plate. "I'm not hungry." Easterman cuts his meat with careful strokes. "Eat half, then." She sighs and eats a few. He tells her about a new film playing in town that she can't see, and describes the story to her, and she listens with her chin in her hand. When she finishes the plate he praises her and she rolls her eyes but smiles anyway.`,
sad: `Lamb sits on the floor of her room and cries quietly into her knees. "I want to go home." Easterman kneels beside her and does not touch her at first. "I know." He waits until her shoulders stop shaking, then offers her his handkerchief. She takes it and blows her nose, and he tells her that she is safe here, that he will not let anything hurt her. She leans into him, and he holds her.`,
nurse: `Nurse Hall comes in with the tray and Lamb hides behind her book. "Morning, dear." Easterman nods to the nurse and asks her to leave the tray on the table. The nurse fusses with the curtains and chatters about the weather. Lamb peeks over the top of the page and pulls a face at him when the nurse isn't looking, and he has to keep his own face very straight.`,
storm: `Thunder cracks overhead and Lamb jumps. "I hate storms." Easterman closes the blinds and turns on the second lamp. "It will pass." The lights flicker once. She pulls the blanket around her shoulders and asks him to tell her something, anything. He tells her about the first storm he remembers, when he was a boy in Denver, and the tree that came down across the road.`,
game: `Lamb shuffles the cards with a grin. "Gin rummy. Loser has to tell a secret." Easterman raises an eyebrow and takes his seat. "I don't lose." She deals, and they play in silence for a while, the cards snapping down. She wins the first hand and crows about it, and he concedes with a dry look and tells her one very small secret: that he hates the taste of coffee and drinks it anyway.`,
};
const T = Object.values(SCENES).map(sceneText);

// Trait pairs.
const woke = T.map(t => NATURE_ROWS.filter(r => wakes(r[6], t)).length);
const avg = woke.reduce((a, b) => a + b, 0) / T.length;
ok(avg <= 2.5, `trait pairs: few wake in an ordinary scene (avg ${avg.toFixed(1)}; it was 19.4)`, woke);
const busy = NATURE_ROWS.filter(r => T.filter(t => wakes(r[6], t)).length >= 3).map(r => r[0]);
ok(busy.length === 0, 'no trait pair wakes in 3 or more ordinary scenes', busy);
ok(NATURE_ROWS.every(r => tellingWords(r[6]).length >= 2), 'every trait pair has at least two telling wake words', NATURE_ROWS.filter(r => tellingWords(r[6]).length < 2).map(r => r[0]));
for (const w of ['tell', 'look', 'smile', 'time', 'feel', 'love', 'first', 'small', 'window', 'hides', 'looked', 'waiting', 'going', 'doctor', 'ward']) ok(isEveryday(w), `"${w}" is everyday`);
const row = name => NATURE_ROWS.find(r => r[0] === name)?.[6];
ok(wakes(row('Jealous and the flirt'), sceneText('He watches her flirt with the orderly and something jealous turns over in him.')), 'a flirting scene wakes Jealous and the flirt');
ok(!wakes(row('Jealous and the flirt'), sceneText('She looks up and smiles at him over her book.')), 'a look and a smile alone do not');
ok(wakes(row('Two closed books'), sceneText('Neither of them says it; the secret sits between them.')), 'a secret wakes Two closed books');
ok(wakeHits('tell secret lies', sceneText('Lamb lies tangled in the sheets.')).length === 0, '"lies" as in lying in bed wakes nothing');

// 1960s lines: her message names the subject, or shares two telling words with the line.
const L = PERIOD.filter(l => l.era === '60s');
const herLine = s => s.slice(0, s.indexOf('"', s.indexOf('"') + 1) + 1);
const falseP = Object.values(SCENES).flatMap(s => L.filter(l => touchedFor(l, herLine(s))).map(l => l.id));
ok(falseP.length <= 2, 'ordinary messages touch (almost) no 1960s line', falseP);
ok(!L.some(l => touchedFor(l, 'You look tired, Doctor. Did you sleep at all?')), 'a tired doctor at breakfast wakes no 1960s line');
for (const [said, id] of [['Lamb asks him for a cigarette and whether ladies smoke in public now.', 'smoke'], ['She asks if he goes to church on Sundays.', 'church'], ['Lamb wants to know what a divorce would cost him.', 'divorce_law'], ['Lamb asks if the neighbours gossip about him.', 'gossip']])
    ok(touchedFor(L.find(l => l.id === id), said), `"${said}" touches ${id}`);
ok(!touchedFor(L.find(l => l.id === 'secretary_job'), 'Loser has to tell a secret.'), 'a secret is not the secretary');

// Turn-on combos: his feeling has to be about her; nothing lit, nothing meets.
const lit = new Set(['defiance']);
ok(findCombos({ lit, moods: { possessive: 70 }, about: { possessive: 'his research' }, player: 'Lamb' }, [], 'Easterman', 'Lamb', true).every(c => !c.name.startsWith('Mine')), 'possessive about his research does not meet her defiance');
ok(findCombos({ lit, moods: { possessive: 70 }, about: { possessive: 'Lamb' }, player: 'Lamb' }, [], 'Easterman', 'Lamb', true).some(c => c.name === 'Mine'), 'possessive about her does');
ok(findCombos({ lit, moods: { possessive: 70 }, about: { possessive: 'Irene' }, aims: { possessive: ['Irene', 'Lamb'] }, player: 'Lamb' }, [], 'Easterman', 'Lamb', true).some(c => c.name === 'Mine'), 'possessive at her counts even when a stronger one is at someone else');
ok(findCombos({ lit: new Set(), moods: { possessive: 70 }, more: { ri: 90 }, player: 'Lamb' }, [], 'Easterman', 'Lamb', true).length === 0, 'a high rival meter with nothing lit sends nothing');

// Zero is normal: the level is a ceiling, and words-only combos take one place at most.
ok(pickMeetings([], { level: 'most', turn: 10 }).length === 0, 'nothing woke: nothing goes, even on Most');
const weak = ['a', 'b', 'c'].map((k, i) => ({ key: `nature:${k}`, text: `x ${k}`, strength: 1, themes: [`t${i}`], halves: [{ id: `h${k}1`, label: `q${k}1` }, { id: `h${k}2`, label: `q${k}2` }] }));
ok(pickMeetings(weak, { level: 'most', turn: 10 }).length === 1, 'three words-only combos: one goes, not three');
const strong = { key: 'turn:x', text: 'x strong', strength: 3, themes: ['tz'], halves: [{ id: 'hs1', label: 'qs1' }, { id: 'hs2', label: 'qs2' }] };
ok(pickMeetings([...weak, strong], { level: 'most', turn: 10 }).length === 2, 'a directly woken one plus one words-only one');

// Reading someone: phrases are phrases.
const mind = { mind: [{ id: 'narcissism', label: 'narcissism', words: [] }, { id: 'dissociation', label: 'dissociation', words: [] }] };
ok(touchedMind(mind, 'He looks at her and waits; she is away at the window.').length === 0, '"at" and "away" no longer wake look-at-me or far-away signs');
ok(touchedMind(mind, '"Look at me," she says.').length === 1, '"look at me" still does');
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
