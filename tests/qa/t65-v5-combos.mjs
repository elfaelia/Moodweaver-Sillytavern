// 5.1.44: the rebuilt combos (engine/v5/meet.js). A moment wakes each one, one half has to be quiet, a theme guard
// keeps lines from stacking one way, the freshest pairing wins with no kind outranking another, a pairing rests
// MEET_REST replies once it went out, and Off / Some / More per character. Every line says what meets and what's at
// stake, never which way it goes or what the player's character does.
import { COMBOS, COMBO_CUTS, findCombos } from '../../engine/reactive.js';
import { pickMeetings, meetMeta, meetPara5, MEET_FRAME5, MEET_REST, THEME_REST, comboLevel, loudIn } from '../../engine/v5/meet.js';
import { LINK_LINES, clashAll } from '../../engine/links.js';
import { NATURE_ROWS as ROWS } from '../../engine/nature.js';
import { skillMeetings } from '../../engine/skill-links.js';
import { herMoves } from '../../engine/v5/combos.js';
import { TURN_BY_ID } from '../../engine/turns.js';
import { PERIOD } from '../../data/catalogue/period.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const N = 'Easterman', U = 'Lamb';
const ORDERS = /(?<!rarely )\bneeds? to\b|\bright now\b|\bmakes? it (?:a|last|proper)\b|\bevery resolve\b|: [a-z ,']+, [a-z ,']+, [a-z ,']+ and /i;
const OPTIONS = /\bmay\b[^.]*\bor\b|\beither way\b|\bcould go\b/i;
const HER = herMoves(U);

// Every turn-on combo row, filled with a real lit turn-on and feeling.
const ids = Object.keys(TURN_BY_ID);
const turnTexts = [];
for (const id of ids.slice(0, 400)) for (const moods of [{ possessive: 70 }, { affectionate: 70 }, { horny: 70 }, { clinical: 70 }, { angry: 70, horny: 65 }]) {
    for (const c of findCombos({ lit: new Set([id]), moods, about: {}, player: U }, [], N, U, true)) turnTexts.push(c.text);
}
const uniq = [...new Set(turnTexts)];
ok(uniq.length > 50, 'turn-on combos fire across many turn-ons and feelings', uniq.length);
ok(uniq.filter(t => ORDERS.test(t)).length === 0, 'no turn-on combo is an order or a checklist', uniq.filter(t => ORDERS.test(t)).slice(0, 3));
ok(uniq.filter(t => OPTIONS.test(t)).length === 0, 'no turn-on combo offers options ("may ... or")', uniq.filter(t => OPTIONS.test(t)).slice(0, 3));
ok(uniq.filter(t => /\bLamb (?:may|might|will|would|obeys|feels|blushes|gives in)\b|makes Lamb [a-z]+/.test(t)).length === 0, "no turn-on combo says what the player's character does or feels");
ok(COMBO_CUTS.length >= 6 && COMBO_CUTS.every(([name, why]) => name && why), 'every cut and merge is listed');
ok(!COMBOS.some(c => ['Craving met', 'Snap', 'Breaking point', 'Claim', 'Prize'].includes(c[0])), 'cut and merged combos are gone');
// A lit turn-on no row takes still meets his warm feeling (works with every turn-on, not a hand list).
const anyLit = ids.filter(id => findCombos({ lit: new Set([id]), moods: { affectionate: 70 }, about: {}, player: U }, [], N, U, true).length > 0).length;
ok(anyLit >= Math.min(400, ids.length) * 0.95, 'every turn-on can wake a combo when he feels something warm', `${anyLit}/${ids.length}`);

// Trait pairs and mood meetings: no options, no her reactions, no orders.
const tr = ['cold', 'warm']; const natTexts = ROWS.map(r => r[3](N, U, tr[0], tr[1]));
ok(natTexts.filter(t => OPTIONS.test(t)).length === 0, 'no trait pair offers options', natTexts.filter(t => OPTIONS.test(t)).slice(0, 3));
ok(natTexts.filter(t => ORDERS.test(t)).length === 0, 'no trait pair is an order', natTexts.filter(t => ORDERS.test(t)).slice(0, 3));
const moodTexts = LINK_LINES.NATURE_MOOD.map(r => r[2](N, U, 'x', 'y'));
ok(moodTexts.filter(t => OPTIONS.test(t) || HER.test(t)).length === 0, 'no nature-and-feeling line offers options or writes her', moodTexts.filter(t => OPTIONS.test(t) || HER.test(t)));
ok(clashAll({ n: { in_control: 70, angry: 60 }, u: { angry: 60, sad: 50 } }, { n: N, u: U }, x => x).length >= 2, 'mood meetings list every pairing, not only the strongest');

// Skill meetings: only a skill the scene calls on; a Mind only when it shows; no "could use it either way".
const folk = [{ name: N, all: [{ id: 'manipulation', level: 8 }, { id: 'domination', level: 6 }], lit: [{ id: 'manipulation', level: 8, why: 'scene' }, { id: 'domination', level: 6, why: 'context' }], moods: {}, mind: [] },
    { name: U, all: [{ id: 'submission', level: 5 }], lit: [], moods: {}, mind: [{ id: 'anxious_attachment', label: 'Anxious attachment', v: 60 }] }];
const sk0 = skillMeetings(folk, { touched: () => false }), sk1 = skillMeetings(folk, { touched: () => true });
ok(!sk0.some(c => c.key.startsWith('mind|')), 'a Mind reading needs that part of her Mind to show in the scene', sk0.map(c => c.key));
ok(sk1.some(c => c.key.startsWith('mind|')) && sk1.every(c => !/either way|press right on it|ease it/.test(c.text)), 'when it shows, the line names what meets and nothing about what he does with it', sk1.map(c => c.text));
ok(!sk1.some(c => c.key.startsWith('fit|') && c.key.includes('domination')), 'a skill lit only by who he is (not the scene) wakes nothing');

// The picker.
// Woken directly by the moment (strength 2), so the words-only limit of one (t101) doesn't apply here.
const c = (key, themes, halves, extra = {}) => ({ key, text: `${key} line`, themes, halves: halves.map(id => ({ id, label: id })), strength: 2, ...extra });
const cands = [c('a', ['control'], ['h1', 'h2']), c('b', ['control'], ['h3', 'h4']), c('d', ['tenderness'], ['h5', 'h6']), c('e', ['play'], ['h1', 'h7'])];
ok(pickMeetings(cands, { level: 'off', turn: 10 }).length === 0, 'Off sends none');
ok(pickMeetings(cands, { level: 'some', turn: 10 }).length === 1, 'Some sends at most one');
const two = pickMeetings(cands, { level: 'more', turn: 10 });
ok(two.length === 2 && new Set(two.flatMap(p => p.themes)).size === 2, 'More sends up to two, never two of one theme', two.map(p => p.key));
ok(pickMeetings(cands, { level: 'some', turn: 10, meta: { last: 9 } }).length === 0, 'Some never sends two replies running');
ok(!pickMeetings(cands, { level: 'more', turn: 10, landed: new Set(['control']) }).some(p => p.themes.includes('control')), 'nothing whose theme already landed this reply');
ok(!pickMeetings(cands, { level: 'more', turn: 10, meta: { themes: { control: 10 - THEME_REST + 1 } } }).some(p => p.themes.includes('control')), `a theme rests ${THEME_REST} replies`);
ok(!pickMeetings([c('x', ['play'], ['loud one', 'loud two'])], { level: 'some', turn: 10, recent: 'a loud one and a loud two' }).length, 'a pairing whose halves are both already in the replies adds nothing');
ok(pickMeetings([c('x', ['play'], ['loud one', 'quiet'])], { level: 'some', turn: 10, recent: 'a loud one' }).length === 1, 'one quiet half is enough');
const fresh = pickMeetings([c('old', ['play'], ['h8', 'h9']), c('new', ['care'], ['h10', 'h11'])], { level: 'some', turn: 30, meta: { halves: { h8: 12, h9: 12 } } });
ok(fresh[0]?.key === 'new', 'the freshest pairing wins (halves unused longest)', fresh.map(p => p.key));
let meta = meetMeta({}, [cands[0]], 10);
ok(!pickMeetings(cands, { level: 'more', turn: 10 + MEET_REST - 1, meta }).some(p => p.key === 'a'), `a pairing rests ${MEET_REST} replies`);
ok(pickMeetings([cands[0]], { level: 'some', turn: 10, meta }).length === 1, 'a swipe of the same reply keeps its combo');
ok(pickMeetings([cands[0]], { level: 'some', turn: 10 + MEET_REST, meta }).length === 1, 'and it comes back once rested');
ok(!pickMeetings(cands, { level: 'more', turn: 10, retired: ['a', 'b'] }).some(p => ['a', 'b'].includes(p.key)), 'a pairing she retired with the x never comes back');
ok(comboLevel('most') === 'most' && comboLevel('x') === 'more' && comboLevel(undefined) === 'more', 'Combos is Off, Some, More or Most, More by default');
ok(pickMeetings([c('m1', ['a'], ['q1', 'q2']), c('m2', ['b'], ['q3', 'q4']), c('m3', ['c'], ['q5', 'q6']), c('m4', ['d'], ['q7', 'q8'])], { level: 'most', turn: 10 }).length === 3, 'Most sends up to three, each a different theme');
ok(pickMeetings([c('weak', ['a'], ['w1', 'w2'], { strength: 1 }), c('strong', ['b'], ['w3', 'w4'], { strength: 3 })], { level: 'some', turn: 10 })[0]?.key === 'strong', 'what the moment woke most directly goes first');
ok(loudIn('anxious attachment', 'her anxious attachment shows') && !loudIn('anxious attachment', 'nothing here'), 'a half counts as loud only when its words are already there');
const para = meetPara5(two);
ok(para.length === 1 && para[0].startsWith(MEET_FRAME5) && !/\n|^- /m.test(para[0]), 'several go as one paragraph with the framing sentence, never a list', para);
ok(!/\bshould\b|\bmust\b|\bwill\b/.test(MEET_FRAME5), 'the frame gives no orders');

// Period lines: the licence lines go only when kept by hand; the jealousy-is-love line is gone; the gentleman is there.
const hand = PERIOD.filter(l => l.hand).map(l => l.id);
ok(['tyrant', 'wife_duty', 'committed', 'gaslight'].every(id => hand.includes(id)), 'lines that read as a licence go only when kept by hand', hand);
ok(!PERIOD.some(l => l.id === 'jealous'), 'the jealousy-means-love line is gone');
ok(PERIOD.some(l => l.id === 'never_hit') && PERIOD.some(l => l.id === 'pedestal'), 'the gentleman side of the era is there');
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
