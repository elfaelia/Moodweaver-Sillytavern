// 4.3.7 audit: a hidden line cut off mid-way (token limit, Stop), a fresh line added after it, arrows in mood steps,
// and the skill contest lines that contradicted the dice.
const W = await import('../../engine/weave.js');
const L = await import('../../engine/skill-links.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
ok(W.stripWeave('Story.\n\n<!-- weave: moods angry +1') === 'Story.', 'a cut-off line is stripped from what is sent');
ok(!W.hasWeave('Story.\n\n<!-- weave: moods angry +1'), 'a cut-off line is not a hidden line (so Add the hidden line is offered)');
const appended = 'Story.\n\n<!-- weave: moods angry +1\n\n<!-- weave: moods sad +5 -->';
ok(JSON.stringify(W.parseWeave(appended)?.moods?.map(m => [m.name, m.delta])) === '[["sad",5]]', 'a line added after a cut-off one reads cleanly', W.parseWeave(appended)?.moods);
ok(W.stripWeave(appended) === 'Story.', 'both are stripped', W.stripWeave(appended));
ok(W.parseWeave('S.\n<!-- weave: moods angry → +10 -->')?.moods?.[0]?.name === 'angry', 'an arrow before the step is ignored');
ok(W.parseWeave('A <!-- weave: moods sad +5 --> B <!-- weave: moods calm +5 -->')?.moods?.length === 2, 'two whole lines still both count');
// Contest lines: Lamb reads Easterman's lies "evenly", but the dice already rolled the deception this reply.
const E = { name: 'Easterman', lit: [{ id: 'lying', level: 4 }], all: [{ id: 'lying', level: 4 }], moods: {} };
const Lm = { name: 'Lamb', lit: [{ id: 'reading_people', level: 4 }], all: [{ id: 'reading_people', level: 4 }], moods: {} };
const free = L.skillLinkLines([E, Lm], 0, 3), rolled = L.skillLinkLines([E, Lm], 0, 3, [{ kind: 'contest', a: 'Easterman', d: 'Lamb', what: 'deceiving' }]);
const contestLine = by => Object.values(by).flat().some(t => /reads Easterman|works on Lamb/.test(t));
ok(contestLine(free), 'without a roll the odds line is there', free);
ok(!contestLine(rolled), 'with a roll for the same contest the odds line is left out', rolled);
const fight = L.skillLinkLines([E, Lm], 0, 3, [{ kind: 'contest', a: 'Easterman', d: 'Lamb', what: 'attacking' }]);
ok(contestLine(fight), 'a roll for a different kind of contest leaves it in', fight);
process.exit(bad ? 1 : 0);
