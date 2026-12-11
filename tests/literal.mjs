// 5.0 the literal-reading checker (design: "Written for a literal reader"). Builds the note with the Moodweaver 5
// switch on for a busy chat and lists every line a literal reader could take as an order to perform: orders about
// feelings or behaviour, "every reply" / "always", lists of ways to show something, numbers that read as amounts, and
// the same item twice. It fails on findings in the parts Moodweaver 5 owns (the report request and the v5 lines) and
// lists the rest as known debt for later steps. Run: node tests/literal.mjs [--all]
import { C, S, R, reset, user, bot, rec, note, ch, meta, w } from './qa/sim.mjs';
const CHAT = await import('../app/chat.js');
const RULES = [
    ['order about feelings or behaviour', /\b(?:make (?:it|him|her|them)\b|let (?:it|the feeling) (?:land|show)|must (?:show|feel|act)|has to (?:show|feel)|show (?:it|this|that) (?:in|through)|should (?:show|feel|act))/i],
    ['every reply / always', /\b(?:every reply|each reply|always)\b/i],
    ['list of ways to show', /\b(?:shows?|comes? out|leaks?) (?:in|through|as) [^.;]{0,40},[^.;]{0,40},[^.;]{0,40}(?:,| or | and )/i],
    ['number as an amount', /(?:^|[^\w])[+-]\d{1,2}\b(?! ?(?:replies|hours|years|days))/],
];
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41, a psychiatrist in 1960. He is married.' };

const st = CHAT.getState(ch()), me = CHAT.getUserState();
Object.assign(st.moods, { possessive: 70, obsessed: 60, control_freak: 65, repressed: 60 }); st.enabled = true; me.enabled = true;
st.copes = ['work', 'control']; st.mask = { ids: ['charming'], hold: 70 };
user('Lamb sits on the edge of the bed, a book open on her knees.'); rec();
R.bondData(ch()); meta().bond['char:easterman.png'].on = true;
const beats = [
    'moment: Easterman came back late and lied about the hospital | meant: Easterman: keep her calm | landed: Doctor Easterman: guilty strongly / the lie; Doctor Easterman: uneasy clearly at his wife / she phoned | stirred: Easterman: the lie; Easterman: his wife calling | stress: up clearly',
    'moment: they ate in silence | landed: Doctor Easterman: tense a little / the silence | stirred: Easterman: the lie | want: Easterman: tell her the truth / considering',
    'moment: he read beside her | landed: Doctor Easterman: calm clearly / her reading | stirred: Easterman: the lie',
];
let last;
for (const b of beats) { bot('He moves about the room.' + w(b)); rec(); user('Lamb turns a page.'); rec(); last = await note(); }
const OWN = /^(?:moment|meant|landed|stirred|want|sides): |^Behind what |^Still live from |^None of this asks|^End every reply with a hidden line for Moodweaver, a short record/;
const lines = `${last.guide}\n${last.note}`.split('\n').map(l => l.trim()).filter(Boolean);
const found = [];
const FORMAT = /hidden line|<!-- weave|Info board|the board/i; // formatting may say every reply
for (const l of lines) for (const [name, rx] of RULES) if (rx.test(l) && !(name === 'every reply / always' && FORMAT.test(l))) found.push({ own: OWN.test(l), name, line: l.length > 160 ? `${l.slice(0, 157)}...` : l });
const seen = new Map(); for (const l of lines.filter(l => l.length > 40)) seen.set(l, (seen.get(l) ?? 0) + 1);
for (const [l, k] of seen) if (k > 1) found.push({ own: OWN.test(l), name: 'said twice', line: l.slice(0, 160) });
const own = found.filter(f => f.own), debt = found.filter(f => !f.own);
for (const f of own) console.log('FAIL', f.name, '::', f.line);
if (process.argv.includes('--all')) for (const f of debt) console.log('debt', f.name, '::', f.line);
console.log(`literal: ${own.length} in Moodweaver 5 lines, ${debt.length} older lines to rework later (--all lists them)`);
process.exit(own.length ? 1 : 0);
