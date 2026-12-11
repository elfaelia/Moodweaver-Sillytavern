// Crimes and heat (2.0.64). What someone has done that the law would want them for, and how much heat is on them.
// No dice and no random catches: heat only shapes how carefully they act, and at its highest lets the story bring the
// outside world in when it fits. Nobody is caught unless the story plainly writes it or you tap Caught.
// The story logs a crime on the hidden line ("crimes: murder the drifter / nobody / clean / Ellie helped") only when
// one happens or moves; crimes you type go one a line in the same shape. Read back from the chat each time, so a
// swipe takes a crime with it. Data and pure functions; app/replies.js feeds them.
import { pt } from './util.js';
import { secretKey } from './secrets.js';

// [id, label, weight, words that name it]. Weight is how much heat one brings before anything else counts.
export const CRIME_KINDS = [
    ['murder', 'Murder', 45, /\b(?:murder\w*|kill\w*|slain|slew|strangl\w*|shot dead|stabbed to death|poison\w*|manslaughter|homicide)\b/i],
    ['kidnapping', 'Kidnapping', 35, /\b(?:kidnap\w*|abduct\w*|held captive|holding captive|captive|imprison\w*|locked up)\b/i],
    ['experiment', 'Experiments on people', 30, /\b(?:experiment\w*|test subject|unconsenting|unethical procedure|human trial)\b/i],
    ['arson', 'Arson', 22, /\b(?:arson|set fire|burned down|torched)\b/i],
    ['disposal', 'Hiding a body', 20, /\b(?:body|bodies|buried|dumped|dismember\w*|disposal|disposed)\b/i],
    ['torture', 'Torture', 35, /\b(?:tortur\w*)\b/i],
    ['trafficking', 'Trafficking people', 40, /\b(?:traffick\w*|sold (?:her|him|them|girls|women)|selling (?:girls|women|people))\b/i],
    // 3.11.0: drugging someone (how Mark kidnaps), before Drugs so "drugged" isn't read as dealing.
    ['drugging', 'Drugging someone', 20, /\b(?:drugg(?:ed|ing|s)|spiked|roofie\w*|sedat(?:ed|ing)|chloroform\w*|slipped (?:something|a pill|pills) into|knocked (?:her|him|them) out with)\b/i],
    ['assault', 'Assault', 18, /\b(?:assault\w*|beat\w*|attack\w*|stabb\w*|shot|maimed|battered|hurt)\b/i],
    ['blackmail', 'Blackmail', 15, /\b(?:blackmail\w*|extort\w*)\b/i],
    ['fraud', 'Fraud', 12, /\b(?:fraud|forg\w*|embezzl\w*|swindl\w*|con job|scam\w*|bribe\w*)\b/i],
    ['drugs', 'Drugs', 10, /\b(?:deal\w*|drug\w*|dope|smuggl\w*|trafficking|selling)\b/i],
    ['stalking', 'Stalking', 8, /\b(?:stalk\w*|follow(?:ed|ing) (?:her|him|them) home|spying on|peeping|watch(?:ed|ing) (?:her|him|them) through)\b/i],
    ['theft', 'Theft', 10, /\b(?:theft|steal\w*|stole\w*|rob\w*|burgl\w*|broke in|break-in|pickpocket\w*|car theft)\b/i],
];
const KIND_BY = Object.fromEntries(CRIME_KINDS.map(k => [k[0], k]));
export const crimeLabel = id => KIND_BY[id]?.[1] ?? 'Crime';
// 3.13.0: one crime can lead into others (kidnapping, then murder, then hiding a body; drugging, then kidnapping).
// chain: the kinds that followed, in order. kindsOf gives them all; crimeName names the whole run.
export const kindsOf = c => [c?.kind, ...(c?.chain ?? [])].filter(Boolean);
export const crimeName = (c, sep = ', then ') => kindsOf(c).map((k, i) => { const l = crimeLabel(k); return i && sep.startsWith(',') ? l.toLowerCase() : l; }).join(sep);
const kindId = w => { const t = String(w ?? '').trim().toLowerCase(); return CRIME_KINDS.find(k => k[0] === t || k[1].toLowerCase() === t)?.[0] ?? CRIME_KINDS.find(k => k[3].test(t))?.[0]; };
export const cleanChain = (v, head) => { const out = []; for (const x of Array.isArray(v) ? v : String(v ?? '').split(/\s*(?:,|;|\bthen\b|->|\u2192)\s*/i)) { const k = kindId(x); if (k && k !== (out.at(-1) ?? head) && out.length < 5) out.push(k); } return out; };
// Who would come looking for the victim, and how much loose ends weigh.
export const LOOKS = [['nobody', 'Nobody looks', 0.35], ['someone', 'Someone might', 1], ['many', 'People will look', 1.8]];
export const ENDS = [['clean', 'Clean', 0.6], ['loose', 'Loose ends', 1], ['evidence', 'Evidence left', 1.6]];
export const HER = [['unaware', 'Unaware'], ['suspects', 'Suspects'], ['knows', 'Knows'], ['helped', 'Helped']];
export const CRIME_STATES = [['hidden', 'Hidden'], ['suspected', 'Suspected'], ['known', 'Known'], ['caught', 'Caught']];
// How they see what they've done (2.0.67), on the profile; From who they are reads their traits. Worth it: a cause,
// an obsession or their art justifies it (Mark and his photographs), so it barely weighs on them; Nothing wrong: no
// conscience about it at all. One short line goes with the crime list so the story writes them that way.
export const VIEWS = [['auto', 'From who they are'], ['guilty', 'Knows it\u2019s wrong'], ['worth', 'Worth it'], ['fine', 'Sees nothing wrong']];
const VIEW_FINE = ['psychopathic', 'sociopathic', 'sadistic_personality'];
const VIEW_WORTH = ['fanatic', 'obsessive_personality', 'narcissistic', 'believes_own_lies', 'delusional', 'fixated', 'mad_scientist', 'ends_justify_means', 'pragmatic_villain'];
// Money crimes are just business to someone in that line of work (Kenny and his dealing), whatever else weighs on them.
const MONEY_KINDS = new Set(['drugs', 'theft', 'fraud', 'blackmail']), VIEW_MONEY = ['drug_dealer', 'con_artist', 'ruthless_ambition', 'materialistic', 'mob_boss', 'debt_collector', 'enforcer', 'turf_minded'];
// crime: one crime, whose own pick (on its card) wins over the person's.
export function crimeView(st, crime = null) {
    const ok = v => v && v !== 'auto' && VIEWS.some(x => x[0] === v);
    if (ok(crime?.view)) return crime.view;
    const v = st?.crimeView; if (ok(v)) return v;
    const has = id => (st?.moods?.[id] ?? 0) >= 41;
    return VIEW_FINE.some(has) ? 'fine' : VIEW_WORTH.some(has) || (crime && MONEY_KINDS.has(crime.kind) && VIEW_MONEY.some(has)) ? 'worth' : 'guilty';
}
// Protection: who has their back. Strong (an institution, the times) keeps heat low and lets it cool fast.
export const COVERS = [['none', 'None', 1, 60], ['some', 'Some', 0.6, 40], ['strong', 'Strong', 0.3, 20]];

