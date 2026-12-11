// Moodweaver 5: what the version 5 world says in the note. Every line is circumstance or history in plain words, placed
// in a part (Settled, Underneath, This reply); none asks for a feeling or an act to be shown. Each idea is said once:
// a feeling carries its cause, so the cause isn't repeated in a separate line, and what is still live leaves out what
// a feeling already says. Pure: the app passes the world and the names.
//
// The subtle to vivid dial (per character) decides how many of the underneath items go and how close to the surface
// they're described. It never changes what is true.
import { isLasting, overlap, imprintStrength, touches } from './fold.js';
import { TURN_BY_ID } from '../turns.js';
import { BY_ID } from '../../data/catalogue.js';

export const DIALS5 = { subtle: { feel: 3, items: 2, word: 'quietly' }, measured: { feel: 5, items: 3, word: '' }, vivid: { feel: 7, items: 5, word: 'close to the surface' } };
// One scale for feelings: a single "strongly" lands at 45, a single "overwhelmingly" at 85. Carried-over values keep
// their old tier (70, Strong on her page, reads strongly).
export const BAND = v => v >= 85 ? 'overwhelmingly' : v >= 40 ? 'strongly' : v >= 20 ? 'clearly' : 'a little';
// What someone shows (masks) and how they're treating people (cruel streaks) aren't feelings: they go in their own line.
const MANNER = new Set(['masks', 'cruel']);
const isManner = f => MANNER.has(BY_ID[f?.id]?.category);
const listJoin = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
const short = (s, n = 90) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}\u2026` : t; };
// 5.1.5: the first part that isn't a title ("Doctor Easterman" -> "Easterman"), as the notes call people on 5.
const TITLE_WORD = /^(?:doctor|dr\.?|mr\.?|mrs\.?|ms\.?|miss|professor|prof\.?|detective|officer|father|sister|brother|captain|sergeant|lieutenant|major|colonel|lord|lady|sir|dame|reverend|nurse|agent|the)$/i;
const first = s => String(s ?? '').trim().split(/\s+/).find(w => !TITLE_WORD.test(w)) || String(s ?? '').trim().split(/\s+/)[0] || String(s ?? '');

// Feelings ranked for this reply: stirred by what is live or what her message touched first, then by strength, newer
// first. touched(text): whether the scene touches these words.
// 5.1.40: skip = the main two's names. A cause that names them ("she taught Lamb...") used to count as touched every
// time her message said "Lamb", so a feeling about someone else kept being ranked to the front.
// 5.1.50: how he just took what happened counts more than what he carries all along: a feeling the story landed in the
// last couple of messages ranks above old standing ones (possessive, obsessed from the card), which otherwise filled
// every slot, so her gift moving him never reached the note and only the controlling ones did.
const FRESH_BONUS = (f, now) => f.src === 'story' && Number.isFinite(now) && Number.isFinite(f.at) && f.at >= 0 ? (now - f.at <= 2 ? 45 : now - f.at <= 6 ? 20 : 0) : 0;
export function rankFeel(p, { touched = () => false, live = [], skip = [], now = null } = {}) {
    const drop = new Set(skip.flatMap(s => String(s ?? '').toLowerCase().split(/[^a-z']+/)).filter(w => w.length >= 3));
    const bare = t => String(t ?? '').split(/\s+/).filter(w => !drop.has(w.toLowerCase().replace(/['\u2019]s$/, '').replace(/[^a-z']/g, ''))).join(' ');
    return Object.values(p?.feel ?? {}).filter(f => f.v >= 8 && !isManner(f)).map(f => {
        const words = bare([f.label, f.about, ...(f.causes ?? []).map(c => c.text)].join(' '));
        const stir = live.some(x => overlap(x.what ?? x.text ?? '', words) >= 0.5) || touched(words);
        return { f, score: f.v + (stir ? 60 : 0) + (f.src === 'you' ? 40 : 0) - (f.src === 'old' ? 5 : 0) + FRESH_BONUS(f, now), stir };
    }).sort((a, b) => b.score - a.score);
}
// "Underneath for Easterman: guilty, clearly (the lie); drawn to Lamb, strongly (she stayed)."
export function feelLine(p, n, dial = 'measured', opts = {}) {
    const D = DIALS5[dial] ?? DIALS5.measured, all = rankFeel(p, opts);
    // The same feeling aimed at someone and unaimed (an old carried one) is said once, aimed.
    // 5.1.40: and the same feeling at the same person under two keys ("Lamb", "Lamb's work") is said once, the stronger.
    const who = f => first(f.about).replace(/['\u2019]s$/i, '').toLowerCase(), seen = new Set();
    // 5.1.40: a feeling at someone who isn't in the scene (a side character, his wife) goes only when the scene touches
    // it, and then says they aren't here, so it isn't taken out on whoever is (a grudge at another woman for what she
    // taught Lamb was played at Lamb). The main two always count as here.
    const here = name => !opts.present || [...opts.present, ...(opts.skip ?? [])].some(x => first(x).toLowerCase() === first(name).replace(/['\u2019]s$/i, '').toLowerCase());
    const away = f => f.about && f.aimed !== false && !here(f.about);
    const ranked0 = all.filter(({ f, stir }) => !away(f) || stir)
        .filter(({ f }) => f.about || !all.some(({ f: g }) => g !== f && g.id && g.id === f.id && g.about))
        .filter(({ f }) => { if (!f.id || !f.about) return true; const k = `${f.id}>${who(f)}`; if (seen.has(k)) return false; seen.add(k); return true; });
    // 5.1.50: standing feelings from the card (src old: possessive, obsessed, manic...) take at most two places while
    // the story has feelings of its own, so how he feels now (affectionate, happy, moved) is never pushed out by them.
    const OLD_MAX = Math.max(1, Math.floor(D.feel / 2)), storyOnes = ranked0.filter(({ f }) => f.src !== 'old');
    let olds = 0; const ranked = [];
    // While the story has feelings of its own, standing card feelings take at most OLD_MAX places
    // (the card itself already tells Claude who he is); a stirred one always counts.
    for (const r of ranked0) { if (ranked.length >= D.feel) break; if (r.f.src === 'old' && !r.stir && storyOnes.length && olds >= OLD_MAX) continue; if (r.f.src === 'old' && !r.stir) olds++; ranked.push(r); }
    if (!ranked.length) return { line: '', used: [] };
    const bits = ranked.map(({ f }) => {
        // 5.1.50: a label with its own object ("proud of someone") takes the name in its place: "proud of Lamb".
        const aim = f.about ? first(f.about).replace(/['\u2019]s$/i, '') : '', slot = /\b(?:someone|them)\b/i.test(f.label);
        const about = f.about && !slot ? ` ${/^(drawn|attracted|devoted|attached|close|loyal)/.test(f.label) ? 'to' : 'toward'} ${aim}` : '';
        const cause = f.causes?.[0]?.text ? ` (${short(f.causes[0].text, 60)})` : f.src === 'old' ? '' : '';
        // 5.1.40: a grudge that warmth has been wearing down says so, so it reads as fading, not as today's quarrel.
        const easing = f.eased && opts.now != null && opts.now - f.eased.at <= 6 ? ', easing' : '';
        return `${slot && aim ? f.label.replace(/\b(?:someone|them)\b/i, aim) : f.label}${about}${away(f) ? ` (${first(f.about).replace(/['\u2019]s$/i, '')} isn't here)` : ''}, ${BAND(f.v)}${easing}${cause}`;
    });
    const how = D.word ? `, ${D.word}` : '';
    return { line: `What ${n} feels${how}: ${bits.join('; ')}.`, used: ranked.map(x => x.f) };
}
// What is still live from the last reply, minus what a feeling line already carries.
// n: the focus character (their own items go without a name); also: other text already in the note (wants).
// 5.1.30: player = her character's name: what Claude guessed is open for her stays out (her feelings are hers to write).
// now = this position: an item reported again and again for more than 8 messages (about 4 replies) is let go.
export function liveLine(stirred = [], used = [], dial = 'measured', n = '', also = [], player = '', now = null) {
    const D = DIALS5[dial] ?? DIALS5.measured;
    const hers = x => player && x.who && (first(x.who).toLowerCase() === first(player).toLowerCase() || overlap(x.who, player) >= 0.5);
    stirred = stirred.filter(x => !hers(x) && !(now != null && x.since != null && now - x.since > 8));
    const said = [...used.map(f => [f.label, f.about, ...(f.causes ?? []).map(c => c.text)].join(' ')), ...also];
    const items = stirred.filter(x => !said.some(s => overlap(x.what, s) >= 0.6)).slice(0, D.items + 1);
    const mine = x => !x.who || (n && (overlap(x.who, n) >= 0.5 || first(n).toLowerCase() === first(x.who).toLowerCase()));
    return items.length ? `Still open from the last reply: ${items.map(x => `${mine(x) ? '' : `${first(x.who)}: `}${short(x.what, 70)}`).join('; ')}.` : '';
}
// Wants on the ladder. Only planned ones are things they're moving on; desires and considerations sit underneath.
// The wants ladder: planning and holding back always (they are live decisions); plain desire and considering only when
// the scene touches them or she set them. set: the wants she set herself ({ text, value }), read live from her settings:
// sent when touched, else only the strongest one now and then (turn % 4), so they stay present without nagging.
// 5.1.10: now = the chat position of this reply. A plan or a holding-back the story hasn't mentioned for 60 messages
// (about 30 replies) goes only when the scene touches it, so an old plan doesn't push itself into every reply forever.
export const WANT_STALE = 60;
export function wantsLine(p, n, dial = 'measured', touched = () => false, set = [], turn = 1, now = null) {
    const fresh = w => touched(w.text) || (!w.cold && (now == null || !(['planning', 'restraining'].includes(w.stage) && now - (w.since ?? w.at ?? now) > WANT_STALE)));
    const live = (p?.wants ?? []).filter(w => !['acted', 'dropped'].includes(w.stage)).filter(fresh);
    const mine = set.filter(x => x?.text && !live.some(w => overlap(w.text, x.text) >= 0.5));
    const strongest = mine.slice().sort((a, b) => (b.value ?? 0) - (a.value ?? 0))[0];
    const plan = live.filter(w => w.stage === 'planning'), held = live.filter(w => w.stage === 'restraining');
    const rest = [...live.filter(w => ['desire', 'considering'].includes(w.stage) && touched(w.text)),
        ...mine.filter(x => touched(x.text) || (x === strongest && turn % 4 === 0))];
    const max = (DIALS5[dial] ?? DIALS5.measured).items, parts = [];
    if (plan.length) parts.push(`means to ${listJoin(plan.slice(0, 2).map(w => short(w.text, 60)))}`);
    if (held.length) parts.push(`is holding back from ${listJoin(held.slice(0, 2).map(w => short(w.text, 60)))}`);
    if (rest.length) parts.push(`wants ${listJoin(rest.slice(0, max).map(w => toWant(short(w.text, 60))))}${rest.length > 1 && !plan.length ? ', without having decided anything' : ''}`);
    return parts.length ? `${n} ${parts.join('; ')}.` : '';
}
// "keep her" -> "to keep her"; "the money", "Lamb", "to leave" stay as they are.
const NOUNISH = /^(?:to|a|an|the|his|her|their|my|your|our|its|some|more|less|no|any|every|all|one|someone|something|anything|nothing|money|power|revenge|respect|control|love|peace|freedom|[A-Z])/;
const toWant = t => NOUNISH.test(t) ? t : `to ${t}`;
// Sore spots and fears (set by her) that this reply's lead-in touched: a circumstance, never a cue to react.
export function soreLine(hits = [], n) {
    if (!hits.length) return '';
    const sore = hits.filter(w => w.kind === 'button').map(w => short(w.text, 60)), fear = hits.filter(w => w.kind === 'fear').map(w => short(w.text, 60));
    const bits = [...(sore.length ? [`a sore spot of ${n}'s (${listJoin(sore)})`] : []), ...(fear.length ? [`${n}'s fear of ${listJoin(fear)}`] : [])];
    return `The player's message touches ${listJoin(bits)}, so it hits ${n} harder than it would someone else.`;
}
// Her character's own aims, as she set them: only when the scene touches one. They are hers to pursue.
export function herAimsLine(set = [], u, touched = () => false) {
    const hit = set.filter(x => x?.text && touched(x.text)).slice(0, 2);
    return hit.length ? `${u}'s own aims, as the player set them (hers to pursue): ${listJoin(hit.map(x => short(x.text, 60)))}.` : '';
}
// Imprints the scene touches (or deep ones, rarely): what experience taught them, as history.
export function imprintLine(p, n, touched = () => false, turn = 1) {
    const out = (p?.imprints ?? []).filter(m => m.n >= 2 && (touched(`${m.text} ${m.about}`) || (imprintStrength(m) === 'deep' && turn % 6 === 0)))
        .sort((a, b) => b.n - a.n).slice(0, 2);
    const kind = { expectation: 'has come to expect', conditioning: 'has learned to', association: 'connects', rationalisation: 'tells themself', sensitivity: 'is sore about', dependence: 'has come to depend on',
        trust: 'has learned about trusting', fixation: 'keeps coming back to', habit: 'tends to', principle: 'holds to' };
    return out.length ? `What experience has taught ${n}: ${out.map(m => `${kind[m.kind] ?? ''} ${short(m.text, 70)}`.trim()).join('; ')}.` : '';
}
// The weave: what feeds or strains what, underneath, for the people here. Only links the story has shown more than once,
// only when the scene or something still open touches one of its two ends (that is how stirring one thread brings up its
// neighbour: for this reply only, nothing is stored), at most two, newest first. Her character's links are readings and
// never go out. Said as context; nothing in it asks for a situation to show it.
export function weaveLine(links = [], names = [], { touched = () => false, stirred = [], same = (a, b) => a === b, call = first } = {}) {
    const live = s => touched(s) || stirred.some(x => touches(s, x.what) || touches(x.what, s));
    const out = links.filter(m => m.role !== 'user' && m.n >= 2 && names.some(n => same(m.who, n)) && (live(m.a) || live(m.b)))
        .sort((a, b) => b.at - a.at).slice(0, 2);
    if (!out.length) return '';
    const verb = { feeds: 'feeds', strains: 'strains', both: 'feeds and strains' };
    const one = m => `${call(m.who)}: ${short(m.a, 60)} ${verb[m.kind] ?? 'feeds'} ${short(m.b, 60)}${m.when ? ` (${short(m.when, 50)})` : ''}${m.misread ? `; ${call(m.who)} takes it for ${short(m.misread, 40)}` : ''}${m.suppressed ? `; ${call(m.who)} won't look at it` : ''}`;
    return `Underneath, what drives what: ${out.map(one).join('. ')}.`;
}
// Moments she marked to keep: one the scene touches (or the newest, now and then), as memory.
export function keptLine(kept = [], { touched = () => false, turn = 1, now = 0 } = {}) {
    const hit = [...kept].reverse().find(k => touched(k.text)) ?? (turn % 8 === 0 ? kept.at(-1) : null);
    if (!hit || now - hit.pos < 6) return '';
    return `A moment the player marked to keep, as memory, not something to repeat: ${short(hit.text, 160)} (reply ${hit.pos + 1}).`;
}
// The face shown to the people present, when the story has shown one, as circumstance.
// 5.1.30: only a face the story showed in the last 20 messages (about 10 replies); an old one stayed in every note.
export function faceLine(p, n, present = [], now = null) {
    const latest = new Map();
    for (const f of p?.faces ?? []) if (now == null || now - (f.at ?? now) <= 20) latest.set(String(f.to).toLowerCase(), f);
    const here = [...latest.values()].filter(f => present.some(x => String(x).toLowerCase().includes(first(f.to).toLowerCase()) || String(f.to).toLowerCase().includes(String(x).toLowerCase())));
    return here.length ? `With ${listJoin(here.map(f => first(f.to)))} here, ${n} has been showing ${listJoin(here.map(f => f.shows))}.` : '';
}
// How they're carrying themselves with people right now (masks, cruel streaks), strongest two: manner, not feeling.
export function mannerLine(p, n, touched = null) {
    // 5.1.51: a manner set only on the card (src old) goes when the moment touches it, or while the story has given
    // no feelings of its own yet; otherwise "right now" sent a card's cold or controlling streak into every warm scene.
    const all = Object.values(p?.feel ?? {}), story = all.some(f => f.src !== 'old' && !isManner(f) && f.v >= 8);
    const top = all.filter(f => f.v >= 20 && isManner(f) && (f.src !== 'old' || !story || !touched || touched(f.label ?? BY_ID[f.id]?.label ?? ''))).sort((a, b) => b.v - a.v).slice(0, 2);
    // 5.1.40: with how strongly, so a passing "controlling, a little" doesn't read like a settled habit.
    return top.length ? `How ${n} is with people right now: ${listJoin(top.map(f => `${f.label}${f.about ? ` toward ${first(f.about)}` : ''}, ${BAND(f.v)}`))}.` : '';
}
// Power, by kind, as circumstance: only the kinds the scene touches, and never "a struggle".
export function powerLines(power = [], names, touched = () => false) {
    const now = new Map();
    for (const x of power) { const k = `${x.who}|${x.over}|${x.kind}`; const was = now.get(k); now.set(k, { ...x, used: (was?.used ?? 0) + (x.act === 'used' ? 1 : 0), lost: x.act === 'lost' }); }
    // 5.1.40: only when the scene touches it. "Used in the last two replies" fed itself: the note said he holds authority,
    // he used it, the report said used, and the next note said it again.
    const live = [...now.values()].filter(x => !x.lost && touched(`${x.kind} ${x.why}`));
    return live.slice(0, 3).map(x => `${first(x.who)} holds ${x.kind === 'emotional' ? 'emotional sway' : x.kind === 'knowledge' ? 'what the other doesn\u2019t know' : x.kind} over ${first(x.over)}${x.why ? ` (${short(x.why, 50)})` : ''}.`);
}
// The two stories: how each one understands the two of them. Only the character's own goes out (hers, as Claude read
// it, is a reading and stays on her page). Sent when it shifted in the last few replies, when the scene touches it, or
// now and then, as his settled view, never as a fact about them.
export function storyLine(stories = [], n, { touched = () => false, turn = 1, now = 0, same = () => false } = {}) {
    const mine = stories.filter(x => same(x.who, n)).at(-1);
    if (!mine?.text) return '';
    return now - mine.at <= 4 || touched(mine.text) || turn % 6 === 0 ? `How ${n} sees the two of them now, in ${n}'s own understanding: ${short(mine.text, 150)}.` : '';
}
// What the two of them have: rituals, jokes, places, names, as settled history.
export function profileLine(entries = [], touched = () => false) {
    const seen = [], out = [];
    for (const e of [...entries].reverse()) { if (seen.some(s => overlap(s, e.text) >= 0.6)) continue; seen.push(e.text); if (touched(e.text) || e.kind === 'name') out.push(e); }
    return out.length ? `Between them: ${out.slice(0, 3).map(e => `${short(e.text, 70)}${e.standing === 'one' && e.whose ? ` (as ${first(e.whose)} sees it)` : ''}`).join('; ')}.` : '';
}

