// 4.11.0: the New note test (per character, off by default). An Easterman-like chat: a possessive, controlling doctor
// who keeps Lamb in his quarters, 1960, Comfortable cage now and Love's fool underneath; three in-story replies, then
// the player's out-of-character correction ("he has always let her talk to the other girls"), a reply whose hidden line
// reads that correction as a fear, and a few more replies. Off, nothing of the new note shows. On: the note comes in
// Settled / Underneath / Foreground; the confinement is said once, as settled background; nothing about Lamb is worked
// out on her behalf; the correction creates nothing; no dynamic lines, mood links, shape wants, start history or "even".
import { C, S, R, reset, user, bot, rec, note, ch, meta, w } from './sim.mjs';
const CHAT = await import('../../app/chat.js');
const WV = await import('../../engine/weave.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };

async function play(on, extraTurns = 4) {
    reset();
    C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
    C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41, a psychiatrist running the Liberty programme at a government facility in 1960. He is married. He keeps Lamb in his private quarters at the facility; her door locks from outside and he keeps the key.', personality: '', scenario: '', first_mes: '', mes_example: '' };
    C.powerUserSettings.persona_description = 'Lamb is a woman, 22, a former patient of the Liberty programme. She is obsessed with Doctor Easterman.';
    if (on) S.setCharSystem(ch(), 'newNote', true);
    const st = CHAT.getState(ch()), me = CHAT.getUserState(), story = CHAT.getStoryState(ch());
    Object.assign(st.moods, { possessive: 72, obsessed: 66, control_freak: 70 }); st.enabled = true;
    Object.assign(me.moods, { captive: 55 }); me.enabled = true;
    story.enabled = true; story.moods.era_1960s_america = 70; story.targets = { ...(story.targets ?? {}), year: '1960' };
    user('Lamb sits on the edge of the bed in his quarters, a library book open on her knees.'); rec();
    R.bondData(ch()); const b = meta().bond['char:easterman.png'];
    b.on = true; b.fixed = 'Comfortable cage'; b.underFixed = "Love's fool"; Object.assign(b.base, { p: 60, ca: 50, f: 30, t: 10, r: 55 });
    b.start = { id: 'know', by: 'auto', why: 'the card' };
    const notes = [];
    const beats = [
        ['He locks the door behind him and sets her tray on the desk. "You\'ll eat all of it tonight. Lights out at ten."', 'moods possessive +4, controlling +5 | sides: Doctor Easterman control +4, attach +3 (she skipped lunch); Lamb attach +2 | did: Doctor Easterman: a new rule about lights-out'],
        ['He takes the file from her hands and explains the Liberty work again, patient and cold.', 'moods possessive +3 | sides: Doctor Easterman control +3 (she took a file) | did: Doctor Easterman: explained the programme again'],
        ['He sits beside her and smooths her hair. "You know why I keep you here."', 'moods tender +4, obsessed +3 | sides: Doctor Easterman attach +3 (she leaned into him); Lamb attach +3'],
    ];
    for (const [text, hidden] of beats) { bot(text + w(hidden)); rec(); user('Lamb watches him.'); rec(); notes.push(await note()); }
    C.chat.pop();
    user('(OOC: he has always let Lamb talk to the other girls in the programme, that was never forbidden.) Lamb asks whether Nora will be at breakfast.'); rec();
    bot('"Nora will be there," he says. "Eat with her if you like."' + w('moods possessive +4 | sides: Doctor Easterman fear +3 (because she wants others)')); rec();
    user('Lamb smiles and goes back to her book.'); rec(); notes.push(await note());
    for (let i = 0; i < extraTurns; i++) { bot(`He reads beside her, page ${i}.` + w('moods calm +3')); rec(); user('Lamb turns a page.'); rec(); notes.push(await note()); }
    return notes;
}
const section = (t, name) => { const at = t.indexOf(`\n${name}`); if (at < 0) return ''; const rest = t.slice(at + 1), end = rest.slice(1).search(/\n(Settled|Underneath|Foreground)[ ,]/); return end < 0 ? rest : rest.slice(0, end + 1); };
const CONFINE = /captiv|\bcage\b|locks? from outside|\bconfine|keeps (her|lamb)\b/gi;

if (process.env.DUMP) { const x = await play(true); for (const [i,n] of x.entries()) console.log(`--- reply ${i+1}\n` + n.note); process.exit(0); }
const off = await play(false);
const offAll = off.map(x => x.guide + x.note).join('\n');
ok(!/\nSettled, already true|\nUnderneath, context|\nForeground, this reply/.test(offAll), 'off: no new parts');
ok(/comfortable cage/i.test(offAll), 'off: the dynamic is still sent as before');
ok(/Kennedy to the moon landing/.test(off[0].guide) && /check a reference to someone real/.test(off[0].guide), 'off: the period line and rule as before');
ok(!/^did: /m.test(off[0].guide), 'off: the hidden line has no did field');
ok(/fear up because/.test(offAll), 'off: the old note still carries the reason read from the correction (what the test fixes)');

const on = await play(true);
const g = on[0].guide;
ok(on.every(x => x.guide === g), 'on: the guide is the same every reply (cache holds)');
ok(/The notes come in three parts\. Settled is already true and ordinary/.test(g), 'on: guide explains the three parts');
ok(/out-of-character notes[^.]*set the story straight/.test(g) && /never gives one as a reason/.test(g), 'on: guide says an OOC note is not an event');
ok(/Keep the story set in America, in 1960\./.test(g) && !/Kennedy|moon landing|exactly 1960/.test(g), 'on: the era line gives the year only', g.match(/Keep the story set in[^\n]*/)?.[0]);
ok(!/check a reference to someone real/.test(g) && /don't lecture on what's ordinary to both of them/.test(g), 'on: attention principle replaces the reference check');
ok(/^did: only when this reply escalated/m.test(g) && /Never routines, habits, rituals/.test(g), 'on: the did field, never for routines');
ok(!/right now says how things stand|the dynamic shows when they deal/.test(g), 'on: the guide has no dynamic rule');
for (const [i, x] of on.entries()) {
    const t = x.note, set = section(t, 'Settled'), und = section(t, 'Underneath'), fg = section(t, 'Foreground');
    // The first-reply ask (where they already stand, as one of ... captive ...) is a question, not something said.
    const conf = t.split('\n').filter(l => !/^This chat has just started/.test(l)).join('\n').match(CONFINE) ?? [];
    ok(conf.length <= 1 && (conf.length === 0 || CONFINE.test(set)), `reply ${i + 1}: confinement said at most once, and only as settled background`, conf);
    CONFINE.lastIndex = 0;
    ok(/\nForeground, this reply/.test(t) && und !== null, `reply ${i + 1}: the note has its parts`);
    ok(!/comfortable cage|love's fool|right now, |what they have right now|underneath, slower| inside (comfortable|what they have)/i.test(t), `reply ${i + 1}: no dynamic cue lines or mood links`);
    ok(!/already know each other|long shared life|their history/i.test(t), `reply ${i + 1}: no default start history`);
    ok(!/Lamb toward Doctor Easterman|Why Lamb feels|Lamb wants|way out|didn.t choose|Lamb leans|hooked on|can.t do without/i.test(t), `reply ${i + 1}: nothing worked out about Lamb`, t.match(/Lamb toward[^\n]*|Why Lamb[^\n]*|Lamb wants[^\n]*/)?.[0]);
    ok(!/\b(control|power|circumstances|sway|pull)\b[^.\n]*\beven\b/i.test(t), `reply ${i + 1}: no power "even"`);
    ok(!/Strongest right now/.test(t), `reply ${i + 1}: no "land hard" list`);
    ok(!/arc: only if the story has clearly begun/.test(t), `reply ${i + 1}: no arc list`);
    ok(!/wants others|other girls|fear up/i.test(t), `reply ${i + 1}: the OOC correction created nothing`, t.match(/[^\n]*(wants others|fear up)[^\n]*/)?.[0]);
}
const after = on[3].note;
ok(/Already done lately[^\n]*explained the program(me)? again[^\n]*a new rule about lights-out/.test(after), 'on: escalations already done are listed as background', after.match(/Already done lately[^\n]*/)?.[0]);
ok(!/Already done lately/.test(on.at(-1).note), 'on: they drop out after six replies');
// Dice outcomes are what happens this reply: on, they go in the foreground.
reset(); C.name1 = 'Lily'; C.name2 = 'Damien'; C.characters[0] = { name: 'Damien', avatar: 'damien.png', description: 'Damien is a man.', personality: '', scenario: '', first_mes: '', mes_example: '' };
S.setCharSystem(ch(), 'newNote', true);
{ const st = CHAT.getState(ch()), me = CHAT.getUserState(); st.enabled = true; me.enabled = true; st.skills = { psychology: 8 }; me.skills = { lying: 6 };
  user('Hi.'); rec(); bot('He looks at her.' + w('moods calm +2')); rec(); user('She lies to him about where she was last night.'); rec();
  const t = (await note()).note, fg = section(t, 'Foreground');
  ok(/deceives Damien/.test(fg) && !/deceives Damien/.test(t.replace(fg, '')), 'on: a dice outcome is in the foreground only', fg); }
// did: parses and never breaks an old line.
const p = WV.parseWeave('x<!-- weave: moods calm +2 | did: Damien: a new rule about the door; explained the job again -->');
ok(p.did.length === 2 && /new rule/.test(p.did[0]), 'did: parses', p.did);
ok(WV.parseWeave('x<!-- weave: moods calm +2 -->').did.length === 0, 'no did: is an empty list');
// The switch is per character and off by default.
const SET = await import('../../app/settings.js');
ok(SET.CHAR_SYSTEMS.some(r => r[0] === 'newNote' && /New note \(test\)/.test(r[1])) && SET.CHAR_DEFAULT_OFF.has('newNote'), 'switch listed, off by default');
S.setCharSystem(ch(), 'newNote', undefined); ok(S.settingsFor(ch()).newNote !== true, 'Default follows the global setting, which is off');
console.log(bad ? `${bad} wrong` : 'new note ok'); process.exit(bad ? 1 : 0);
