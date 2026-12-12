// 5.1.57 (her report: in a quiet bedtime scene Claude's thinking planned "calculated warmth to make her want to give
// more", and "hard dials shouldn't mean ruining my relationship for no reason or being an asshole for no reason").
import { litSkills, skillsOf } from '../../engine/skills.js';
import { checkLines, checkLevels } from '../../engine/checks.js';
import { dialParagraph } from '../../engine/dials.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
// Charm is no longer called on by "sweet", "smooth", "grin" or "tease".
const st = { skills: { charm: 7 } };
const called = t => litSkills(st, t, '', 5, new Set()).filter(x => x.why === 'scene').map(x => x.id);
ok(!called('She offers him a sweet from the butterscotch tin and grins; he teases her, voice smooth.').includes('charm'), 'sweets, grins and teasing do not call on charm');
ok(called('He flatters her shamelessly, all winning smile.').includes('charm'), 'flattery and a winning smile still do');
// Persuading her rolls on 5 only when the moment is about getting her to agree to something.
const he = { name: 'Easterman', all: skillsOf({ skills: { charm: 7 } }), lit: skillsOf({ skills: { charm: 7 } }).map(x => ({ ...x, why: 'scene' })), moods: {} };
const she = { name: 'Lamb', all: skillsOf({ skills: { reading_people: 2 } }), lit: [], moods: {} };
const roll = (w, h = he) => checkLines(checkLevels([h, she]), 7919, { player: 'Lamb', char: 'Easterman', v5: true, persuadeWake: w }).by.Easterman ?? [];
ok(!roll(false).some(l => /win over or persuade/.test(l)), 'no persuade roll against her in a quiet moment', roll(false));
ok(roll(true).some(l => /win over or persuade/.test(l)), 'a persuade roll when the moment is about persuading her', roll(true));
const used = { ...he, lit: he.lit.map(x => ({ ...x, why: 'used' })) };
ok(roll(false, used).some(l => /win over or persuade/.test(l)), 'and when he used charm on her last reply');
// The Odds dial goes only while they are set against each other, and the dials never set how people feel.
const story = { enabled: true, dials: { odds: 2, danger: 2 } };
const p = (atOdds) => dialParagraph(story, 'Easterman', 'Lamb', { v5: true, atOdds });
ok(!/step ahead|the threat shows/.test(p(false)), 'no odds line in a reply where they are not at odds', p(false));
ok(/step ahead/.test(p(true)), 'the odds line when they are');
ok(/not how anyone feels about anyone/.test(p(false)) && /without a cause in the story itself/.test(p(false)), 'the dials say they never turn him against her for no reason');
if (bad) { console.log(`${bad} failed`); process.exit(1); } else console.log('all ok');
