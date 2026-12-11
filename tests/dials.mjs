// The story's dials in numbers (3.5.6): how hard checks are, whose side the odds are on, how much people notice, and
// how stress and crime heat move with them. Run: node tests/dials.mjs
import { DIALS, dialEffects, dialParagraph, talkLine } from '../engine/dials.js';
import { checkLines, abilityLines, dcFor } from '../engine/checks.js';
import { computeStress } from '../engine/stress.js';
import { crimeHeat } from '../engine/crimes.js';
let bad = 0; const ok = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };
const story = dials => ({ enabled: true, dial: dials.turns ?? 1, dials });
// Every step of every dial: a sentence for each step but the middle, and the paragraph names both people.
for (const d of DIALS.filter(x => x.key !== 'talk')) d.steps.forEach((st, i) => {
    ok(i === 1 ? !st[3] : typeof st[3] === 'function', `${d.key} step ${i} sentence`);
    const p = dialParagraph(story({ [d.key]: i, ...(d.key === 'turns' ? { turns: i } : {}) }), 'Mark', 'Ellie');
    ok(i === 1 ? p === '' : p.length > 20 && !/undefined/.test(p), `${d.key} step ${i} paragraph`);
});
// 3.13.5: How much they talk goes on its own line, never in the paragraph; its middle (As it comes) sends nothing.
DIALS.find(x => x.key === 'talk').steps.forEach((st, i) => { const line = talkLine(story({ talk: i }), 'Mark');
    ok(i === 2 ? line === '' : /Mark/.test(line) && /over any author/.test(line) && !/undefined/.test(line), `talk step ${i} line`);
    ok(dialParagraph(story({ talk: i }), 'Mark', 'Ellie') === '', `talk step ${i} stays out of the paragraph`); });
ok(talkLine({ enabled: true, dials: {} }, 'Mark') === '', 'talk unset is As it comes');
// Off or middle: nothing moves.
for (const fx of [dialEffects(null), dialEffects(story({})), dialEffects({ enabled: false, dials: { danger: 4, odds: 3 } })])
    ok(fx.dc === 12 && fx.tilt === 0 && fx.sharp === 0 && fx.stressBuild === 1 && fx.stressRest === 1 && fx.heat === 1 && fx.swing === 0, 'middle is neutral');
// Difficulty only ever climbs with danger, and the ending dial adds on top.
const dcs = [0, 1, 2, 3, 4].map(i => dialEffects(story({ danger: i })).dc);
ok(dcs.every((v, i) => !i || v > dcs[i - 1]), `danger climbs ${dcs}`);
ok(dialEffects(story({ danger: 3, ending: 3 })).dc === 15 && dialEffects(story({ ending: 0 })).dc === 11, 'ending moves the bar');
// Odds: the character's bar drops and the player's rises by the same amount.
const fx = dialEffects(story({ odds: 3 })), who = { ...fx, player: 'Ellie', char: 'Mark' };
ok(dcFor('Mark', who) === 10 && dcFor('Ellie', who) === 14 && dcFor('Chloe', who) === 12, 'odds move each bar');
// Contest win rates over many seeds: a lie from Ellie against Mark's reading people, both at level 2.
const people = [{ name: 'Mark', all: [{ id: 'reading_people', prompt: 'reading people', level: 2 }], lit: [] },
    { name: 'Ellie', all: [{ id: 'lying', prompt: 'lying', level: 2 }], lit: [{ id: 'lying', prompt: 'lying', level: 2 }] }];
