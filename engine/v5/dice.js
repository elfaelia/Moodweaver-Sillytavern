// Moodweaver 5: the dice tray, the dice log and fallout. Pure.
//
// The tray. Before each reply the code rolls a few spare d20s ("draws") for anything uncertain the skill checks in the
// note don't already cover. Claude uses them in order, only if someone actually tries something uncertain, adds the
// skill's level, reads the result off the table in the same line, and says in the hidden line which it used (drew:).
// Unused draws are thrown away, so nothing has to happen to use them.
// The log. The draws and checks offered for a reply are kept on that reply (message.extra, per swipe), so the code can
// check what the hidden line says it did: the right die, the sum, and the result for that sum.
// Fallout. A check or draw that went very badly (or brilliantly) gets its consequence's shape rolled straight away: how
// big, how soon. It comes due later, by story hours or replies, whichever first, and goes out only while the scene
// allows it. The moment is Claude's; the fallout is the dice's. The specifics come from what the story set up.
import { d20 } from '../checks.js';

export const DRAWS = 3, DICE_KEY = 'moodweaver_dice';
export const spareDraws = (seed, k = DRAWS) => Array.from({ length: k }, (_, i) => d20(seed, `spare#${i}`));
// The result for a total against a bar (dc 12 by default, moved by the Dice dial): a 20 is always brilliant; a 1 is disaster only with no skill or a minus one (5.1.26).
export const RESULTS = ['disaster', 'poor', 'mixed', 'good', 'brilliant'];
// 5.1.26: with a skill above 0 the worst is poor (on a 1) and any other miss is mixed.
export function resultOf(roll, total, dc = 12) {
    if (roll === 20) return 'brilliant';
    // 5.1.30: a 1 with a plus skill is poor however high the skill (a +10 rolling 1 for 11 was graded a disaster).
    if (roll === 1) return total - roll > 0 ? 'poor' : 'disaster';
    if (total - roll > 0 && total < dc - 2) return 'mixed';
    return total >= dc + 8 ? 'brilliant' : total >= dc + 3 ? 'good' : total >= dc - 2 ? 'mixed' : total >= dc - 7 ? 'poor' : 'disaster';
}
const band = dc => `${dc + 8} or more brilliant, ${dc + 3} to ${dc + 7} good, ${dc - 2} to ${dc + 2} mixed, ${dc - 7} to ${dc - 3} poor, ${dc - 8} or less disaster`;
// her: the player's character's short name; herRolls: her "Roll for your character" switch; herShift: the Odds dial's
// tilt on her bar (her totals count this much lower).
export function trayLine(draws = [], { dc = 12, her = '', herRolls = true, herShift = 0 } = {}) {
    if (!draws.length) return '';
    const herPart = !her ? '' : herRolls
        ? ` For ${her}, a die decides how an attempt the player's message leaves open turns out, and the reply shows that outcome (a fumble, a slip, a clean success); what ${her} feels or chooses about it stays the player's${herShift ? `; count ${her}'s totals ${herShift} ${herShift > 0 ? 'lower' : 'higher'}` : ''}.`
        : ` Not for ${her}: how ${her}'s attempts go is the player's to write.`;
    return `Spare dice, only if someone tries something uncertain that no check in this note covers: ${draws.join(', ')}, used in that order. Die plus the skill's level (0 if none): ${band(dc)}; a 20 is brilliant whatever the total. With a skill above 0, a miss is at worst mixed, and a 1 is poor; with none or a minus, a 1 is disaster. A miss comes from what they lack and is sized to what they were trying. Unused dice are thrown away.${herPart}`;
}
// drew: [die] + [level] ([name], [what]) = [total] [result], split by ;.
export function drewOf(v) {
    return String(v ?? '').split(';').map(x => x.trim()).filter(Boolean).map(x => {
        const m = x.replace(/[\u2212\u2013]/g, '-').match(/^(\d{1,2})\s*(?:([+-])\s*(\d{1,2}))?\s*(?:\(([^)]{1,80})\))?\s*=\s*(-?\d{1,2})\s*([a-z]+)?/i); if (!m) return null;
        const level = m[2] ? Number(`${m[2]}${m[3]}`) : 0, [who = '', what = ''] = String(m[4] ?? '').split(',').map(s => s.trim());
        return { roll: Number(m[1]), level, who, what, total: Number(m[5]), result: RESULTS.includes(String(m[6] ?? '').toLowerCase()) ? m[6].toLowerCase() : '' };
    }).filter(Boolean).slice(0, DRAWS);
}
// Whether the scene has anything that could be an uncertain attempt; without it the tray isn't sent, so a quiet scene
// carries no dice that could read as a prompt to make something happen.
export const ATTEMPT = /\b(?:try|tries|tried|trying|attempt\w*|manage[sd]?|pick\w* (?:\w+ )?locks?|sneak\w*|steal\w*|stole|lie[sd]?\b|lying|convinc\w*|persuad\w*|talk (?:him|her|them|his|her|their) \w+|bluff\w*|climb\w*|fight\w*|fought|punch\w*|escape\w*|run(?:s|ning)? (?:for|from|away)|chase\w*|catch\w*|hid(?:e|es|ing)\b|fix(?:es|ed|ing)?\b|operat\w*|stitch\w*|surgery|driv(?:e|es|ing)\b|shoot\w*|aim\w*|forg(?:e|es|ed|ing)\b|hack\w*|break(?:s|ing)? (?:in|out|free)|slip\w* (?:free|out|away|past)|dodg\w*|balanc\w*|jump\w*|cheat\w*|gambl\w*|seduc\w*|charm\w*|threaten\w*|interrogat\w*)\b/i;
// Whether a used draw adds up: one of the dice offered for that reply (in order, if we know them), the sum right, and the
// result the table gives for that sum.
export function checkDraw(x, offered = null, dc = 12, i = 0) {
    const why = [];
    if (offered?.length && !offered.includes(x.roll)) why.push(`${x.roll} was not one of the dice (${offered.join(', ')})`);
    else if (offered?.length && offered[i] !== x.roll) why.push('used out of order');
    if (x.roll + x.level !== x.total) why.push(`${x.roll} ${x.level < 0 ? '-' : '+'} ${Math.abs(x.level)} is ${x.roll + x.level}, not ${x.total}`);
    const want = resultOf(x.roll, x.roll + x.level, dc);
    if (x.result && x.result !== want) why.push(`${x.roll + x.level} reads ${want}, not ${x.result}`);
    return { ok: !why.some(w => !/out of order/.test(w)), why, want };
}
// Check tiers (engine/checks.js) as the same five words.
export const TIER_RESULT = { botch: 'disaster', bad: 'poor', fail: 'mixed', pass: 'good', paid: 'mixed', great: 'good', crit: 'brilliant' };

