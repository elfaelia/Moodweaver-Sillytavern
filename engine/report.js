// 5.0 the report (Moodweaver 5 design, "One reply, start to finish"). With the Moodweaver 5 switch on, each reply
// ends with a short report of what happened and how it was taken, in words, never amounts. These readers turn its
// new fields into data; the code turns strength words into steps. Pure functions, no SillyTavern.
//   moment: what happened this reply, one line
//   meant:  [name]: what they were trying to do
//   landed: [name]: [feeling] [a little | clearly | strongly | overwhelmingly | off] at [name] / [why, a few words]
//   stirred: [name]: what is live for them going into the next reply
//   want:   [name]: [the want, a few words] / [desire | considering | planning | restraining | acted | dropped]
const NONE = /^(none|nothing|n\/?a|no change|no|-|\u2014|\[.*\])\.?$/i;
const unquote = s => String(s ?? '').trim().replace(/^["\u201c'\u2018]+|["\u201d'\u2019.]+$/g, '').trim();
const items = (v, max = 6) => NONE.test(String(v ?? '').trim()) ? [] : String(v ?? '').split(';').map(x => x.trim()).filter(x => x && !NONE.test(x)).slice(0, max);
const whoSplit = x => { const m = String(x).match(/^([^:"\u201c]{1,40}):\s*(.+)$/); return m ? { who: unquote(m[1]), rest: m[2].trim() } : { who: '', rest: String(x).trim() }; };

// Strength words to steps, on the same scale the old numbers used (ordinary 5 to 10, big moments up to 20 or so).
export const STRENGTHS = [['overwhelmingly', 25], ['strongly', 15], ['clearly', 8], ['a little', 4]];
const STRENGTH_RX = [
    [/\b(?:overwhelming(?:ly)?|hugely|completely|utterly)\b/i, 25],
    [/\b(?:strongly|deeply|badly|hard|very)\b/i, 15],
    [/\b(?:clearly|plainly|noticeably|quite|really)\b/i, 8],
    [/\b(?:a little|a bit|slightly|faintly|a touch|somewhat|mildly)\b/i, 4],
];
export const strengthStep = text => { for (const [rx, v] of STRENGTH_RX) if (rx.test(String(text ?? ''))) return v; return 0; };
const STRENGTH_ALL = /\b(?:overwhelming(?:ly)?|hugely|completely|utterly|strongly|deeply|badly|hard|very|clearly|plainly|noticeably|quite|really|a little|a bit|slightly|faintly|a touch|somewhat|mildly)\b/gi;

export const momentOf = v => { const t = unquote(v ?? ''); return !t || NONE.test(t) ? '' : t.replace(/\s+/g, ' ').slice(0, 220); };

export function meantOf(v) {
    return items(v).map(whoSplit).filter(x => x.rest).map(x => ({ who: x.who, aim: unquote(x.rest).slice(0, 120) }));
}

// "Easterman: uneasy clearly at his wife / she asked where he'd been"; "off" ends a feeling; no strength word reads
// as a little. The feeling's name is what is left once the strength, the target and the reason are taken off.
// 5.1.32: feelings with "for" or "of" in their own name ("desperate for it", "starved for touch") read whole, so they
// aren't cut at "for" into "desperate" aimed at "it strongly".
const PHRASAL = /\b(desperate for (?:it|this|more|release|approval|praise|attention|touch|affection|company|him|her|them)|starv(?:ed|ing) (?:for|of) (?:them|him|her|touch|attention|affection|company|contact|love)|hungry for (?:touch|attention|affection|company|contact|him|her|them)|aching for (?:touch|him|her|them)|longing for (?:him|her|them|home|company|touch)|at ease with (?:them|him|her)|safe with (?:them|him|her)|ill at ease|at ease|let down|shut down|worn down|run down|broken down|fed up|wound up|keyed up|fired up|choked up|cut up|riled up|worked up|shook up|shaken up|messed up|hung up|sick with worry|sick with guilt|sick with fear|beside (?:himself|herself|themselves))\b/i;
// Their catalogue names: touch and company are needs at no one; a person is whom it's aimed at.
const PHRASE_NAME = [[/^starv\w* (?:for|of) (?:touch|contact|affection)|^hungry for (?:touch|contact|affection)|^aching for touch|^desperate for (?:touch|affection)/, 'touch starved'],
    [/^starv\w* (?:for|of) (?:attention|company|love)|^hungry for (?:attention|company)|^desperate for (?:attention|company)/, 'lonely'],
    [/^desperate for (?:approval|praise)/, 'desperate for approval'],
    [/^(?:starv\w* (?:for|of)|hungry for|aching for|desperate for) (?:him|her|them)$/, 'starved for them', n => n.split(' ').pop()],
    [/^desperate for (?:it|this|more|release)/, 'desperate for it'], [/^at ease with/, 'at ease with them'], [/^safe with/, 'feels safe'], [/^longing for home/, 'homesick'], [/^longing for (?:him|her|them)/, 'yearning', n => n.split(' ').pop()], [/^longing for (?:company|touch)/, 'lonely']];
export function landedOf(v) {
    return items(v, 8).map(whoSplit).map(({ who, rest }) => {
        const [head, ...why] = rest.split('/'), cause = unquote(why.join('/')).slice(0, 120);
        let h = head.trim(), about = '';
        // 5.1.30: feelings whose own name has down, up, at or with in it ("let down", "fed up", "at ease", "sick with
        // worry") are taken whole first, so they aren't cut into "let" (eased) or "ill" aimed at "ease".
        const ph = h.match(PHRASAL);
        if (ph) { let name = ph[1].toLowerCase(); h = (h.slice(0, ph.index) + ' ' + h.slice(ph.index + ph[0].length)).trim(); const at2 = h.match(/^(.*?)\s*(?:\b(?:at|about|over|toward|towards|with|for)\s+(.+))?$/i);
            const rest = at2?.[1] ?? h; about = unquote(at2?.[2] ?? '').slice(0, 40);
            const canon = PHRASE_NAME.find(([rx]) => rx.test(name)); if (canon) { if (canon[2] && !about) about = canon[2](name); name = canon[1]; }
            const off = /\b(?:off|gone|ended)\.?$/i.test(rest), step = off ? -100 : (strengthStep(rest) || 4) * (/\b(?:less|eases?|eased|fades?|faded|falls?|fell|drops?|dropped)\b/i.test(rest) ? -1 : 1);
            return { who, feeling: name, delta: step, about, cause }; }
        const at = h.match(/\s+(?:at|about|over|toward|towards|with|for)\s+(.+)$/i);
        if (at) { about = unquote(at[1]).slice(0, 40); h = h.slice(0, at.index); }
        const off = /\b(?:off|gone|ended)\.?$/i.test(h);
        const step = off ? -100 : (strengthStep(h) || 4) * (/\b(?:less|eases?|eased|fades?|faded|falls?|fell|drops?|dropped|down)\b/i.test(h) ? -1 : 1);
        const feeling = unquote(h.replace(STRENGTH_ALL, ' ').replace(/\b(?:off|gone|ended|less|more|eases?|eased|fades?|faded|falls?|fell|drops?|dropped|down|up|rises?|rose)\b/gi, ' ').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ')).toLowerCase();
        return feeling && feeling.length <= 40 ? { who, feeling, delta: step, about, cause } : null;
    }).filter(Boolean);
}

export function stirredOf(v) {
    return items(v, 8).map(whoSplit).filter(x => x.rest).map(x => ({ who: x.who, what: unquote(x.rest).slice(0, 120) }));
}

export const WANT_STAGES = ['desire', 'considering', 'planning', 'restraining', 'acted', 'dropped'];
// 5.1.32: also did, had, got, finally, slept with, ate, kissed it: natural ways of saying it happened.
const STAGE_RX = [[/\b(?:dropped|let go|gave up|gone)\b/i, 'dropped'], [/\b(?:acted|did it|done|went through|did|had (?:it|one|her|him)|got (?:it|one|her|him|there)|finally|happened|managed|achieved|came true|fulfilled|ate|slept|kissed)\b/i, 'acted'],
    [/\b(?:restrain\w*|holding back|holds back|held back|resist\w*)\b/i, 'restraining'], [/\b(?:plan\w*|means to|intends?|going to)\b/i, 'planning'],
    [/\b(?:consider\w*|turning it over|thinking about|weighing)\b/i, 'considering'], [/\b(?:desire|wants?|longs?|pull|craves?)\b/i, 'desire']];
// 5.1.35: "bed: Easterman: likes to lead; Lamb: wants to be praised" -> [{ who, text }].
export function bedOf(v) {
    return items(v).map(whoSplit).map(({ who, rest }) => { const text = unquote(rest).slice(0, 80).trim(); return text ? { who, text } : null; }).filter(Boolean).slice(0, 2);
}
// 5.1.35: "line: Easterman: let her rub his temples; Lamb: kept the door shut" -> [{ who, text }].
export function linesOf(v) {
    return items(v).map(whoSplit).map(({ who, rest }) => { const text = unquote(rest).slice(0, 90).trim(); return text ? { who, text } : null; }).filter(Boolean).slice(0, 3);
}
export function wantStepsOf(v) {
    return items(v).map(whoSplit).map(({ who, rest }) => {
        const parts = rest.split('/'), stageText = parts.length > 1 ? parts.at(-1) : '', want = unquote(parts.length > 1 ? parts.slice(0, -1).join('/') : rest).slice(0, 100);
        const stage = STAGE_RX.find(([rx]) => rx.test(stageText))?.[1] ?? (parts.length > 1 ? '' : 'desire');
        return want && stage ? { who, want, stage } : null;
    }).filter(Boolean);
}

// "Easterman trust down clearly (she lied) [lasting]" -> "Easterman trust -8 (she lied) [lasting]", so the sides
// reader (engine/sides.js) takes words as well as numbers.
const DIAL = '(desire|want|lust|attraction|attach\\w*|need|love|regard|respect|esteem|trust|fear|afraid)';
// 5.1.5: a step with no strength word reads as a little (it was dropped), and more ways of saying up or down count.
const SIDE_UP = 'up|rises?|rose|grows?|grew|more|higher|warms?|warmed|deepens?|deepened|sharpens?|sharpened|climbs?|climbed';
const SIDE_DOWN = 'down|falls?|fell|drops?|dropped|less|lower|slips?|slipped|cools?|cooled|eases?|eased|fades?|faded|sinks?|sank|breaks?|broke';
const SIDE_HOW = 'overwhelmingly|hugely|strongly|deeply|badly|clearly|plainly|noticeably|a little|a bit|slightly|faintly|somewhat|mildly';
export function sideWords(raw) {
    return String(raw ?? '').replace(new RegExp(`\\b${DIAL}\\s+(${SIDE_UP}|${SIDE_DOWN})\\b(?:\\s+(${SIDE_HOW})\\b)?`, 'gi'),
        (all, dial, way, how) => `${dial} ${new RegExp(`^(?:${SIDE_DOWN})$`, 'i').test(way) ? '-' : '+'}${strengthStep(how ?? '') || 4}`);
}

// Same person: any part of one name but a title matches a part of the other ("Doctor Easterman" = "Easterman").
const TITLES = new Set(['mr', 'mrs', 'ms', 'miss', 'dr', 'doctor', 'sir', 'lady', 'lord', 'father', 'mother', 'sister', 'brother', 'professor', 'prof', 'the', 'officer', 'detective', 'nurse']);
const parts = s => String(s ?? '').toLowerCase().replace(/[^a-z\u00c0-\u024f' -]/g, ' ').split(/\s+/).map(w => w.replace(/'s$/, '')).filter(w => w.length >= 2 && !TITLES.has(w));
// 5.1.30: "Lamb's mother" is someone else (a possessive followed by a word is a relation, not the person), and a
// clashing title is another person ("Mrs Easterman" isn't "Doctor Easterman" or "Mr Easterman").
const OWNED = /\b[\w\u00c0-\u024f]+(?:'s|\u2019s)\s+\w/i;
const GENDERED = { mr: 'm', sir: 'm', lord: 'm', father: 'm', brother: 'm', mrs: 'f', miss: 'f', ms: 'f', lady: 'f', mother: 'f', sister: 'f' };
export const titleOf = s => { for (const w of String(s ?? '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/)) if (GENDERED[w]) return GENDERED[w]; return ''; };
export const sameName = (a, b) => {
    if (OWNED.test(String(a ?? '')) !== OWNED.test(String(b ?? ''))) return false;
    const ta = titleOf(a), tb = titleOf(b); if (ta && tb && ta !== tb) return false;
    const x = parts(a), y = new Set(parts(b)); return x.length > 0 && x.some(w => y.has(w)); };
// The writer's own feelings become ordinary mood changes (so meters, stress and the rest keep working); the player's
// character's are kept as readings (on 5 also applied to her feelings, from her own message); side characters go to cast.
// same(a, b): whether two names are the same person (first names, titles).
export function landedSplit(landed = [], writer = '', player = '', same = sameName) {
    const moods = [], her = [], cast = new Map();
    for (const x of landed) {
        const mine = !x.who || same(x.who, writer), hers = !mine && player && same(x.who, player);
        if (mine) moods.push({ name: x.feeling, raw: x.feeling, delta: x.delta, about: same(x.about, player) ? '' : x.about, cause: x.cause });
        else if (hers) her.push({ feeling: x.feeling, about: x.about, cause: x.cause });
        else { const c = cast.get(x.who) ?? { name: x.who, items: [] }; if (c.items.length < 3) c.items.push({ name: x.feeling, delta: x.delta }); cast.set(x.who, c); }
    }
    return { moods, her, cast: [...cast.values()] };
}

// "up clearly", "eased a little", "strongly" -> a step on the old -20..+20 stress scale; 0 when it holds a number
// (the old way, read as before) or no strength word.
export function stressWords(raw) {
    const t = String(raw ?? '').split(/\b(?:coped|chose|cleared)\b/i)[0];
    if (/[+-\u2212\u2013]\s*\d/.test(t)) return 0;
    const v = strengthStep(t); if (!v) return 0;
    const step = Math.min(20, v === 4 ? 3 : v === 8 ? 7 : v === 15 ? 12 : 18);
    return /\b(?:eased|eases|ease|down|less|relie\w*|calmer|release\w*)\b/i.test(t) ? -step : step;
}

// ---- Moodweaver 5, the rest of the report ----
// learned: what experience is teaching someone, as [name]: [what, a few words] ([kind]); "(broken)" when this reply
// went against something they had learned. Kinds: engine/v5/fold.js IMPRINT_KINDS (plain words map onto them).
const KIND_WORDS = [[/\b(?:expect\w*)\b/i, 'expectation'], [/\b(?:condition\w*|learned response|flinch\w*)\b/i, 'conditioning'],
    [/\b(?:associat\w*|reminds?|linked)\b/i, 'association'], [/\b(?:rationali[sz]\w*|tells? (?:him|her|them)sel(?:f|ves)|excuse\w*|justif\w*)\b/i, 'rationalisation'],
    [/\b(?:sensitiv\w*|sore spot|raw|touchy)\b/i, 'sensitivity'], [/\b(?:depend\w*|needs? (?:him|her|them|it)|relies?|reliance)\b/i, 'dependence'],
    [/\b(?:trust\w*|distrust\w*)\b/i, 'trust'], [/\b(?:fixat\w*|obsess\w*|can't stop thinking)\b/i, 'fixation'],
    [/\b(?:habit\w*|routine|ritual|always does)\b/i, 'habit'], [/\b(?:principle|holds? to|line (?:he|she|they) won't|won't cross|rule for (?:him|her|them)sel)/i, 'principle']];
export const kindOf = t => KIND_WORDS.find(([rx]) => rx.test(String(t ?? '')))?.[1] ?? '';
export function learnedOf(v) {
    return items(v).map(whoSplit).map(({ who, rest }) => {
        const broken = /\(\s*broken\s*\)|\/\s*broken\b/i.test(rest), big = /\(\s*(?:big|deeply|at once)\s*\)/i.test(rest);
        const paren = [...rest.matchAll(/\(([^)]{2,30})\)/g)].map(m => m[1]).find(x => kindOf(x)) ?? '';
        const text = unquote(rest.replace(/\([^)]*\)/g, ' ').replace(/\/\s*broken\b/i, '').replace(/\s+/g, ' ')).slice(0, 100);
        const about = text.match(/\b(?:about|of|from|toward|towards|with)\s+([A-Z][\w'-]+(?:\s+[A-Z][\w'-]+)?)/)?.[1] ?? '';
        const kind = kindOf(paren) || kindOf(text) || 'habit';
        return text ? { who, text, kind, about, broken, big } : null;
    }).filter(Boolean).slice(0, 4);
}
// power: [name] over [name]: [kind] [held | used | gained | lost | given up] (why). Several kinds coexist.
export const POWER_KINDS = ['authority', 'physical', 'institutional', 'financial', 'emotional', 'knowledge', 'leverage'];
const POWER_WORDS = [[/\b(?:authorit\w*|freedom|say over|control over|rules?|permission)\b/i, 'authority'], [/\b(?:physical\w*|strength|stronger|force|bigger)\b/i, 'physical'],
    [/\b(?:institution\w*|hospital|police|church|law|court|school|job|position|family name|status)\b/i, 'institutional'], [/\b(?:financ\w*|money|pays?|paid|owes?|debt|wealth)\b/i, 'financial'],
    [/\b(?:emotion\w*|influence|hold on|moods?|heart|sway)\b/i, 'emotional'], [/\b(?:knowledge|knows?|information|secret knowledge|expertise)\b/i, 'knowledge'],
    [/\b(?:leverage|blackmail\w*|secret|threat|something on)\b/i, 'leverage']];
export const powerKind = t => POWER_KINDS.find(k => new RegExp(`\\b${k}`, 'i').test(String(t ?? ''))) ?? POWER_WORDS.find(([rx]) => rx.test(String(t ?? '')))?.[1] ?? '';
export function powerOf(v) {
    return items(v).map(x => {
        const m = String(x).match(/^(.{1,40}?)\s+over\s+(.{1,40}?):\s*(.+)$/i); if (!m) return null;
        const rest = m[3], kind = powerKind(rest.replace(/\([^)]*\)/g, ' ')); if (!kind) return null;
        const act = /\b(?:used|uses|using|wielded|spent)\b/i.test(rest) ? 'used' : /\b(?:lost|loses|gave up|given up|slipped)\b/i.test(rest) ? 'lost' : /\b(?:gained|gains|won|took)\b/i.test(rest) ? 'gained' : 'held';
        const why = unquote(rest.match(/\(([^)]{2,100})\)/)?.[1] ?? '');
        return { who: unquote(m[1]), over: unquote(m[2]), kind, act, why, step: strengthStep(rest) || 4 };
    }).filter(Boolean).slice(0, 4);
}
// us: what the two of them have, as [ritual | joke | place | thing | habit | name | history]: [what] (shared, or [name]'s view).
const US_KINDS = ['ritual', 'joke', 'place', 'thing', 'habit', 'name', 'history', 'song', 'rule', 'promise'];
export function usOf(v) {
    return items(v).map(x => {
        const m = String(x).match(/^([a-z ]{3,20}):\s*(.+)$/i); const kind = m && US_KINDS.find(k => low(m[1]).includes(k));
        const rest = m && kind ? m[2] : String(x), view = rest.match(/\(\s*([^)]{2,40}?)(?:'s|\u2019s)\s+(?:view|reading|idea|belief)\s*\)/i)?.[1] ?? '';
        const text = unquote(rest.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ')).slice(0, 120);
        return text ? { kind: kind || 'history', text, standing: view ? 'one' : /\(\s*shared\s*\)/i.test(rest) ? 'shared' : 'reading', whose: unquote(view) } : null;
    }).filter(Boolean).slice(0, 3);
}
const low = s => String(s ?? '').toLowerCase().trim();
// story: [name]: how they understand the two of them now, only when it shifted.
export const storiesOf = v => items(v).map(whoSplit).filter(x => x.who && x.rest).map(x => ({ who: x.who, text: unquote(x.rest).slice(0, 160) })).slice(0, 2);
// propose: a name for a pattern the story has become, with who it is about.
export const proposalsOf = v => items(v).map(x => { const about = String(x).match(/\(([^)]{2,60})\)/)?.[1] ?? ''; const name = unquote(String(x).replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ')).slice(0, 60); return name ? { name, about: unquote(about) } : null; }).filter(Boolean).slice(0, 2);
// links (the weave): how one thing someone carries acts on another, as [name]: [thing] feeds | strains | feeds and
// strains [thing], with optional brackets: (when ...) only then, (pushed down) they won't look at it, (takes it for ...)
// they misread it. Plain verbs map onto the three kinds; anything else is left out rather than guessed.
const LINK_RX = /^(.{2,80}?)\s+(feeds and strains|strains and feeds|both feeds and strains|feeds into|feeds|fuels|drives|props up|strengthens|strains|undercuts|works against|weakens|eats at)\s+(.{2,80})$/i;
const linkKind = v => /feeds and strains|strains and feeds/i.test(v) ? 'both' : /strains|undercuts|against|weakens|eats at/i.test(v) ? 'strains' : 'feeds';
export function linksOf(v) {
    return items(v, 4).map(whoSplit).map(({ who, rest }) => {
        const notes = [...rest.matchAll(/\(([^)]{2,80})\)/g)].map(m => m[1].trim());
        const m = rest.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().replace(/[.]+$/, '').match(LINK_RX); if (!who || !m) return null;
        const when = notes.map(x => x.match(/^(?:only\s+)?(?:when|while|if|whenever)\b\s*(.+)$/i)?.[0]).find(Boolean) ?? '';
        const misread = notes.map(x => x.match(/\b(?:takes it for|takes it as|calls it|sees it as|reads it as|thinks it is|thinks it's|tells (?:him|her|them)sel(?:f|ves) it is)\s+(.+)$/i)?.[1]).find(Boolean) ?? '';
        const suppressed = notes.some(x => /\b(?:pushed down|pushes it down|push\w* (?:it )?away|suppress\w*|won't look|will not look|buried|buries|denies it)\b/i.test(x));
        return { who, a: unquote(m[1]).slice(0, 70), b: unquote(m[3]).slice(0, 70), kind: linkKind(m[2]), when: unquote(when).slice(0, 70), misread: unquote(misread).slice(0, 50), suppressed };
    }).filter(Boolean);
}
