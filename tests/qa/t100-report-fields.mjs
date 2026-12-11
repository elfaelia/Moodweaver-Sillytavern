// 5.1.45: every field the version 5 hidden line asks for must land somewhere (a regression guard after the wants
// field was silently dropped from 5.1.32 to 5.1.42). other: and self: now reach the note too.
import { C, reset, user, bot, rec, ch, w, note, CH } from './sim.mjs';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true }); C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CH.getState(ch()); st.enabled = true; st.gender = 'he'; const me = CH.getUserState(); me.enabled = true; me.gender = 'she';
user('Lamb tells him she read his files, and that she hates the ward. She says she trusts him anyway.'); rec();
const H = 'moment: Lamb confesses she read his files; Easterman and Lamb in the office | meant: Doctor Easterman: frighten her into silence | landed: Doctor Easterman: betrayed strongly at Lamb / she read his files | stirred: Doctor Easterman: whether she told anyone | want: Doctor Easterman: lock the files away / planning | sides: Doctor Easterman trust down clearly (she read his files) | learned: Doctor Easterman: she goes through his things (expectation) | power: Doctor Easterman over Lamb: knowledge gained (her secret) | us: ritual: tea at nine (shared) | story: Doctor Easterman: she is his to protect, even from herself | links: Doctor Easterman: guilt feeds protective | propose: Glass Cage (both) | needs: hunger low | facts: drunk | secrets: new Easterman: he falsified the trial results | stress: up clearly | used: Doctor Easterman: Intimidation | remember: Lamb confessed she read his files | unresolved: Doctor Easterman: betrayed at Lamb / the files | face: Doctor Easterman to Lamb: calm | self: Doctor Easterman: "I am a man of science" | offscreen: the board reviews the trial | knows: Doctor Easterman knows Lamb read the files (told by Lamb) | did: Doctor Easterman: a new rule, the office stays locked | other: Doctor Easterman: he moved the files to the safe';
bot('He goes very still.' + w(H)); rec();
const W = await import('../../app/v5/world.js'), V = await import('../../app/v5/view.js'), R = await import('../../app/replies.js'), M = await import('../../app/model.js');
const Wd = W.worldFor(ch()), p = V.person5(Wd, 'char');
ok(Wd.moments.some(m => /read his files/.test(m.text) && m.meant.length), 'moment + meant');
ok(Object.values(p.feel).some(f => f.id === 'betrayed' && f.about === 'Lamb'), 'landed');
ok(Wd.stirred.some(x => /told anyone/.test(x.what)), 'stirred');
ok(p.wants.some(x => x.stage === 'planning'), 'want');
ok(M.dials(ch()).find(d => d.key === 't')?.char.now < 0, 'sides');
ok(p.imprints.length === 1, 'learned');
ok(Wd.power.length === 1, 'power');
ok(Wd.profile.some(x => /tea at nine/.test(x.text)), 'us');
ok(Wd.stories.length === 1, 'story');
ok(Wd.links.length === 1, 'links');
ok(Wd.proposals.length === 1, 'propose');
ok((p.facts.on.drunk?.v ?? 0) > 0, 'facts');
ok(R.secretsNow(ch(), C.chat)?.mine?.some(x => /falsified/.test(x.text)), 'secrets');
ok((R.stressNow(ch(), C.chat)?.value ?? 0) > 0, 'stress');
ok(p.faces.length === 1 && p.self.length === 1, 'face + self');
user('Lamb waits.'); rec();
let nt = (await note()).note;
for (const [re, m] of [[/hunger low/, 'needs in the note'], [/Lamb confessed she read his files/, 'remember in the note'], [/Unresolved[^\n]*betrayed/, 'unresolved in the note'], [/knows Lamb read the files/, 'knows in the note'], [/office stays locked/, 'did in the note'], [/means to lock the files away/, 'want in the note'], [/showing calm/, 'face in the note']])
    ok(re.test(nt), m);
for (let i = 0; i < 4; i++) { bot('He works.' + w('moment: he works')); rec(); user('Lamb waits.'); rec(); }
nt = (await note()).note;
ok(/Changed for good[^\n]*Easterman moved the files to the safe/.test(nt), 'other: reaches the note once the reply is a few back', nt.match(/Changed[^\n]*/)?.[0]);
user('Lamb asks whether a man of science believes in God.'); rec();
nt = (await note()).note;
ok(/own words: \u201cI am a man of science\u201d/.test(nt), 'self: reaches the note when the scene touches it', nt.match(/own words[^\n]*/)?.[0]);
if (bad) { console.log(`${bad} failed`); process.exit(1); } else console.log('all ok');