const rate = opts => { let w = 0; for (let s = 1; s <= 2000; s++) { const r = checkLines(people, s, { player: 'Ellie', char: 'Mark', ...opts }).rolls.find(x => x.kind === 'contest'); if (r?.win) w++; } return w / 2000; };
const even = rate({}), theirs = rate(dialEffects(story({ odds: 2 }))), stacked = rate(dialEffects(story({ odds: 3 }))), yours = rate(dialEffects(story({ odds: 0 })));
const sharp = rate(dialEffects(story({ notice: 3 }))), fool = rate(dialEffects(story({ notice: 0 })));
console.log(`Ellie's lie gets past Mark: yours ${yours} even ${even} theirs ${theirs} stacked ${stacked} | easy to fool ${fool} nothing gets past ${sharp}`);
ok(yours > even && even > theirs && theirs > stacked, 'odds tilt contests');
ok(fool > even && even > sharp, 'notice makes lies harder');
// Ability checks use each person's own bar.
const ab = (o, name) => { let w = 0; for (let s = 1; s <= 1000; s++) { const r = abilityLines([{ name, scene: 'She tries to dance.', all: [{ id: 'dexterity', level: 2 }], moods: {}, lit: [] }], s, { ...o, player: 'Ellie', char: 'Mark' }).rolls[0]; if (r && ['pass', 'great', 'crit'].includes(r.tier)) w++; } return w / 1000; };
ok(ab(dialEffects(story({ danger: 4 })), 'Ellie') < ab(dialEffects(story({ danger: 0 })), 'Ellie'), 'ability checks harder with danger');
// Stress: builds faster with danger, lets out slower with Slow to settle.
const entries = Array.from({ length: 12 }, (_, i) => ({ pos: i, rose: [['guilty', 6], ['trapped', 6]], needs: {} }));
const stressAt = d => computeStress(entries, {}, -1, { build: d.stressBuild, rest: d.stressRest }).value;
ok(stressAt(dialEffects(story({ danger: 4, heart: 4 }))) > stressAt(dialEffects(story({}))) && stressAt(dialEffects(story({}))) > stressAt(dialEffects(story({ danger: 0, heart: 0 }))), 'stress follows danger and heart');
// Crime heat: less on the character when the odds are theirs, more when people notice.
const crimes = [{ kind: 'murder', look: 'someone', ends: 'loose', pos: 0, state: 'hidden' }];
const heat = d => crimeHeat(crimes, {}, 'none', 2, d.heat).value;
ok(heat(dialEffects(story({ odds: 3 }))) < heat(dialEffects(story({}))) && heat(dialEffects(story({ notice: 3 }))) > heat(dialEffects(story({}))), 'heat follows odds and notice');
// 3.6.0: wounds heal slower on harder settings, flushes don't; clocks fill faster when it runs wild; outside pressure
// follows how much people notice; the villain line is on Theirs and Stacked only.
{ const { factStep, HURTS } = await import('../engine/moodpace.js');
    ok(HURTS.has('stab_wound') && HURTS.has('bruised') && !HURTS.has('flushed') && !HURTS.has('on_period'), 'hurts list');
    const left = (id, heal) => factStep({ [id]: 80 }, {}, 24, new Set(), {}, undefined, heal).set[id] ?? 80;
    ok(left('bruised', dialEffects(story({ danger: 4 })).heal) > left('bruised', 1) && left('bruised', 1) > left('bruised', dialEffects(story({ danger: 0 })).heal), 'wounds heal by danger');
    ok(left('aching', 0.5) === left('aching', 0.5) && left('out_of_breath', 0.5) === left('out_of_breath', 1), 'passing states unchanged');
}
const cl = [0, 1, 2, 3, 4].map(i => dialEffects(story({ turns: i })).clocks);
ok(cl.every((v, i) => !i || v > cl[i - 1]) && cl[1] === 1, `clocks by turns ${cl}`);
ok(['red', 'fit', 'more', 'more'].every((p, i) => dialEffects(story({ notice: i })).pressure === p), 'pressure by notice');
ok(/plans private/.test(dialParagraph(story({ odds: 2 }), 'Mark', 'Ellie')) && !/plans private/.test(dialParagraph(story({ odds: 0 }), 'Mark', 'Ellie')), 'villain line');
{ const { crimeLines } = await import('../engine/crimes.js');
    const lines = p => crimeLines({ crimes: [{ kind: 'murder', look: 'someone', ends: 'loose', pos: 0, state: 'hidden', words: ['body'] }], heat: { value: 60, level: 2, word: 'real heat' }, n: 'Mark', u: 'Ellie', scene: '', pressure: p, now: 1 }).join(' ');
    ok(lines('red').length < lines('fit').length || lines('red') !== lines('fit'), 'red waits for red hot');
}
{ const { youStressLines } = await import('../engine/stress.js');
    ok(!youStressLines({ level: 0 }, 'Ellie').length && /shows on Ellie/.test(youStressLines({ level: 2, word: 'badly strained' }, 'Ellie')[0]), 'your stress lines');
}
console.log(bad ? `${bad} failed` : 'dials ok');
process.exit(bad ? 1 : 0);
