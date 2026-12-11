import { bedOf, linesOf, landedOf, meantOf, momentOf, sideWords, stirredOf, stressWords, wantStepsOf, learnedOf, powerOf, usOf, storiesOf, proposalsOf, linksOf } from './report.js';
import { clamp } from './util.js';
import { metersOf } from './meters.js';
import { secretStep } from './secrets.js';
// The weave line. One hidden HTML comment at the end of each reply carries what the roleplay
// model noticed about its own character this turn, so feelings, needs, relationships, meters and
// memories all update from the reply it was already writing. No tool call, no extra request.
//   <!-- weave: moods desperate -10, relieved +20 | needs hunger low | toward obsessed +5 | friendship +1 | romance +2 | trust -3 | power +2 | thinks: stubborn, his | sparked: her defiance | remember: none -->
// Older chats wrote <!-- bond: \u2026 --> (1.33.0); both are read, and both are stripped from the prompt.
// 4.3.7 (audit): a line never runs across another comment's opening. A reply cut off inside its hidden line (token
// limit, Stop) leaves an opener with no closing -->; before, the next hidden line (Add the hidden line, or Continue
// writing a fresh one) was swallowed into it and read as garbage, and the cut-off opener stayed in what was sent
// back to Claude. Now that half line is never read (its last field may be cut short) and is always stripped.
const LINE = /<!--\s*(?:weave|bond)\b\s*:?((?:(?!<!--)[\s\S])*?)-->/i;
const LINES = /<!--\s*(?:weave|bond)\b\s*:?((?:(?!<!--)[\s\S])*?)-->/gi;
const LINE_ALL = /[ \t]*<!--\s*(?:weave|bond)\b\s*:?(?:(?!<!--)[\s\S])*?-->[ \t]*\n?/gi;
const LINE_CUT = /[ \t]*<!--\s*(?:weave|bond)\b(?:(?!-->|<!--)[\s\S])*(?=<!--|$)/gi;
export const hasWeave = text => typeof text === 'string' && LINE.test(text);
// 5.1.20: the hidden lines themselves, whole, in order (to put back what a Continue drops).
export const weaveComments = text => (String(text ?? '').match(LINE_ALL) ?? []).map(x => x.trim()).filter(Boolean);
export const stripWeave = text => String(text ?? '').replace(LINE_ALL, '').replace(LINE_CUT, '').replace(/\s+$/, '');
// Every weave line in a reply, in order. A continued reply can end up with two: the first
// reply's line and the continuation's. Both count, so nothing the first part changed is lost.
export const weaveLines = text => [...String(text ?? '').matchAll(LINES)].map(m => m[1].trim());