// Fallout. h: a hash from the reply's key, so swipes roll their own and a reload rolls the same.
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; return (Math.imul(h, 2654435761) >>> 0); };
const SOON = [[2, 1], [4, 4], [8, 12], [15, 36]]; // [replies, story hours]
export function rollFallout(key, { result, who = '', what = '', pos = 0, hours = 0 }) {
    if (!['disaster', 'poor', 'brilliant'].includes(result)) return null;
    const h = hash(`${key}|${who}|${what}|fallout`), soon = SOON[h % SOON.length];
    // 5.1.26: a poor result has no fallout (it went wrong at the time, and that's it). A disaster comes to something
    // small or real, now and then serious; how big is still sized to what was tried (falloutLine says so).
    if (result === 'poor') return null;
    const size = result === 'brilliant' ? 'good' : (h % 10 < 4 ? 'small' : h % 10 < 9 ? 'real' : 'serious');
    return { who, what, result, size, from: pos, dueAt: pos + soon[0] * 2, dueH: hours + soon[1], until: pos + soon[0] * 2 + 8 };
}
export const falloutDue = (list = [], pos = 0, hours = 0) => list.filter(f => (pos >= f.dueAt || hours >= f.dueH) && pos <= Math.max(f.until, f.dueAt + 8) && !f.done);
const SIZE = { small: 'a small consequence', real: 'a real consequence', serious: 'a serious consequence', good: 'something good that comes of it' };
export function falloutLine(due = [], call = s => s) {
    const x = due[0]; if (!x) return '';
    const how = x.result === 'brilliant' ? 'went brilliantly' : x.result === 'poor' ? 'went badly' : 'went very badly';
    return `Fallout due: ${SIZE[x.size] ?? 'a consequence'} from earlier, when ${call(x.who)}'s try at ${x.what || 'something'} ${how}. If the scene allows, it can surface now or in the next few replies, in a shape the story has set up and no bigger than what was tried; never in the middle of a climax.`;
}