const tagOf = (t, list, res) => { for (let i = 0; i < res.length; i++) if (res[i].test(t)) return list[i][0]; return null; };
const LOOK_RE = [/\b(?:nobody|no one|no-one|none)\b/i, /\b(?:someone|some)\b/i, /\b(?:many|people will|everyone|missed)\b/i];
const ENDS_RE = [/\bclean\b/i, /\bloose\b/i, /\b(?:evidence|witness\w*|traces?)\b/i];
const HER_RE = [/\bunaware\b/i, /\bsuspects?\b/i, /\bknows?\b/i, /\b(?:helped|helps|helping|accomplice)\b/i];
const STEP = /\b(suspected|known|caught|arrested|hidden)\.?$/i;
const STOP = new Set(['the', 'and', 'a', 'an', 'of', 'from', 'with', 'his', 'her', 'their', 'to', 'in', 'at', 'on', 'for', 'by']);
const wordsOf = t => String(t ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));

// One item ("murder the drifter / nobody / clean / Ellie helped", or "kidnapping Chloe suspected") \u2192 a crime or a step.
export function parseCrime(item) {
    const parts = String(item ?? '').split('/').map(s => s.trim()).filter(Boolean); if (!parts.length) return null;
    let head = parts[0];
    const step = head.match(STEP);
    if (step && parts.length === 1) return { step: /arrested/i.test(step[1]) ? 'caught' : step[1].toLowerCase(), words: wordsOf(head.slice(0, step.index)) };
    const first = head.split(/\s+/)[0].toLowerCase().replace(/:$/, '');
    let kind = CRIME_KINDS.find(k => k[0] === first || k[1].toLowerCase() === first)?.[0];
    if (kind) head = head.slice(first.length).replace(/^[\s:]+/, ''); else kind = CRIME_KINDS.find(k => k[3].test(head))?.[0] ?? 'other';
    // 2.0.68: an optional "victim: name" part (the Add a crime form writes one).
    const vi = parts.findIndex((p, i) => i > 0 && /^victims?\s*:/i.test(p)), victim = vi > 0 ? parts[vi].replace(/^victims?\s*:\s*/i, '').slice(0, 160) : '';
    // 3.11.0: several victims in one crime ("victims: Kate, Rachel and Max") count as that many, without five lines.
    const victims = victim.split(/\s*(?:,|;|\band\b|&)\s*/i).map(v => v.trim()).filter(Boolean).slice(0, 12);
    const pastIdx = parts.findIndex((p, i) => i > 0 && /^past$/i.test(p));
    // 3.13.0: "then: murder, hiding a body" chains what followed onto this crime.
    const ti = parts.findIndex((p, i) => i > 0 && /^then\s*:?/i.test(p)), chain = ti > 0 ? cleanChain(parts[ti].replace(/^then\s*:?\s*/i, ''), kind) : [];
    const rest = parts.slice(1).filter((_, i) => i + 1 !== vi && i + 1 !== pastIdx && i + 1 !== ti).join(' ');
    if (kind === 'other' && wordsOf(head).length + wordsOf(victim).length < 2) return null;
    return { kind, chain, victim, victims, count: Math.max(1, victims.length), past: pastIdx > 0 || undefined, what: [head, victim && !head.toLowerCase().includes(victim.toLowerCase()) ? victim : ''].filter(Boolean).join(', ').slice(0, 160), look: tagOf(rest, LOOKS, LOOK_RE), ends: tagOf(rest, ENDS, ENDS_RE), her: tagOf(rest, HER, HER_RE),
        key: secretKey(`${kind} ${head}${victim ? ` ${victim}` : ''}`), words: wordsOf(`${head} ${victim}`) };
}
// Typed crimes, one a line.
export const cleanCrimes = v => String(v ?? '').replace(/[<>]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim().slice(0, 800);
// Your taps on one crime: { key: { look, ends, her, state, pos } }, at most 30.
export function cleanCrimeSet(v) {
    const out = {}, ok = (x, list) => list.some(([id]) => id === x) ? x : undefined;
    for (const [k, x] of Object.entries(v && typeof v === 'object' ? v : {}).slice(0, 30)) {
        if (!/^[a-z0-9]{1,12}$/.test(k) || !x || typeof x !== 'object') continue;
        const y = { look: ok(x.look, LOOKS), ends: ok(x.ends, ENDS), her: ok(x.her, HER), state: ok(x.state, CRIME_STATES), view: ok(x.view, VIEWS), gone: x.gone === true || undefined, pos: Number.isFinite(x.pos) ? x.pos : -1,
            when: ['now', 'past'].includes(x.when) ? x.when : undefined, acc: cleanAcc(x.acc), chain: Array.isArray(x.chain) ? cleanChain(x.chain) : undefined };
        out[k] = Object.fromEntries(Object.entries(y).filter(([, v2]) => v2 !== undefined));
    }
    return out;
}
// 3.11.0 accomplices: { name: loyalty }, names from the cast or typed, at most four.
export const LOYALTY = [['loyal', 'Loyal'], ['wavering', 'Wavering'], ['flip', 'Would talk']];
export function cleanAcc(v) {
    const out = Object.entries(v && typeof v === 'object' ? v : {}).map(([k, x]) => [String(k).replace(/[<>\n]/g, '').trim().slice(0, 40), LOYALTY.some(l => l[0] === x) ? x : 'loyal']).filter(([k]) => k).slice(0, 4);
    return out.length ? Object.fromEntries(out) : undefined;
}
// logged: [{ pos, item }] from the chat (oldest first); typed: the text box; set: your taps. Steps from the chat move
// the crime they name (most words in common); a tap made after a step wins over it.
export function crimeList(logged = [], typed = '', set = {}) {
    const out = [], byKey = new Map();
    const add = (c, pos, by, line = -1) => { if (!c || c.step || byKey.has(c.key)) return; const x = { ...c, pos, by, line, state: 'hidden', stateAt: pos, last: pos, chainAt: c.chain.map(() => pos) }; byKey.set(c.key, x); out.push(x); };
    // 3.13.0: a crime the story logs against the same victim as one already listed, of a kind not yet in it, is what
    // happened next (kidnapped Chloe, then killed her), so it joins that crime instead of starting a second one.
    const follows = c => { if (!c.words.length) return null; for (const x of [...out].reverse()) { if (x.state === 'caught' || x.past || kindsOf(x).includes(c.kind)) continue;
        if (c.words.filter(w => x.words.includes(w)).length >= Math.min(2, c.words.length, x.words.length)) return x; } return null; };
    cleanCrimes(typed).split('\n').forEach((line, i) => add(parseCrime(line), -1, 'you', i));
    for (const { pos, item } of logged) {
        const c = parseCrime(item); if (!c) continue;
        if (!c.step) { const was = byKey.get(c.key) ?? follows(c);
            if (was && was.key !== c.key) { for (const k of [c.kind, ...c.chain]) if (!kindsOf(was).includes(k)) { was.chain = [...was.chain, k].slice(0, 5); was.chainAt = [...was.chainAt, pos].slice(0, 5); } was.last = Math.max(was.last, pos); byKey.set(c.key, was); }
            if (was) { for (const k of ['look', 'ends', 'her']) if (c[k]) was[k] = c[k]; } else add(c, pos, 'story'); continue; }
        let best = null, score = 0;
        for (const x of out) { const n = c.words.filter(w => x.words.some(y => y === w || (w.length > 4 && y.startsWith(w.slice(0, 5))))).length; if (n > score) { best = x; score = n; } }
        if (best) { best.state = c.step; best.stateAt = pos; }
    }
    return out.filter(x => !set[x.key]?.gone).map(x => { const mine = set[x.key] ?? {}, later = (mine.pos ?? -1) >= (x.stateAt ?? -1);
        return { ...x, look: mine.look ?? x.look ?? 'someone', ends: mine.ends ?? x.ends ?? 'loose', her: mine.her ?? x.her ?? 'unaware', view: mine.view ?? 'auto', state: mine.state && later ? mine.state : x.state,
            when: mine.when ?? (x.past ? 'past' : 'auto'), acc: mine.acc ?? {}, chain: mine.chain ?? x.chain, chainAt: mine.chain ? mine.chain.map(k => x.chainAt[x.chain.indexOf(k)] ?? x.pos) : x.chainAt }; });
}

// What makes them better or worse at not getting caught. Skills at 5+ (or -3 and under, the other way); traits at 41+.
const COOL = ['methodical', 'logical', 'cunning', 'cold_calculator', 'cold_blooded', 'manipulator', 'con_artist', 'charismatic', 'suave', 'glamouring', 'mask_of_sanity', 'secretive', 'deceitful', 'patient', 'cautious'];
const HOT = ['impulsive', 'reckless', 'careless', 'hot_headed', 'volatile', 'explosive_rage', 'compulsive_liar'];
const SKILLS = ['lying', 'stealth', 'masking_emotions', 'lockpicking', 'body_disposal', 'disguise', 'forgery', 'con_artistry', 'bribery', 'hiding', 'surveillance', 'captivity', 'drugging', 'medicine', 'surgery'];
export function coverOf(st) {
    const v = id => st?.moods?.[id] ?? 0, sk = id => Number(st?.skills?.[id]) || 0;
    const cool = COOL.filter(id => v(id) >= 41).length + SKILLS.filter(id => sk(id) >= 5).length, hot = HOT.filter(id => v(id) >= 41).length + SKILLS.filter(id => sk(id) <= -3).length;
    return { factor: Math.min(1.5, Math.max(0.5, 1 - 0.08 * cool + 0.12 * hot)), cool: cool > hot };
}
// Heat 0-100 now. now: the newest chat position.
export const HEAT_LEVELS = [[80, 3, 'red hot'], [55, 2, 'real heat'], [25, 1, 'some risk'], [0, 0, 'quiet']];
// 3.5.6: dial: the story's dials (Whose side the odds are on, How much people notice) scale how fast heat builds.
// 3.11.0 review: what's left behind counts as evidence (each live item keeps the trail warm, police-held items press
// hard), several victims count as several, accomplices who might talk add risk, and past crimes weigh lightly.
// Returns the parts too, so the Crime page can say where the heat comes from.
export const isPast = (c, now = 0, half = 40) => c.when === 'past' || (c.when !== 'now' && c.state === 'hidden' && c.pos >= 0 && now - Math.max(c.pos, c.last ?? -1) > half * 4 && !(c.ev?.live));
// 5.1.30: suspicion, knowledge and police evidence cool slowly with nothing new (three times the cover's half-life) down
// to about a third: the law still knows and it stays a threat, but a known crime from long ago no longer reads as real
// heat for good (and strains them every reply).
const cooled = (c, now, half) => { const since = Math.max(0, now - Math.max(c.stateAt ?? c.pos ?? 0, c.last ?? -1, c.ev?.at ?? -1)); return Math.max(0.35, 0.5 ** (since / (half * 3))); };
export function crimeHeat(crimes = [], st = {}, coverId = 'none', now = 0, dial = 1) {
    const [, , mult, half] = COVERS.find(c => c[0] === coverId) ?? COVERS[0], cover = coverOf(st), seen = {}, parts = [];
    let heat = 0;
    for (const c of [...crimes].sort((a, b) => a.pos - b.pos)) {
        if (c.state === 'caught') continue;
        // 3.13.0: what followed adds most of its own weight (kidnapping then murder is worse than either).
        const k = seen[c.kind] = (seen[c.kind] ?? 0) + (c.count ?? 1), w = (KIND_BY[c.kind]?.[2] ?? 12) + 0.6 * (c.chain ?? []).reduce((t, x) => t + (KIND_BY[x]?.[2] ?? 12), 0), many = 1 + 0.6 * ((c.count ?? 1) - 1);
        const live = c.ev?.live ?? 0, police = c.ev?.police ?? 0;
        const look = LOOKS.find(l => l[0] === c.look)?.[2] ?? 1, tagged = ENDS.find(e => e[0] === c.ends)?.[2] ?? 1, ends = live ? Math.max(tagged, Math.min(1.8, 1 + 0.2 * live)) : tagged;
        const age = c.pos < 0 ? half * 2 : Math.max(0, now - Math.max(c.pos, c.last ?? -1)), fade = 0.5 ** (age / half), past = isPast(c, now, half) ? 0.3 : 1;
        const risk = Object.values(c.acc ?? {}).reduce((t, l) => t + (l === 'flip' ? 10 : l === 'wavering' ? 4 : 0), 0);
        const v = (w * look * ends * Math.min(3, many * (1 + 0.25 * (k - (c.count ?? 1)))) * cover.factor * fade * dial + risk * dial) * mult * past
            + ((c.state === 'suspected' ? 20 : c.state === 'known' ? 40 : 0) + 25 * police) * mult * cooled(c, now, half);
        heat += v; parts.push({ key: c.key, v: Math.round(v) });
    }
    const v = Math.round(Math.min(100, heat));
    return { value: v, level: HEAT_LEVELS.find(([m]) => v >= m)[1], word: HEAT_LEVELS.find(([m]) => v >= m)[2], cool: cover.cool, parts: parts.sort((a, b) => b.v - a.v) };
}

// The lines Claude reads, for the character. Nothing while it's quiet and the scene isn't near a crime.
const CAUGHT_FOR = 16;
export const near = (c, scene) => { const t = ` ${String(scene ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ')} `; return c.words.filter(w => t.includes(` ${w}`)).length >= Math.min(2, c.words.length) || KIND_BY[c.kind]?.[3].test(scene); };
const herWord = (c, u) => c.her === 'helped' ? `${u} helped` : c.her === 'knows' ? `${u} knows` : c.her === 'suspects' ? `${u} suspects` : '';
export function crimeLines({ crimes = [], heat, n, u, scene = '', said = null, now = 0, pressure = 'fit', st = {} }) {
    const out = [], caught = crimes.filter(c => c.state === 'caught' && now - c.stateAt <= CAUGHT_FOR);
    for (const c of caught) out.push(`${pt(n)} has been caught for ${pt(crimeName(c).toLowerCase())} (${pt(c.what)}). The story goes on from there, with what that costs.`);
    // 3.4.1: only the player's newest message brings a crime near. The scene also holds the character's own recent
    // replies, and counting those let one callback (Chloe) trigger the next, every reply, as a loop.
    // 3.11.0: past crimes stay out unless the player's words touch one.
    const all = crimes.filter(c => c.state !== 'caught'), touched = all.filter(c => near(c, said ?? scene)), open = all.filter(c => !isPast(c, now) || touched.includes(c));
    const echoed = said !== null && !touched.length && open.some(c => near(c, scene));
    if (!open.length || (heat.level < 1 && !touched.length)) return out;
    // 3.4.0: with nothing the player said touching them, crimes come up now and then (one reply in three at low
    // heat, one in two when the heat is real), so a callback reads as a callback and not a refrain. 3.4.1: never
    // straight after the character's own replies already came back to one.
    // 3.6.4: Chloe still came up mid-dance at one bar of heat. With nothing the player said touching it, a crime now
    // stays out of the note entirely below real heat, and at real heat goes one reply in three. The resting line no
    // longer names what was done, since naming it kept it in mind.
    // 3.6.6: and at real heat only once in a long while (every 15 replies, every 10 when red hot), since a scene can
    // run 20 replies or more without any reason to think of it.
    if (!touched.length && (echoed || heat.level < 2 || Math.floor(now / 2) % (heat.level >= 3 ? 10 : 15) !== 0)) {
        if (echoed) out.push(`${pt(n)}'s recent replies already came back to what ${pt(n)} did; this reply rests it and stays on what's in front of ${pt(n)} now.`);
        return out;
    }
    const accLine = c => { const a = Object.entries(c.acc ?? {}); return a.length ? `; ${a.map(([nm, l]) => `${pt(nm)} helped${l === 'flip' ? (heat.level >= 2 ? ' and could talk under this heat' : ' and might talk if pressed') : l === 'wavering' ? ' and is wavering' : ''}`).join(', ')}` : ''; };
    const show = (heat.level >= 1 ? open : touched).slice(-4).map(c => `${pt(crimeName(c).toLowerCase())}${(c.count ?? 1) > 1 ? ` (${c.count} people)` : ''}: ${pt(c.what)}${isPast(c, now) ? ', long ago' : ''}${accLine(c)}${c.look === 'nobody' ? ', and nobody is looking' : c.look === 'many' ? ', and people are looking' : ''}${herWord(c, u) ? `; ${herWord(c, u)}` : ''}${c.state === 'suspected' ? '; someone suspects' : c.state === 'known' ? '; the law knows it was them' : ''}${crimeView(st, c) === 'worth' ? `; worth it to ${pt(n)}` : crimeView(st, c) === 'fine' ? `; ${pt(n)} sees nothing wrong in it` : ''}`);
    out.push(`Crimes ${pt(n)} hasn't been caught for: ${show.join('. ')}.`);
    if (heat.level === 0) out.push(`It's quiet; ${pt(n)} covers it the way ${pt(n)} would if it comes near.`);
    else if (heat.level === 1) out.push(`The risk sits at the back of ${pt(n)}'s mind: ${pt(n)} takes care, keeps the story straight and steers talk away, as well as ${pt(n)}'s skills and nature allow. It stays off the page unless something in the scene brings it near.`);
    else out.push(`The heat is real now: ${pt(n)} is ${heat.cool ? 'colder and more careful' : 'on edge and slipping'}, covers tracks, keeps alibis ready and watches anyone who asks questions. Thoughts of it surface when something brings it near, not every reply.`);
    // 3.6.0: 'red' (Follows the story on Easy to fool) waits for red hot.
    const press = pressure === 'more' ? heat.level >= 1 : pressure === 'fit' ? heat.level >= 2 : pressure === 'red' ? heat.level >= 3 : false;
    if (press) out.push(`When it fits the scene, the outside world can start to press in, in ways that fit the time and place. Nothing ends on its own, and no one stumbles on the truth by chance.`);
    return out;
}

// 3.11.0: crimes who someone is suggests, as taps on the Crime page: [kind, why]. Skills at 3+, traits and facts at 41+.
const SUGGEST = [['murder', ['trained_killer', 'ambush_killer', 'killer', 'serial_killer', 'hitman', 'cold_blooded', 'poisoner']], ['kidnapping', ['captor', 'captivity', 'kidnapper']],
    ['drugging', ['drugging', 'poisoner', 'pharmacology']], ['stalking', ['stalking', 'surveillance', 'voyeur', 'obsessive_love', 'stalker']], ['disposal', ['body_disposal']],
    ['torture', ['torture', 'sadistic_personality', 'sadistic']], ['drugs', ['drug_dealer', 'dealer']], ['fraud', ['con_artist', 'con_artistry', 'forgery', 'bribery', 'swindler']],
    ['theft', ['lockpicking', 'thief', 'pickpocketing', 'burglar']], ['blackmail', ['blackmailer', 'extortion']], ['experiment', ['mad_scientist', 'unethical_scientist']], ['assault', ['explosive_rage', 'violent', 'brawler', 'hot_headed']]];
export function suggestCrimes(st, crimes = []) {
    const have = new Set(crimes.flatMap(kindsOf)), v = id => Math.max(st?.moods?.[id] ?? 0, (Number(st?.skills?.[id]) || 0) >= 3 ? 61 : 0);
    return SUGGEST.filter(([k, ids]) => !have.has(k) && ids.some(id => v(id) >= 41)).map(([k]) => k).slice(0, 6);
}