const NONE = /^(none|nothing|n\/?a|no change|no|-|\u2014|\[.*\])\.?$/i;
const num = v => { const x = String(v ?? '').replace(/[\u2212\u2013]/g, '-').match(/[+-]?\s*\d+/); return x ? Math.round(Number(x[0].replace(/\s/g, ''))) : 0; };
const unquote = s => String(s ?? '').trim().replace(/^["\u201c'\u2018]+|["\u201d'\u2019.]+$/g, '').trim();
// "she's mine to the bone" \u2192 "mine to the bone": the chips already read "Easterman thinks Lamb is\u2026".
const trait = s => unquote(s).replace(/^(?:(?:she|he|they|it|you)(?:['\u2019]s|['\u2019]re|\s+is|\s+are|\s+was)?|is|are)\s+/i, '').replace(/\s+/g, ' ').trim();
// Near-duplicates share a key: "stubborn", "Stubborn!", "so stubborn".
export const traitKey = s => trait(s).toLowerCase().replace(/^(so|very|really|too)\s+/, '').replace(/[^a-z0-9' ]/g, '').trim();
const list = (v, max, len) => NONE.test(String(v ?? '').trim()) ? [] : String(v ?? '').split(/[,;]/).map(unquote).filter(s => s && !NONE.test(s) && s.length <= len).slice(0, max);
// "desperate -10, Clingy / needy +5" \u2192 [{ name, delta }]. Entries without a number are skipped.
function changes(v, max = 5) {
    if (NONE.test(String(v ?? '').trim())) return [];
    return String(v ?? '').split(/[,;]/).map(part => {
        const m = part.trim().replace(/[\u2212\u2013]/g, '-').match(/^(.+?)\s*([+-]\s*\d+|\boff|\bgone)\s*(?:\(?\s*(?:at|about|over|toward|towards|of|for|with)\s+([^)]+?)\)?)?\s*$/i);
        if (!m) return null;
        // "afraid off" ends a feeling outright: the model only sees strength words, not numbers.
        // Who it's about: "angry +10 at his wife" or "angry at his wife +10".
        // Who it's about, after the number: "angry +10 at his wife". (Before the number, app/replies.js splits it
        // off only when the whole phrase isn't a feeling's name.)
        const nm = unquote(m[1].replace(/[\u2190-\u21ff\u27f6=>:]+\s*$/, ''));
        return { name: nm.toLowerCase(), raw: nm, delta: /off|gone/i.test(m[2]) ? -100 : clamp(num(m[2]), -40, 40), about: unquote(m[3] ?? '').slice(0, 40) };
    }).filter(x => x && x.name && x.delta).slice(0, max);
}
const NEED_WORDS = { critical: 10, low: 30, okay: 55, ok: 55, fine: 85, full: 95, met: 90 };
const NEED_NAMES = ['hunger', 'energy', 'bladder', 'hygiene', 'comfort', 'social', 'fun', 'health'];
// "hunger low, energy critical" \u2192 { hunger: 30, energy: 10 }. 1.39.0: "health -10" is a change, kept
// separately in deltas so older readers that only know levels never mistake it for one.
function needs(v, deltas = null) {
    const out = {};
    for (const part of NONE.test(String(v ?? '').trim()) ? [] : String(v ?? '').split(/[,;]/)) {
        const t = part.trim().toLowerCase().replace(/[\u2212\u2013]/g, '-');
        const d = t.match(/^([a-z]+)\s*:?\s*([+-])\s*(\d{1,3})\b/);
        if (d && NEED_NAMES.includes(d[1])) { if (deltas) deltas[d[1]] = clamp((deltas[d[1]] ?? 0) + Number(d[2] + d[3]), -100, 100); continue; }
        const m = t.match(/^([a-z]+)\s*:?\s*(critical|low|okay|ok|fine|full|met|\d{1,3})\b/);
        if (m && NEED_NAMES.includes(m[1])) out[m[1]] = /\d/.test(m[2]) ? clamp(Number(m[2]), 0, 100) : NEED_WORDS[m[2]];
    }
    return out;
}
const FACT_OFF_END = /\s*(?:\(\s*(?:off|gone|ended|over)\s*\)|\b(?:off|gone|ended|over|no more|no longer))\.?$/i, FACT_OFF_START = /^(?:off\s*:|no longer|not|no more|stopped being|isn'?t|is no longer|wasn'?t)\s+/i;
export const factStep = x => { const t = String(x ?? '').trim(); const off = FACT_OFF_END.test(t) || FACT_OFF_START.test(t); return { name: t.replace(FACT_OFF_END, '').replace(FACT_OFF_START, '').trim(), off }; };
// "get her to eat +, escape -, keep her safe done" \u2192 [{ text, status }]
const wantItems = v => list(v, 4, 80).map(s => {
    const m = s.replace(/[\u2212\u2013]/g, '-').match(/^(.+?)\s*(\+|-|\bdone\b|\bcame true\b|\bblocked\b|\bcloser\b)\s*$/i);
    if (!m) return { text: s, status: '+' };
    const k = m[2].toLowerCase();
    return { text: unquote(m[1]), status: k === '-' || k === 'blocked' ? '-' : k === '+' || k === 'closer' ? '+' : 'done' };
}).filter(w => w.text);
// "her defiance, her crying (off)" \u2192 [{ text, off }]
const sparks = v => list(v, 3, 60).map(s => ({ text: s.replace(/\s*\((?:off|turn-?off)\)\s*$/i, '').trim(), off: /\((?:off|turn-?off)\)\s*$/i.test(s) })).filter(s => s.text);
// "arousal +6, restraint -4, bold +5, tender +3, shame +4" or "release" \u2192 { a, s, b, t, x, h, release }.
// Tender counts as the opposite of rough.
const DESIRE_WORDS = [[/^(arousal|aroused|desire|horny)$/, 'a', 1], [/^(restraint|holding back|holding)$/, 's', 1], [/^(bold|boldness|forward)$/, 'b', 1],
    [/^(rough|roughness|cruel)$/, 't', 1], [/^(tender|gentle|soft)$/, 't', -1], [/^(fixation|fixated|fixed)$/, 'x', 1], [/^(shame|ashamed)$/, 'h', 1]];
function desireOf(v) {
    if (!v || NONE.test(String(v).trim())) return null;
    const t = String(v).toLowerCase().replace(/[\u2212\u2013]/g, '-'), out = { a: 0, s: 0, b: 0, t: 0, x: 0, h: 0, release: /(^|[,;]\s*)(release|released)\b/.test(t.trim()) };
    for (const part of t.split(/[,;]/)) {
        const m = part.trim().match(/^([a-z ]+?)?\s*:?\s*([+-]\s*\d{1,3})/); if (!m) continue;
        const word = (m[1] ?? 'arousal').trim() || 'arousal', hit = DESIRE_WORDS.find(([re]) => re.test(word)); if (!hit) continue;
        out[hit[1]] += hit[2] * clamp(Number(m[2].replace(/\s/g, '')), -50, 50);
    }
    return ['a', 's', 'b', 't', 'x', 'h'].some(k => out[k]) || out.release ? out : null;
}
// 1.87: the cast in the scene, "Mae: amused +10, in uniform; Joe: afraid off". Each person keeps one feeling
// (a name with a step or off) and one fact (a plain name, or a name with off); app/replies.js tells them apart.
function castOf(v) {
    if (!v || NONE.test(String(v).trim())) return [];
    return String(v).split(';').map(part => {
        const m = part.trim().match(/^([^:]{1,60}):\s*(.+)$/); if (!m) return null;
        const items = m[2].split(',').map(x => x.trim().replace(/[\u2212\u2013]/g, '-')).filter(x => x && !NONE.test(x)).slice(0, 3).map(x => {
            const c = x.match(/^(.+?)\s*([+-]\s*\d+|\boff|\bgone|\bended)\.?$/i);
            return c ? { name: unquote(c[1]).toLowerCase(), delta: /off|gone|ended/i.test(c[2]) ? -100 : clamp(num(c[2]), -40, 40) } : { name: unquote(x).toLowerCase(), delta: null };
        }).filter(x => x.name && x.name.length <= 50 && x.delta !== 0);
        return items.length ? { name: unquote(m[1]).slice(0, 60), items } : null;
    }).filter(Boolean).slice(0, 6);
}
// 4.1 readers. "[name]: [rest]" with the name optional (then it's the character's own).
const items = v => NONE.test(String(v ?? '').trim()) ? [] : String(v ?? '').split(';').map(x => x.trim()).filter(x => x && !NONE.test(x)).slice(0, 6);
const whoSplit = x => { const m = x.match(/^([^:"\u201c]{1,40}):\s*(.+)$/); return m ? { who: unquote(m[1]), rest: m[2].trim() } : { who: '', rest: x }; };
// "Lamb: hurt at Easterman / he hit the wall"
function unresolvedOf(v, withWhy) {
    return items(v).map(x => {
        const { who, rest } = whoSplit(x), [main, why = ''] = rest.split(/\s+\/\s+|\s+\u2014\s+|\s+-\s+(?=[a-z])/i);
        const m = main.match(/^(.+?)(?:\s+(?:at|toward|towards|with|about)\s+(.+))?$/i);
        return m ? { who, feeling: unquote(m[1]).toLowerCase().slice(0, 40), at: unquote(m[2] ?? '').slice(0, 40), ...(withWhy ? { why: unquote(why).slice(0, 80) } : {}) } : null;
    }).filter(x => x?.feeling);
}
// "Lamb: he gets rough when she asks about Thursday; Easterman: she always comes back broken"
const expectsOf = v => items(v).map(x => { const { who, rest } = whoSplit(x), mark = /\s*(?:\(broken\)|\/\s*broken)\.?$/i, broken = mark.test(rest); const text = unquote(rest.replace(mark, '')).slice(0, 100);
    return text ? { who, text, broken } : null; }).filter(Boolean).slice(0, 3);
// 4.0.6 beliefs: "Mae suspects Easterman is sleeping with Lamb (overheard); Easterman believes the letters are in his
// desk (wrong); Vic knows Lamb took the pass (told by Mae)". stance: knows, suspects, believes, denies, drops.
const STANCE = [[/^(?:explains away|explains it away|rationali[sz]es)$/i, 'denies'], [/^tells (?:himself|herself|themself|themselves)$/i, 'believes'], [/^(?:knows|learns|learned|found out|finds out|realises|realizes|sees|saw)$/i, 'knows'], [/^(?:suspects|wonders|doubts)$/i, 'suspects'],
    [/^(?:believes|thinks|is sure|assumes)$/i, 'believes'], [/^(?:denies|refuses to believe)$/i, 'denies'], [/^(?:no longer believes|stops believing|stopped believing|knows better)$/i, 'drops']];
const STANCE_RX = /^(.{1,40}?)\s+(explains away|explains it away|tells (?:himself|herself|themself|themselves)|rationali[sz]es|no longer believes|stops believing|stopped believing|knows better|refuses to believe|knows|learns|learned|found out|finds out|realises|realizes|sees|saw|suspects|wonders|doubts|believes|thinks|is sure|assumes|denies)\b\s*(?:that\s+|about\s+)?(.+)$/i;
// 4.4.0: the hidden line's catch-all, "other: [name]: [what changed]; ...", sorted into the structured records where
// it plainly belongs and kept as plain events otherwise. Returns { knows: 'raw;raw', things: 'raw;raw', rest: [{ who, text }] }.
const KNOW_RX = /^(.{1,40}?)\s+(knows|suspects|believes|denies|found out|worked out|learns|learned|realises|realizes)\b\s*(?:that\s+)?(.+)$/i;
const KNOW_VERB = /^(knows|suspects|believes|denies|found out|worked out|learns|learned|realises|realizes)\b\s*(?:that\s+)?(.+)$/i;
const PLACE_RX = /^(?:in|on|at|under|inside|behind|beside|with|by|into|onto|hidden|left|taken|gone|lost|broken|now in|now with)\b/i;
function otherOf(v) {
    const out = { knows: [], things: [], rest: [] };
    for (const x of items(v)) {
        const { who, rest } = whoSplit(x), body = unquote(rest), whole = who ? `${who} ${body}` : body;
        const own = who ? body.match(KNOW_VERB) : null, k = own ? [null, who, own[1], own[2]] : whole.match(KNOW_RX);
        if (k) { const stance = /suspects/i.test(k[2]) ? 'suspects' : /believes/i.test(k[2]) ? 'believes' : /denies/i.test(k[2]) ? 'denies' : 'knows'; out.knows.push(`${k[1]} ${stance} ${k[3]}`); continue; }
        if (who && PLACE_RX.test(body) && who.split(/\s+/).length <= 4) { out.things.push(`${who}: ${body}`); continue; }
        const text = body.slice(0, 120); if (text) out.rest.push({ who, text });
    }
    return { knows: out.knows.join('; '), things: out.things.join('; '), rest: out.rest.slice(0, 4) };
}
function beliefsOf(v) {
    return items(v).map(x => {
        const m = x.replace(/^[^:]{1,40}:\s*(?=\S+\s+(?:knows|suspects|believes|thinks|denies))/, '').match(STANCE_RX); if (!m) return null;
        const marks = [...m[3].matchAll(/\(([^)]*)\)/g)].map(p => p[1].trim()), claim = unquote(m[3].replace(/\([^)]*\)/g, '').trim().replace(/\.$/, '')).slice(0, 110);
        if (!claim) return null;
        const stance = STANCE.find(([rx]) => rx.test(m[2].trim()))?.[1] ?? 'believes', wrong = marks.some(t => /\b(?:wrong|false|mistaken|untrue)\b/i.test(t));
        const told = marks.map(t => t.match(/^(?:told by|from|heard from|via)\s+(.{1,40})$/i)).find(Boolean);
        const how = told ? 'told' : marks.map(t => (t.toLowerCase().match(/\b(saw|overheard|heard|found|worked (?:it )?out|guessed|read|rumou?r)\b/) ?? [])[1]).find(Boolean) ?? '';
        // 4.4.0: explaining it away and telling oneself a story (rationalising), and evidence that cuts against it.
        const excuse = /^(?:explains|rationali)/i.test(m[2].trim()) ? 'explains it away' : /^tells /i.test(m[2].trim()) ? 'tells themself' : '';
        const against = marks.map(t => t.match(/^(?:against|but|despite)[:\s]+(.{2,60})$/i)).find(Boolean);
        return { who: unquote(m[1]), stance, claim, wrong, how: excuse || how.replace(/^worked it out$/, 'worked out').replace(/^rumou?r$/, 'rumour'), from: told ? unquote(told[1]) : '', ...(against ? { against: unquote(against[1]) } : {}) };
    }).filter(Boolean).slice(0, 4);
}
// 4.2.0 things: "the ward pass: in Lamb's coat pocket (hidden); his letter: torn up (destroyed)". Where it is now (or
// with whom), and its state when that changed. Only objects that matter; the note tracks where each one was left.
export const THING_STATES = /\b(hidden|lost|broken|destroyed|burnt|burned|torn|empty|used up|spent|missing|stolen|found|given|returned|locked|unlocked|loaded|unloaded|opened|sealed|smashed|ruined|gone)\b/i;
function thingsOf(v) {
    return items(v).map(x => {
        const m = x.match(/^(.{2,50}?)\s*(?::|\u2014|-{1,2}|=)\s*(.+)$/); if (!m) return null;
        const name = unquote(m[1]).replace(/^(?:the|a|an)\s+/i, '').toLowerCase().slice(0, 40), marks = [...m[2].matchAll(/\(([^)]*)\)/g)].map(p => p[1].trim().toLowerCase());
        let where = unquote(m[2].replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.$/, '')).slice(0, 80);
        let state = marks.find(t => t && t.length <= 30) ?? '';
        // "destroyed" or "lost" given as where is the state; it has no place any more.
        if (!state && THING_STATES.test(where) && where.split(' ').length <= 3) { state = where.toLowerCase(); where = ''; }
        return name && (where || state) ? { name, where, state } : null;
    }).filter(Boolean).slice(0, 3);
}
// "Easterman to Dr Hale: charming, deferential"
function facesOf(v) {
    return items(v).map(x => {
        const m = x.match(/^(.{1,40}?)\s+to\s+(.{1,40}?):\s*(.+)$/i) ?? x.match(/^()to\s+(.{1,40}?):\s*(.+)$/i); if (!m) return null;
        return { who: unquote(m[1]), to: unquote(m[2]), shows: m[3].split(',').map(unquote).filter(Boolean).slice(0, 2).map(s => s.toLowerCase().slice(0, 30)) };
    }).filter(x => x?.to && x.shows.length);
}
// "Easterman: keep the marriage +2 (against keeping Lamb)"
function motivesOf(v) {
    return items(v).map(x => {
        const { who, rest } = whoSplit(x), against = [...rest.matchAll(/\(\s*against\s+([^)]+)\)/gi)].map(m => unquote(m[1]).slice(0, 60));
        const body = rest.replace(/\(\s*against\s+[^)]+\)/gi, '').replace(/[\u2212\u2013]/g, '-').trim(), m = body.match(/^(.+?)\s*\+\s*([1-3])\s*$/);
        const label = unquote(m ? m[1] : body).slice(0, 60);
        return label ? { who, label, strength: m ? 30 + 20 * Number(m[2]) : 50, against } : null;
    }).filter(Boolean);
}
// 'Easterman: "I'm the one who keeps this together"'
const selfOf = v => items(v).map(x => { const { who, rest } = whoSplit(x); const text = unquote(rest).slice(0, 140); return text ? { who, text } : null; }).filter(Boolean).slice(0, 2);
// "Easterman: goes quiet when cornered likely"
const patternsOf = v => items(v).map(x => { const { who, rest } = whoSplit(x), m = rest.match(/^(.+?)\s*\(?\b(likely|possible|possibly)\)?\.?$/i); const text = unquote(m ? m[1] : rest).slice(0, 90);
    return text ? { who, text, sure: m && /likely/i.test(m[2]) ? 'likely' : 'possible' } : null; }).filter(Boolean).slice(0, 2);
import { readSides } from './sides.js';
import { handledOf } from './repertoire.js';
import { staysOf } from './freedom.js';
import { readStrings } from './strings.js';
import { readWeb } from './web.js';
import { readClockTicks } from './clocks.js';
import { drewOf } from './v5/dice.js';
const FIELDS = /^(moods?|feelings|needs|toward|friendship|romance|trust|control|power|pull|feels|thinks|sparked|sparks|remember|wants|goals|fears|pressed|new\s+wants?|you|seems|facts|stress|secrets|crimes?|evidence|desire|meters|used|skills|dynamic|noticed|cast|arc|sides|strings?|clocks?|planted|paid|web|unresolved|resolved|faces?|motives?|self|patterns?|offscreen|expects|expectations?|knows|beliefs?|already|things?|objects?|handled|stays|other|else|did|moment|meant|landed|stirred|want|learned|us|story|propose|links?|lines?|bed|drew|draws?)\b\s*:?\s*([\s\S]*)$/i;
// Fields are split on "|" and read by name, so a missing field or a different order still works.
function readLine(body) {
    const f = {};
    for (const part of body.split('|')) {
        const x = part.trim().match(FIELDS); if (!x) continue;
        const key = x[1].toLowerCase().replace(/^(mood|feelings)$/, 'moods').replace(/^sparks$/, 'sparked').replace(/^goals$/, 'wants').replace(/^new\s+wants?$/, 'newwant').replace(/^skills$/, 'used').replace(/^string$/, 'strings').replace(/^clocks$/, 'clock').replace(/^face$/, 'faces').replace(/^motive$/, 'motives').replace(/^pattern$/, 'patterns').replace(/^expectations?$/, 'expects').replace(/^beliefs?$/, 'knows').replace(/^(?:thing|objects?)$/, 'things').replace(/^lines$/, 'line');
        f[key] ??= x[2].trim();
    }
    const remember = unquote(f.remember ?? '');
    // "toward" without numbers ("devoted, wary") is read like the old "feels" words.
    const toward = changes(f.toward, 3), feels = list(f.feels, 3, 40), deltas = {};
    if (!toward.length && f.toward && !feels.length) feels.push(...list(f.toward, 3, 40));
    return {
        f: clamp(num(f.friendship), -25, 25), r: clamp(num(f.romance), -25, 25), t: clamp(num(f.trust), -25, 25), p: clamp(num(f.power), -25, 25),
        // The story's own name for the dynamic, only when it shifted.
        dynamic: NONE.test(unquote(f.dynamic ?? '')) ? '' : unquote(f.dynamic ?? '').replace(/\s*\(.*$/, '').slice(0, 40),
        hasTrust: 'trust' in f, hasPower: 'control' in f || 'power' in f, pRaw: f.control ?? f.power ?? '', lRaw: f.pull ?? '',
        moods: changes(f.moods, 14), hasMoods: 'moods' in f, needs: needs(f.needs, deltas), needDeltas: deltas, toward, feels,
        wants: wantItems(f.wants), fears: list(f.fears, 3, 80), pressed: list(f.pressed, 3, 80),
        newWant: NONE.test(unquote(f.newwant ?? '')) ? '' : unquote(f.newwant ?? '').slice(0, 100),
        desire: desireOf(f.desire), meters: metersOf(f.meters), used: list(f.used, 6, 50),
        seems: 'seems' in f ? (NONE.test(String(f.seems).trim()) ? [] : list(f.seems, 3, 30)) : null,
        // 1.79: stress this reply, "+10" or "-5" (engine/stress.js).
        stress: (() => { const w = stressWords(f.stress); if (w) return w; const m = String(f.stress ?? '').replace(/[\u2212\u2013]/g, '-').match(/([+-]?)\s*(\d{1,2})/); return m ? Math.max(-20, Math.min(20, Number((m[1] || '+') + m[2]))) : 0; })(),
        // 2.0.3: "coped" (they used their own way of coping) and "chose" (restraint they chose for a reason).
        coped: String(f.stress ?? '').match(/\bcoped\b\s*([a-z ]{0,30})/i)?.[0] ?? '', chose: /\bchose\b/i.test(String(f.stress ?? '')), cleared: [...String(f.stress ?? '').matchAll(/\bcleared\s+(afraid|angry|guilty|hopeless|insecure)\b/gi)].map(m => m[1].toLowerCase()),
        // 2.0.65: "harmful" (the way was turned on someone) and "further" (it went further or somewhere new).
        harm: /\bcoped\b[^|]*\b(?:harmful|harmfully|badly)\b/i.test(String(f.stress ?? '')), further: /\bcoped\b[^|]*\b(?:further|new)\b/i.test(String(f.stress ?? '')),
        // 1.79: secrets that moved this reply ("affair suspected, debts known"), engine/secrets.js.
        secrets: list(f.secrets, 4, 80).map(secretStep).filter(Boolean),
        // 2.0.64: crimes committed or moved this reply, raw (engine/crimes.js parses them).
        evidence: NONE.test(String(f.evidence ?? '').trim()) ? [] : String(f.evidence ?? '').split(';').map(s => s.trim()).filter(s => s && !NONE.test(s)).slice(0, 3).map(s => s.slice(0, 160)),
        crimes: NONE.test(String(f.crimes ?? f.crime ?? '').trim()) ? [] : String(f.crimes ?? f.crime ?? '').split(';').map(s => s.trim()).filter(s => s && !NONE.test(s)).slice(0, 3).map(s => s.slice(0, 160)),
        // 1.78: facts about the character the story made or ended this reply ("fired, in uniform, engaged off").
        // 5.1.32: also "no longer hungry", "not wet", "hungry (off)", "off: hungry" (these used to turn the fact ON).
        facts: NONE.test(String(f.facts ?? '').trim()) ? [] : list(f.facts, 8, 60).map(factStep).filter(x => x.name),
        you: 'you' in f ? (NONE.test(String(f.you).trim()) || /^(healed|fine|nothing|unhurt)\.?$/i.test(String(f.you).trim()) ? [] : list(f.you, 12, 60)) : null,
        cast: castOf(f.cast),
        // 3.0: each one's side toward the other (engine/sides.js), raw: "Damien desire +2; Ellie fear +3".
        sides: readSides(sideWords(f.sides)),
        // 3.1: holds gained or spent (engine/strings.js), clock ticks (engine/clocks.js), and Chekhov's shelf.
        strings: NONE.test(String(f.strings ?? '').trim()) ? [] : readStrings(f.strings),
        clock: NONE.test(String(f.clock ?? '').trim()) ? [] : readClockTicks(f.clock),
        planted: NONE.test(String(f.planted ?? '').trim()) ? [] : list(f.planted, 2, 60),
        paid: NONE.test(String(f.paid ?? '').trim()) ? [] : list(f.paid, 2, 60),
        // 3.2: the web between everyone (engine/web.js): "Jake wants Ellie +3; Mara suspects Damien".
        web: NONE.test(String(f.web ?? '').trim()) ? [] : readWeb(f.web),
        thinks: list(f.thinks, 3, 60).map(trait).filter(t => t && t.split(' ').length <= 4),
        sparked: sparks(f.sparked), noticed: list(f.noticed, 3, 60),
        remember: !remember || NONE.test(remember) ? '' : remember.slice(0, 160),
        // 2.0 arcs (engine/arcs.js): next, away, or the name of one the story has begun.
        arc: NONE.test(unquote(f.arc ?? '')) ? '' : unquote(f.arc ?? '').slice(0, 40),
        // 4.1: people in depth (app/model.js). Each is a list split by ;, read leniently, and nothing breaks without them.
        unresolved: unresolvedOf(f.unresolved, true), resolved: unresolvedOf(f.resolved, false),
        expects: expectsOf(f.expects), faces: facesOf(f.faces), motives: motivesOf(f.motives), self: selfOf(f.self), readings: patternsOf(f.patterns),
        knows: [...beliefsOf(f.knows), ...beliefsOf(otherOf(f.other ?? f.else).knows)], things: [...thingsOf(f.things), ...thingsOf(otherOf(f.other ?? f.else).things)],
        // 4.4.0: the catch-all. Items that read as who-knows-what or a thing's whereabouts go to those records; the rest
        // are kept as they are, as story events of their own.
        other: otherOf(f.other ?? f.else).rest,
        // 4.6.0: how someone dealt with a feeling this reply (engine/repertoire.js), "[name]: [what they felt] -> [what they did]".
        handled: handledOf(items(f.handled).map(whoSplit)),
        // 4.7.0: what keeps someone with the other (engine/freedom.js), "[name]: [what keeps them] / [chose it, no choice or both] / [could leave, can't, thinks they can't...]".
        stays: staysOf(items(f.stays).map(whoSplit)),
        // 4.1.1: where the two of them stand as the chat opens, read by the first reply from the intro (app/replies.js).
        already: NONE.test(unquote(f.already ?? '')) ? '' : unquote(f.already ?? '').slice(0, 200),
        offscreen: NONE.test(String(f.offscreen ?? '').trim()) ? [] : String(f.offscreen ?? '').split(';').map(unquote).filter(x => x && !NONE.test(x)).slice(0, 2).map(x => x.slice(0, 120)),
        // 4.11.0 (New note test): moves that escalate or explain again ("a new rule about lights-out; explained the programme again").
        did: NONE.test(String(f.did ?? '').trim()) ? [] : String(f.did ?? '').split(';').map(unquote).filter(x => x && !NONE.test(x)).slice(0, 4).map(x => x.slice(0, 90)),
        // 5.0 the report (engine/report.js): what happened and how it was taken, in words.
        v5: 'moment' in f || 'landed' in f, moment: momentOf(f.moment), meant: meantOf(f.meant), landed: landedOf(f.landed), stirred: stirredOf(f.stirred), wantSteps: wantStepsOf(f.want), lines: linesOf(f.line), bed: bedOf(f.bed),
        // 5 (all-in-one): what experience taught, power by kind, what the two of them have, how each sees it, a proposed name.
        imprints: learnedOf(f.learned), power5: powerOf(f.control ?? f.power), us: usOf(f.us), stories: storiesOf(f.story), proposals: proposalsOf(f.propose), links: linksOf(f.links ?? f.link), draws: drewOf(f.drew ?? f.draws ?? f.draw),
    };
}
// Every line in the reply is read and merged: meters add up, lists join, the newest need and memory win.
export function parseWeave(mes) {
    const parts = weaveLines(mes).map(readLine); if (!parts.length) return null;
    if (parts.length === 1) return parts[0];
    const out = parts[0];
    for (const x of parts.slice(1)) {
        for (const k of ['f', 'r', 't', 'p']) out[k] = clamp(out[k] + x[k], -25, 25);
        if (x.dynamic) out.dynamic = x.dynamic;
        out.hasTrust ||= x.hasTrust; out.hasPower ||= x.hasPower; out.hasMoods ||= x.hasMoods;
        out.pRaw = [out.pRaw, x.pRaw].filter(Boolean).join(' ; '); out.lRaw = [out.lRaw, x.lRaw].filter(Boolean).join(' ; ');
        out.moods = [...out.moods, ...x.moods].slice(0, 20); out.toward = [...out.toward, ...x.toward].slice(0, 6);
        out.feels = [...out.feels, ...x.feels].slice(0, 6); out.needs = { ...out.needs, ...x.needs };
        out.thinks = [...out.thinks, ...x.thinks].slice(0, 6); out.sparked = [...out.sparked, ...x.sparked].slice(0, 6); out.noticed = [...out.noticed, ...x.noticed].slice(0, 4);
        if (x.remember) out.remember = x.remember;
        if (x.already && !out.already) out.already = x.already;
        for (const [k, d] of Object.entries(x.needDeltas ?? {})) out.needDeltas[k] = clamp((out.needDeltas[k] ?? 0) + d, -100, 100);
        out.wants = [...out.wants, ...x.wants].slice(0, 8); out.fears = [...out.fears, ...x.fears].slice(0, 6); out.pressed = [...out.pressed, ...x.pressed].slice(0, 6);
        if (x.newWant) out.newWant = x.newWant;
        out.used = [...(out.used ?? []), ...(x.used ?? [])].slice(0, 8);
        if (x.meters) { out.meters ??= {}; for (const [k, d] of Object.entries(x.meters)) out.meters[k] = (out.meters[k] ?? 0) + d; }
        if (x.desire) out.desire = out.desire ? { ...Object.fromEntries(['a', 's', 'b', 't', 'x', 'h'].map(k => [k, (out.desire[k] ?? 0) + (x.desire[k] ?? 0)])), release: out.desire.release || x.desire.release } : x.desire;
        out.facts = [...(out.facts ?? []), ...(x.facts ?? [])].slice(0, 8);
        out.secrets = [...(out.secrets ?? []), ...(x.secrets ?? [])].slice(0, 6);
        out.crimes = [...(out.crimes ?? []), ...(x.crimes ?? [])].slice(0, 4);
        for (const k of ['sides', 'strings', 'clock', 'planted', 'paid', 'web']) out[k] = [...(out[k] ?? []), ...(x[k] ?? [])].slice(0, 6);
        out.stress = Math.max(-20, Math.min(20, (out.stress ?? 0) + (x.stress ?? 0))); out.coped = out.coped || x.coped || ''; out.chose = Boolean(out.chose || x.chose); out.cleared = [...new Set([...(out.cleared ?? []), ...(x.cleared ?? [])])]; out.harm = Boolean(out.harm || x.harm); out.further = Boolean(out.further || x.further);
        out.cast = [...(out.cast ?? []), ...(x.cast ?? [])].slice(0, 8);
        if (x.you) out.you = x.you;
        if (x.seems) out.seems = x.seems;
        if (x.arc) out.arc = x.arc;
        if (x.moment) out.moment = out.moment ? `${out.moment} ${x.moment}`.slice(0, 400) : x.moment;
        for (const k of ['meant', 'landed', 'stirred', 'wantSteps', 'lines', 'bed', 'imprints', 'power5', 'us', 'stories', 'proposals', 'links', 'draws']) out[k] = [...(out[k] ?? []), ...(x[k] ?? [])].slice(0, 10);
        for (const k of ['expects', 'unresolved', 'resolved', 'faces', 'motives', 'self', 'readings', 'offscreen', 'knows', 'things', 'handled', 'stays', 'other', 'did']) out[k] = [...(out[k] ?? []), ...(x[k] ?? [])].slice(0, 8);
    }
    return out;
}

// Power names who gained it ("power Lamb +3"), so the direction can't be read backwards.
// A bare signed number from older lines still works: + toward the character, - toward the player.
export function powerChange(raw, charName = '', userName = '') {
    // Two weave lines in one reply arrive joined by " ; ", and each part counts.
    const parts = String(raw ?? '').split(';').map(s => s.trim()).filter(Boolean);
    if (parts.length > 1) return clamp(parts.reduce((sum, part) => sum + powerChange(part, charName, userName), 0), -25, 25);
    const text = String(raw ?? '').toLowerCase(), size = Math.abs(num(text));
    const names = name => String(name).toLowerCase().split(/\s+/).filter(w => w.length > 2 && !['doctor', 'the', 'mr', 'mrs', 'miss', 'mother', 'father'].includes(w));
    const has = name => names(name).some(w => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text));
    if (!size || /\b(even|none|steady|no change)\b/.test(text) && !/\d/.test(text)) return 0;
    if (has(userName) && !has(charName)) return -clamp(size, 0, 25);
    if (has(charName)) return clamp(size, 0, 25);
    return clamp(num(text), -25, 25);
}

// What the line asks for. Opus 5.5 follows a filled-in example more reliably than a template of
// brackets, and it follows instructions literally, so unchanged fields are left out instead of being
// asked for every reply (which invites small invented changes). Values only, never reasons: asking a
// thinking model to write its reasoning into the reply can be refused.
// opts: { n, u, bond, extra (trust & power), moods (feelings, needs, relationship), remember }
const desireNames = d => { const names = [d.b !== false && 'bold', d.t !== false && 'rough or tender', d.x !== false && 'fixation', d.h !== false && 'shame', d.s !== false && 'restraint'].filter(Boolean);
    return names.length ? `, and any of ${names.join(', ')} that moved` : ''; };
// Step sizes follow the chat's pace, so long scenes drift and short ones turn.
const SIZES = {
    slow: { range: 5, ordinary: '1', turn: '3 to 5', step: 1 },
    steady: { range: 10, ordinary: '1 to 3', turn: 'more', step: 3 },
    quick: { range: 20, ordinary: '3 to 6', turn: '10 to 20', step: 6 },
    volatile: { range: 25, ordinary: '5 to 10', turn: '15 to 25', step: 10 },
};
// dynamic: { now, pool } when the story names the dynamic. pace: the chat's pace (bond.js PACE).
// 3.0: the two sides (engine/sides.js). The player's side moves only from what the player wrote; with "I steer" it isn't asked for.
const sidesAsk = (n, u, size, mode = 'auto') => `sides: how ${n}'s feelings toward ${u}${mode === 'steer' ? '' : ` and ${u}'s toward ${n}`} moved this reply, each as the name then dials, people split by ;. Dials: desire (the body), attach (the heart, needing them), regard, trust, fear. -${size.range} to +${size.range}, ${size.ordinary} usually, ${size.turn} for turning points, scored on this reply alone. After each step, its reason in a few words from this reply's own events, in brackets, no ; inside: trust -6 (he lied about Thursday). If what someone meant and how it landed differ, give both: fear +4 (meant to calm her, it frightened her). A reason that stays open until something settles it gets [until what would settle it]; one that holds gets [lasting]; one that changes them for good gets [formative]; one that ends an earlier open reason gets [resolved], [forgiven] (closed, though trust may not come back the same) or [accepted], with that reason's words in its own reason; one that only eases it for now gets [eased], one that pushes it down without ending it [buried]; a passing one needs no mark. When the same kind of thing happens again for real, say again in the reason (lied again). Reasons in the notes are history, never this reply's.${mode === 'steer' ? '' : ` ${u}'s side only from what the player wrote.`}`;
const TIER_NAME = { crimes: 'crimes and evidence', skills: 'used', strings: 'strings', clocks: 'clock', shelf: 'planted', things: 'things' };
function weavePromptBase({ did = false, people = false, web = false, strings = false, clocks = null, shelf = false, sides = 'auto', n, u, bond = true, extra = true, moods = true, feelings = true, moodPace = null, moodNames = null, remember = true, wants = false, fears = false, buttons = false, suggest = false, you = false, stress = false, secrets = null, crimes = null, desire = false, meters = [], skills = false, pace = 'steady', dynamic = null, notice = false, settle = null, split = false, cast = [], castOn = false, arc = null, now = null, already = null, things = false }) {
    const size = SIZES[pace] ?? SIZES.steady, mp = moodPace ?? { step: 20, ordinary: '5 to 10' };
    if (!bond && !moods && !remember) return [];
    // 2.0 brief: the shape uses [brackets] where words go and the fields say what they hold, with no sample words,
    // since Opus repeats any it's given. The line Moodweaver reads is unchanged.
    const example = [
        ...(moods ? [...(feelings ? ['moods [feeling] +10, [feeling] off'] : []), 'needs [need] low'] : []),
        ...(bond ? [`sides ${n} [dial] +2; ${u} [dial] -1`, ...(extra ? [`control ${n} +1`] : []), 'sparked: [name]'] : []),
        ...(remember ? ['remember: [one line]'] : []),
    ];
    // split: the format is the same every reply and goes near the top to be cached; the step sizes (which follow
    // hunger and tiredness), the feelings that have run high and the current dynamic come late, in live.
    const steps = `${mp.ordinary} usually, up to ${mp.step} for big moments`;
    const live = split ? [`Hidden line this reply: mood steps ${steps}.${dynamic ? (dynamic.now ? ` The dynamic is ${dynamic.now}: name a new one only if it's no longer that` : ' No dynamic is set between them yet: name the one there is') + `${dynamic.pool?.length ? `, from: ${dynamic.pool.join(', ')}${dynamic.fits ? ' (the ones that fit now; any other in two or three words)' : ''}` : ', in two or three words'}.` : ''}`] : [];
    const settledText = settle?.length ? ` These have run high for many replies, so lower them unless this reply truly renews them: ${settle.join(', ')}.` : '';
    // 3.14: with the split note everything that moves reply to reply (long-running feelings, the stress conditions, the
    // secrets the player's message touches, who's in the scene) goes in the fresh part, so the cached guide stays the same.
    const settled = split ? '' : settledText;
    if (split && settledText) live.push(`Feelings:${settledText}`);
    const secretAsk = split ? 'Name it by a few of its own words; the notes name any the player\'s message touches.' : secrets;
    if (split && secrets && secrets.startsWith('Secrets:')) live.push(`For the secrets field: ${secrets}`);
    if (split && stress?.conds?.length) live.push(`Stress conditions ${n} has now: ${stress.conds.join(', ')}.`);
    const castNames = split ? [] : cast;
    if (split && cast.length) live.push(`Side characters in the scene now: ${cast.join(', ')}.`);
    // 4.1.1: only on the first reply or two of a new chat, until one says it: where they already stand, read by the
    // story itself from the intro (keyword matching missed an affair the intro showed but never named).
    const alreadyAsk = already ? `already: where ${n} and ${u} stand as this chat opens, read from the intro messages first, then the card, persona and lorebook, as one of: ${already}. Pick what the intro shows them to be, even where nobody names it. Then ; and in a few words how ${u} feels about ${n}.` : '';
    if (split && alreadyAsk) live.push(`This chat has just started, so the hidden line also needs: ${alreadyAsk}`);
    const lines = [
        `End every reply with a hidden line for Moodweaver, holding only what changed for ${n} this reply, or <!-- weave: none -->:`,
        `<!-- weave: ${example.join(' | ')} -->`,
        ...(moods ? [...(feelings ? [`moods: up to twelve of ${n}'s feelings that rose, fell or ended, of any kind, named the way ${n} would feel them, ${split ? 'at the step sizes given before the reply' : steps}, off when gone, with "at [name]" after the step when one isn't about ${u}.${moodNames?.length ? ` Only these: ${moodNames.join(', ')}.` : ''}${settled}`] : []),
            `needs: hunger, energy, bladder, hygiene, comfort, social, fun or health as critical, low, okay or fine, or a change, only when this reply shows it go unmet or get met (eats: hunger fine; a nap: energy okay; a game: fun fine).`,
            `facts: what started or stopped being true of ${n}: lasting things, passing states (hungry, wet, cold, in pain, undressed, tied up, armed), and anything ${n} drank, smoked or took this reply, by its plain name; the name then off when this reply ends one (ate: hungry off; dried: wet off; untied: restrained off).`,
            ...(secrets ? [`secrets: only when it happens: a secret that starts this reply (something someone now hides from others), as new [whose]: [what, in a few words]; or one that moved, as suspected, known, out, used or over (no longer kept). ${secretAsk}`] : []),
            ...(crimes ? [`crimes: only for a crime ${n} commits this reply, as kind and what / who would come looking for the victim (nobody, someone or many, by who would miss them) / loose ends (clean, loose or evidence) / ${u}: unaware, suspects, knows or helped.${crimes === true && !split ? '' : ` Or a listed one${split ? ' (the notes list them)' : ''} with suspected, known or caught, once the story plainly shows it.`} Two go with ; between.${crimes === true || split ? '' : ` ${crimes}`}`] : []),
            ...(crimes ? [`evidence: only when this reply leaves, moves or gets rid of evidence of a crime (photos, a weapon, a keepsake, remains, papers, tools, traces), or ${u} finds or takes some, as left, found, taken, moved, destroyed or police and what it is / where; add "${n} knows" when ${n} works out ${u} found it; visited when ${n} goes back to a keepsake.`] : []),
            ...(stress ? [`stress: +2 to +4 for everyday friction, +5 to +20 for real strain or for acting against what ${n} believes, wants or feels about someone (the dynamic included); a minus for release or comfort.${split ? ` Add cleared and the condition when ${n} does what clears one of the stress conditions the notes list.` : stress.conds?.length ? ` Add cleared and the condition (${stress.conds.join(', ')}) when ${n} does what clears it.` : ''} Add chose for restraint ${n} chose for a reason ${n} believes in; coped and the way when ${n} leans on one of ${n}'s own ways through strain, not everyday habit${stress.copes?.length ? ` (${stress.copes.join(', ')})` : ''}${stress.slip ? '; harmful when it was turned on someone without their say, to control them or in anger' : ''}${stress.escalate ? '; further when it went further than before or somewhere new' : ''}.${stress.easy?.length ? ` No strain for ${n}: ${stress.easy.join('; ')}.` : ''}`] : []),
            bond ? `toward: a lasting stance of ${n}'s toward ${u} that moved, -30 to +30; desire, attachment, regard, trust and fear go in sides instead.`
                : `toward: how ${n}'s stance toward ${u} moved, -30 to +30.`] : []),
        ...(bond ? [sidesAsk(n, u, size, sides),
            ...(extra ? [`control: who gained real power, as ${n} +3 or ${u} +3, up to ${size.range}; pull: who gained emotional hold, the same way.`] : []),
            ...(dynamic ? [split ? 'dynamic: only if it has changed (see before the reply).' : `dynamic: ${dynamic.now ? `only if it's no longer ${dynamic.now}, what it is now` : 'what it is between them now'}${dynamic.pool?.length ? `, from: ${dynamic.pool.join(', ')}${dynamic.fits ? ' (the ones that fit now; any other in two or three words)' : ''}` : ' in two or three words'}.`] : []),
            `thinks: a plain word or two for the kind of person ${n} takes ${u} to be.`,
            `sparked: ${n}'s turn-ons, turn-offs or bedroom traits this reply touched, (off) for a turn-off.`,
            ...(notice ? [`noticed: ${u}'s turn-ons or turn-offs ${n} picked up from how ${u} reacted.`] : [])] : []),
        ...(wants || fears || buttons || suggest ? [`${[wants ? 'wants: one this reply moved (+, -, done)' : '', fears ? 'fears: one the scene came near' : '', buttons ? 'pressed: a hot button that went off' : '', suggest ? 'new want: one they clearly started wanting' : ''].filter(Boolean).join('; ')}, in ${n}'s wording from these notes.`] : []),
        ...(meters.length ? [`meters: any of ${meters.join(', ')} that moved toward ${u} (only what ${n} feels toward ${u}, never feelings about anyone else), -${size.range} to +${size.range}, ${size.ordinary} usually, ${size.turn} for turning points${meters.some(m => ['respect', 'pedestal'].includes(m)) ? '; respect and pedestal can go below zero' : ''}${meters.includes('mutual') ? '; mutual is how sure they are it\'s returned' : ''}${meters.includes('volatility') ? '; volatility falls once a blow-up has happened and the air clears' : ''}. Quiet signs count as much as loud ones.`] : []),
        ...(desire ? [`desire: how this reply moved ${n}'s arousal toward ${u} (arousal +${size.step}, at most +${size.range})${desireNames(desire)}; release only if ${n} ${n === u ? '' : 'personally '}climaxed. ${u} climaxing isn't ${n}'s release and usually raises ${n}'s arousal.`] : []),
        ...(you ? [`you: everything currently true of ${u} because of the story (body, clothes, substances, restraints, status), the full list, leaving out what this reply or the player's message ended (eaten, dried off, dressed, untied), or none.`,
            `seems: up to three feelings ${u} shows in what the player wrote, or none.`] : []),
        ...(split ? (castOn ? [`cast: for the side characters in the scene (the notes name them) who changed this reply: name, one feeling with a step or off, and/or one lasting fact, people split by ; as [name]: [feeling] +10, [fact].`] : []) : cast.length ? [`cast: for ${castNames.join(', ')} while in the scene and changed this reply: name, one feeling with a step or off, and/or one lasting fact, people split by ; as [name]: [feeling] +10, [fact].`] : []),
        // 2.0.31: by meaning and by person, so a skill shown in speech counts (a guilt trip is manipulation even unnamed).
        ...(skills ? [`used: skills someone used or was tested on in this reply or in ${u}'s last message, judged by what they did and what they said, each as their name: skill.`] : []),
        ...(alreadyAsk && !split ? [alreadyAsk] : []),
        ...(remember ? [`remember: a turning point between them, in one line, only when one really happens: something that changes what they are to each other (a confession, a betrayal, a first kiss, a line crossed), never a good turn, a permission or an everyday kindness.`] : []),
        // 4.1: people in depth. Each only when this reply's own prose shows it; the notes are background, not news.
        ...(people ? [`unresolved: a feeling this reply left unresolved for someone, that stays until something deals with it (owning it, the truth coming out, getting even), as [name]: [feeling] at [name] / [why, a few words]; resolved: one an earlier reply left that this reply dealt with, as [name]: [feeling] at [name].`,
            `face: when someone shows one face to one person and another to someone else, or shows something other than what they feel, as [name] to [name]: [what they show, one or two words].`,
            `expects: when someone has come to expect something of another (from it happening again and again, or from one big moment), as [name]: [what they expect, a few words]; add (broken) when this reply broke one they had.`,
            `motive: what drove a choice someone made this reply, as [name]: [a want, fear or loyalty in a few words] +1 to +3 for how hard it pulled, adding (against [a few words]) when it pulled against another of theirs.`,
            `handled: only when someone in this reply deals with jealousy, rejection, being left, being cared for, humiliation, defiance, guilt, fear, anger, pressure or betrayal in a way that shows how they handle it, as [name]: [what they felt] -> [what they did with it, a few words].`,
            `stays: only when this reply shows or changes what keeps someone with the other (love, need, money, the job, papers, a secret, a threat, a locked door), as [name]: [what keeps them, a few words] / [chose it, no choice, or both] / [could leave or can't leave, and what they believe if it differs] / [wants to stay, wants out, or torn, only if the reply shows it]; or [name]: free, when it ends.`,
            `self: only when someone says or plainly thinks something about who they are, as [name]: "[their words]". pattern: only when someone repeats something they have done before, as [name]: [what they tend to do] likely or possible. offscreen: only when this reply hints at something happening away from the scene, in a few words.`,
            `knows: only when someone in this reply sees, hears, is told, finds or works out something, or comes to believe something false, as [name] knows / suspects / believes / denies [what, a few words] ([saw, overheard, found, worked out, or told by [name]]), adding (wrong) when what they now believe isn't true, and (against: [a few words]) when this reply gave them reason to doubt it. Someone who sees it and won't have it explains away [what]; someone talking themself into it tells themself [what]. Nobody learns anything just by being in the room, and what the notes already list is old news.`,
            `All of these: split by ;, only what happens in this part of the story. Anything in the notes is background, not news, so never repeat it here.`] : []),
        ...(strings ? [`strings: a hold someone gained over the other this reply (a secret learned, a debt, a rescue, a weakness seen), as [name] holds [what, in a few words]; or one used against the other, as [name] spends [what].`] : []),
        ...(clocks ? [`clock: a clock this reply moved, as its name +1, or +2 for a big risk${clocks.length && !split ? `, from: ${clocks.join(', ')}` : split ? ' (the notes name the running ones)' : ''}; or a new one the story clearly started (something coming that can't be stopped for long), named the same way.`] : []),
        ...(web ? [`web: only when feelings or ties between other people changed this reply (anyone but ${n} and ${u} toward each other), as [name] [wants, scorns, trusts, fears, suspects, protects, threatens, is married to, sleeps with, leaves] [name] +1 to +3, split by ;.`] : []),
        ...(things ? [`things: only when something that matters to the story or to someone in it (a key, a letter, a weapon, a gift, a photo, a pass, money) changes hands, is moved, hidden, found, lost, broken or used up this reply, as [object]: [where it is now, or who has it] ([its new state, if it changed]). Not props or everyday handling, and not where the notes already have it.`] : []),
        ...(shelf ? [`planted: a detail this reply set up that could matter later (an object, a threat, a promise), in a few words. paid: if this reply already resolved one planted earlier, its few words. Both only record what the reply did; the story goes where the scene takes it.`] : []),
        // arc: { running: true } while one runs, { names: [...] } to let the story name one it has clearly begun.
        ...(arc?.running ? ['arc: next when this reply reached the arc\'s next stage, away when the story turned from it.']
            : arc?.names?.length ? [`arc: only if the story has clearly begun one of these, its name: ${arc.names.join(', ')}.`] : []),
        // 4.11.0 (New note test): escalating or re-explaining moves, so the note can say they're done; never routines.
        ...(did ? [`did: only when this reply escalated or explained something again: a new rule, restriction, demand, threat or punishment, or explaining again what was already explained (a rule, someone's work, the past), as [name]: [what, a few words], split by ;. Never routines, habits, rituals, ongoing conversations, affection or ordinary talk.`] : []),
        // 4.4.0: the catch-all, so something no field is asked for this reply still gets recorded (engine/weave.js otherOf).
        ...(bond ? [`other: anything else this reply changed for good that no field here holds, as [name]: [what changed, a few words], split by ;. Only what happened in this part of the story.`] : []),
    ];
    // 3.4.0: fields only some scenes can fill (a crime, a hold, a clock, a planted detail, a skill, a new arc) are
    // asked for only while the scene can use them. Everything already stored stays stored, and a field comes back
    // the reply the scene turns its way. With the split note they go in the fresh part, so the cached guide holds.
    if (now) {
        const SITU = [['crimes:', 'crimes'], ['evidence:', 'crimes'], ['used:', 'skills'], ['strings:', 'strings'], ['clock:', 'clocks'], ['planted:', 'shelf'], ['things:', 'things'], ['arc: only if', 'arcOffer']];
        const kindOf = l => SITU.find(([pre]) => String(l).startsWith(pre))?.[1];
        const keep = lines.filter(l => !kindOf(l)), situ = lines.filter(l => kindOf(l) && now[kindOf(l)]);
        // 4.4.0 tiers. Split note: every field the story can fill only now and then is defined once in the cached guide,
        // the fresh part names the ones likely this reply, and any of them goes in whenever a reply does it, asked or not.
        if (split) {
            const all = lines.filter(l => kindOf(l) && kindOf(l) !== 'arcOffer'), likely = [...new Set(situ.map(kindOf))].filter(k => k !== 'arcOffer');
            if (all.length) keep.push(`Fields for when a reply does these things, asked for or not (the notes name the ones likely this reply):`, ...all);
            if (likely.length) live.push(`Likely in the hidden line this reply, if it happens: ${likely.map(k => TIER_NAME[k] ?? k).join(', ')}.${clocks?.length && likely.includes('clocks') ? ` Running clocks: ${clocks.join(', ')}.` : ''}${typeof crimes === 'string' && likely.includes('crimes') ? ` ${crimes}` : ''}`);
            const arcLine = situ.find(l => kindOf(l) === 'arcOffer'); if (arcLine) live.push(`Also in the hidden line this reply, if it happens: ${arcLine}`);
            keep.live = live; return keep;
        }
        return [...keep, ...situ];
    }
    if (split) lines.live = live;
    return lines;
}