// Stress (char), version 5. Circumstance, not instruction: how strained, from what, and at the edge whether a push
// could tip it. A break happens only on the dice (engine/stress.js tip), and then the line says it has happened and how
// this person tends to break, leaving the form and size to the story. Coping ways are mentioned only while strained.
// s: stressNow() result. opts: { dial, breakLabels: ids -> labels }.
export function stressLines5(s, n, opts = {}) {
    if (!s) return [];
    const dial = opts.dial ?? 'measured', labels = opts.breakLabels ?? (ids => ids);
    const tends = (s.breaks ?? []).length ? listJoin(labels(s.breaks).map(x => String(x).toLowerCase())) : '';
    // 5.1.5: a condition said on its own line below isn't named again as a reason here.
    const condNames = new Set((s.conditions ?? []).map(c => String(c.label).toLowerCase()));
    const why = [...new Set([...(s.lingering ?? []).map(l => l.label), ...(s.weighing ?? [])])].filter(x => !condNames.has(String(x).toLowerCase())).slice(0, dial === 'vivid' ? 3 : 2);
    const because = why.length ? ` (${why.join(', ')})` : '';
    if (s.breaking) return [`${n} has hit breaking point this reply: what ${n} was holding comes out, the way ${n} breaks (${short(s.breaking, 140)}). How it looks is the story's call and it can be smaller than that; it passes within a reply or two and leaves its mark.`];
    if (s.after) return [`${n} is coming down from breaking point: what was said or done still stands, and over the next reply or two it costs ${n} something (tired, raw, ashamed, or trying to repair it, as fits ${n}).`];
    const out = [];
    const conds = (s.conditions ?? []).map(c => `${c.label.toLowerCase()} (until ${n} ${c.clear})`);
    if (s.edge) out.push(`${n} is at the edge${because}: still holding it, and a real push could tip it${tends ? ` (${n} tends to break by ${tends})` : ''}.`);
    else if (s.level >= 1 && (dial !== 'subtle' || s.level >= 2)) out.push(`${n} is ${s.word}${because}.`);
    // 5.1.30: at any level: below level 1 Claude never heard of them, so nothing in the story could clear them.
    if (conds.length) out.push(`${n} stays ${listJoin(conds)}.`);
    if ((s.level >= 2 || s.edge) && (s.coping || opts.hobby)) out.push(`When strained, ${n} usually ${[s.coping ? `either ${s.coping}` : '', opts.hobby ? `${s.coping ? 'or ' : ''}turns to ${opts.hobby}` : ''].filter(Boolean).join(', ')}.`);
    const need = s.needs?.[0];
    if (need?.without) out.push(`${n} has gone a while without ${need.label} and feels it.`);
    else if (s.costOf) out.push(`${n} is still paying for the ${s.costOf}, in body or mood.`);
    else if (need && s.level >= 1 && dial === 'vivid') out.push(`The ${need.label} takes more than it used to.`);
    return out;
}

// Cravings (her per-character switch): a strong turn-on unmet for a stretch of story time. Said when it starts, when
// the scene touches it, and otherwise one reply in three; met, it's said once that it's met. Never what to do about it.
// react: reactions() result. Labels come from the turn-on catalogue (TURN_BY_ID[id].noun).
export function cravingLine5(react, n, touched = () => false, turn = 1) {
    if (!react) return '';
    const noun = id => String(TURN_BY_ID[id]?.noun ?? TURN_BY_ID[id]?.label ?? id).toLowerCase();
    const met = [...(react.cravingMet ?? [])];
    if (met.length) return `${n} finally got ${listJoin(met.map(noun))} after going without, and feels the relief.`;
    const live = [...(react.craving?.keys?.() ?? [])].filter(id => react.cravingNew?.has(id) || touched(noun(id)) || turn % 3 === 0);
    return live.length ? `${n} has gone without ${listJoin(live.map(noun))} for a while and wants it.` : '';
}