// 5.0 the report (Moodweaver 5 switch). The same hidden line, asked for differently: what happened and how it was
// taken, in words, never amounts. The player's character's feelings, side, wants and learning only from what the
// player's own message shows (5.1.2: applied, as everyone's; Claude never writes them). Fields that only fed the old dynamic
// engine (moods with numbers, toward, meters, control and pull, the dynamic's name, thinks, motive, handled, stays,
// seems) are not asked for. Everything else (needs, facts, stress, secrets, crimes, things, knows...) is as before.
const V5_DROP = /^(moods|toward|meters|control|dynamic|thinks|motive|handled|stays|seems|sides|wants|fears|pressed|new want|expects):/;
export function weavePrompt(opts = {}) {
    if (!opts.v5) return weavePromptBase(opts);
    const base = weavePromptBase({ ...opts, did: true, people: true, wants: false, fears: false, buttons: false, suggest: false });
    const { n, u } = opts, live = (base.live ?? []).filter(l => !/^Hidden line this reply: mood steps|^Stress conditions /.test(l));
    const body = base.slice(2).filter(l => !V5_DROP.test(String(l))).map(l => String(l).replace(/\s*pattern: only when someone repeats[^.]*\.\s*/, ' ')).map(l => String(l).replace(/^strings: a hold/, 'strings: only when it happens, a hold').replace(/^clock: a clock this reply moved/, 'clock: only when the reply moved a clock').replace(/^planted: a detail this reply set up/, 'planted: only when this reply set up a detail')).map(l => String(l).startsWith('stress:')
        ? l.replace(/\+2 to \+4 for everyday friction, \+5 to \+20 for real strain/, 'up a little for everyday friction, up clearly or strongly for real strain').replace(/a minus for release or comfort/, 'eased a little, clearly or strongly for release or comfort') : l);
    const out = [
        `End every reply with a hidden line for Moodweaver, a short record of what happened in this part of the story, or <!-- weave: none -->:`,
        `<!-- weave: moment: [one line] | meant: [name]: [aim] | landed: [name]: [feeling] [how strongly] at [name] / [why] | stirred: [name]: [what] -->`,
        `moment: what happened in this reply, in one plain line, with who was there. Not the notes, not earlier replies.`,
        `meant: what someone was trying to do with what they did or said, as [name]: [aim, a few words], split by ;. Only where the prose shows it.`,
        `landed: how something in this reply was taken, as [name]: [feeling, never a body state like cold, tired or sore: those go in needs or facts] [a little, clearly, strongly or overwhelmingly, or off when it ended] at [name, if it is about someone] / [why, a few words], split by ;. ${n}'s own and side characters'. For ${u}, only a feeling ${u}'s own words, thoughts or actions in the player's message show. When this reply answers something a person was going without (bored, lonely, starved for touch, aroused, sleepy), or makes up for something they held against someone, give that feeling eased or off.`,
        `stirred: what is live for someone going into the next reply (a worry, a want, a grudge, a plan, a question), as [name]: [what, a few words], split by ;. Leave out what has gone quiet.`,
        `want: only when a want moved, as [name]: [the want, a few words] / [desire, considering, planning, restraining, acted or dropped]. Restraining only for a reason the story has shown. ${u}'s only from the player's message.`,
        ...(opts.bond !== false ? [`sides: when something in this reply moved it (not where it already stands), ${n}'s side toward ${u}${opts.sides === 'steer' ? '' : `, and ${u}'s toward ${n} only from what the player's message shows (${u}'s words, thoughts or actions)`}: [name] [desire, attach, regard, trust or fear] [up or down] [a little, clearly or strongly] (why, a few words), split by ;.`] : []),
        `learned: only when this reply teaches someone something or goes against what they had learned, as [name]: [what, a few words] ([expectation, conditioning, association, rationalisation, sensitivity, dependence, trust, fixation, habit or principle]); add (broken) when it went against it. ${u}'s only from the player's message.`,
        `power: only when this reply shows someone holding, using, gaining or losing power over another, as [name] over [name]: [authority, physical, institutional, financial, emotional, knowledge or leverage] [held, used, gained or lost] (why, a few words). Kinds can sit side by side, held and never used.`,
        `us: only when this reply makes something the two of them have (a ritual, a private joke, a place, a name, a habit, a promise), as [kind]: [what] (shared, or [name]'s view).`,
        `story: only when how someone understands the two of them shifts, as [name]: [how they see it now, a few words]. The two can disagree. ${u}'s only from the player's message.`,
        `links: only when this reply shows one thing someone carries acting on another (guilt making them protective, an attachment that makes a belief harder to shake), as [name]: [one thing] [feeds, strains, or feeds and strains] [another]. Add (when ...) if it only holds then, (pushed down) if they won't look at it, (takes it for ...) if they read it wrong. Only from what happens in this part of the story.`,
        // 5.1.35: lines crossed in a secret relationship before (or around) anything happening. Only asked while one is on.
        ...(opts.tray ? [`drew: only when a spare die was used, as [die] + [skill level] ([name], [what they tried]) = [total] [result], split by ;.`] : []),
        `propose: rarely, when the story has plainly become a pattern worth a name that the notes don't already give, as [a short name] ([who it is about]). A name that makes sense on its own: specific to these two, not a generic trope.`,
        ...body,
        `None of this asks for anything to happen: it only records what already happened in the story. When a field has nothing, leave it out.`,
    ];
    // 5.1.35: fields asked only some of the time go with the fresh notes, so the cached guide stays the same every reply.
    const extra = [
        ...(opts.bed ? [`bed: only when this reply plainly shows how someone is in an intimate or sensual moment (who leads or follows, what they like or want done, a role or kink they take to), as [name]: [its plain name where one fits, such as dominant, submissive, gentle dominant, switch, top, bottom, bratty, obedient, service top, vanilla, repressed, touch as trust or care as foreplay, else a few words]. ${u}'s only from the player's message.`] : []),
        ...(opts.lines ? [`line: only when someone crosses a small line they wouldn't cross in front of the person it is kept from (a touch past its excuse, a confidence, a lie to cover time, a gift, a closed door), as [name]: [the line, a few words].`] : []),
    ];
    const short = shortReport(out, n, u, opts);
    if (base.live || extra.length) short.live = [...(base.live ? live : []), ...extra];
    return short;
}

// 5.1.39: the same report request in fewer words (it sits in every request, so it was over a quarter of
// Moodweaver's share of the context). One opening rule says what every field shares (only what this reply shows,
// the player's character only from the player's message, the notes are old news), so each field keeps only its
// shape and the choices it takes. Field names and shapes are unchanged, so reading the line back is the same.
function shortReport(lines, n, u, opts = {}) {
    const S = {
        'moment:': `moment: what happened, in one plain line, with who was there.`,
        'meant:': `meant: [name]: [what they were trying to do with what they did or said].`,
        'landed:': `landed: [name]: [feeling] [a little, clearly, strongly or overwhelmingly, or off when it ended] at [name, if it's about someone] / [why]. ${n}'s own and side characters'. Body states (cold, tired, sore) go in needs or facts, not here. When this reply answers something a person was going without (bored, lonely, starved for touch, aroused, sleepy), or makes up for something they held against someone, give that feeling eased or off.`,
        'stirred:': `stirred: [name]: [what is live going into the next reply: a worry, a want, a grudge, a plan, a question]. Leave out what has gone quiet.`,
        'want:': `want: [name]: [the want] / [desire, considering, planning, restraining, acted or dropped]. Restraining only for a reason the story has shown.`,
        'sides:': `sides: when this reply moved it, ${n}'s side toward ${u}${opts.sides === 'steer' ? '' : `, and ${u}'s toward ${n} only from what the player's message shows`}: [name] [desire, attach, regard, trust or fear] [up or down] [a little, clearly or strongly] (why).`,
        'learned:': `learned: [name]: [what] ([expectation, conditioning, association, rationalisation, sensitivity, dependence, trust, fixation, habit or principle]); add (broken) when this reply went against it.`,
        'power:': `power: [name] over [name]: [authority, physical, institutional, financial, emotional, knowledge or leverage] [held, used, gained or lost] (why). Kinds can sit side by side, held and never used.`,
        'us:': `us: [kind]: [what] (shared, or [name]'s view), when the two of them make something their own: a ritual, a private joke, a place, a name, a habit, a promise.`,
        'story:': `story: [name]: [how they now see the two of them]. The two can disagree.`,
        'links:': `links: [name]: [one thing they carry] [feeds, strains, or feeds and strains] [another], such as guilt making them protective; add (when ...) if it only holds then, (pushed down) if they won't look at it, (takes it for ...) if they read it wrong.`,
        'drew:': `drew: when a spare die was used, [die] + [skill level] ([name], [what they tried]) = [total] [result].`,
        'propose:': `propose: rarely, [a short name specific to these two] ([who it is about]), when the story has plainly become a pattern the notes don't name.`,
        'needs:': `needs: hunger, energy, bladder, hygiene, comfort, social, fun or health as critical, low, okay or fine, when this reply meets or neglects one (eats: hunger fine).`,
        'facts:': `facts: what started or stopped being true of ${n}: lasting things, passing states (hungry, wet, cold, in pain, undressed, tied up, armed) and anything ${n} drank, smoked or took, by its plain name; the name then off when one ends (dried: wet off).`,
        'secrets:': `secrets: new [whose]: [what], for a secret that starts this reply; or one that moved, named by a few of its own words, as suspected, known, out, used or over.`,
        'stress:': `stress: ${n}'s, up a little for everyday friction, up clearly or strongly for real strain or for acting against what ${n} believes, wants or feels about someone; eased a little, clearly or strongly for release or comfort. Add cleared and the condition when ${n} does what clears a listed one; chose, for restraint ${n} chose for a reason ${n} believes in; coped and the way, for one of ${n}'s own ways through strain (not everyday habit); harmful, when it was turned on someone without their say, to control them or in anger; further, when it went further than before.`,
        'you:': `you: everything now true of ${u} because of the story (body, clothes, substances, restraints, status), the full list each time minus what this reply or the player's message ended, or none.`,
        'remember:': `remember: a turning point that changes what they are to each other (a confession, a betrayal, a first kiss, a line crossed), in one line; never a good turn, a permission or an everyday kindness.`,
        'unresolved:': `unresolved: [name]: [feeling] at [name] / [why], for a feeling this reply left open until something deals with it; resolved: [name]: [feeling] at [name], for one an earlier reply left that this reply dealt with.`,
        'face:': `face: [name] to [name]: [what they show, a word or two], when someone shows one face here and another elsewhere, or something other than what they feel.`,
        'self:': `self: [name]: "[their words about who they are]". offscreen: [what this reply hints is happening away from the scene].`,
        'knows:': `knows: [name] knows / suspects / believes / denies [what] ([saw, overheard, found, worked out, or told by [name]]); add (wrong) if it isn't true, and (against: [what]) when this reply gave them reason to doubt it. Someone who won't have it explains away [what]; someone talking themself into it tells themself [what]. Being in the room teaches nobody anything.`,
        'All of these:': '',
        'web:': `web: [name] [wants, scorns, trusts, fears, suspects, protects, threatens, is married to, sleeps with, leaves] [name] +1 to +3, for ties between other people (anyone but ${n} and ${u} toward each other).`,
        'did:': `did: [name]: [what], when this reply escalated (a new rule, restriction, demand, threat or punishment) or explained again what was already explained; never routines, rituals, affection or ordinary talk.`,
        'other:': `other: [name]: [what changed for good] that no field here holds.`,
        'evidence:': `evidence: left, found, taken, moved, destroyed or police, and what it is / where, when evidence of a crime (photos, a weapon, a keepsake, remains, papers, traces) is left, moved or got rid of, or ${u} finds or takes some; add "${n} knows" when ${n} works out ${u} found it; visited when ${n} goes back to a keepsake.`,
        'strings:': `strings: [name] holds [what], for a hold gained this reply (a secret learned, a debt, a rescue, a weakness seen); [name] spends [what], for one used.`,
        'clock:': `clock: [its name] +1, or +2 for a big risk, when the reply moved a running clock; or a new one the story clearly started (something coming that can't be stopped for long), named the same way.`,
        'things:': `things: [object]: [where it is now, or who has it] ([its new state]), when something that matters (a key, a letter, a weapon, a gift, a photo, money) changes hands, is moved, hidden, found, lost, broken or used up; not props, everyday handling, or where the notes already have it.`,
        'planted:': `planted: [a detail this reply set up that could matter later]; paid: [one planted earlier that this reply resolved]. Both only record what the reply did.`,
        'noticed:': `noticed: ${u}'s turn-ons or turn-offs ${n} picked up, only from how the player's message shows ${u} reacting.${(opts.readLvl ?? 0) >= 5 ? ` ${n} reads people well, so one clear reaction is enough.` : (opts.readLvl ?? 0) <= -3 ? ` ${n} reads people badly and can miss a reaction or take it the wrong way; a wrong reading goes in knows as believes, with (wrong).` : ''}`,
        'None of this asks': `None of this asks for anything to happen: it only records what already happened. Leave out any field with nothing.`,
    };
    const head = `Every field goes in only when this part of the story shows it (except you, which is the full list), in a few words, several split by ;. ${u}'s feelings, wants, learning, view and side come only from the player's message. The notes are background, not news, so nothing from them is repeated here.`;
    const out = [];
    for (const l of lines) {
        const key = Object.keys(S).find(k => String(l).startsWith(k));
        const t = key === undefined ? l : S[key];
        if (t) out.push(t);
        if (String(l).startsWith('<!-- weave:')) out.push(head);
    }
    return out;
}
