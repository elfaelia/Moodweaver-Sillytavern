// 5 (all-in-one): stress for both main characters on the version 5 world. His builds from what the story did to him and
// what he carried each reply (worked out as each reply is folded), without the bond meters being on. Hers builds only from
// what happens to her and what she writes (5.1.2: including what the report reads in her own message). At the edge a pushing reply can tip him, on a
// roll kept for the dice log; a quiet reply never does. Coping picks work as habits over time skipped off the page.
import { C, R, reset, user, bot, rec, note, ch, meta, w } from './sim.mjs';
const CHAT = await import('../../app/chat.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };

function setup() {
    reset({ v5: true });
    C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
    C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41, a psychiatrist in 1960.' };
    const st = CHAT.getState(ch()), me = CHAT.getUserState(); st.enabled = true; me.enabled = true;
    return { st, me };
}
const HARD = 'moment: the board calls Easterman in and threatens his licence | landed: Doctor Easterman: cornered strongly / the board; Doctor Easterman: furious strongly / the board | stress: up strongly (the board)';

// --- His stress, no bond meters needed ---
{
    setup();
    user('Lamb waits in the hall.'); rec();
    bot('He reads the letter twice.' + w(HARD)); rec();
    const s = R.stressNow(ch());
    ok(s && s.value > 0, 'his stress runs on version 5 without the bond meters', s?.value);
    ok(!C.chatMetadata.moodweaver.applied?.['char:easterman.png']?.length, 'classic applied records are not written');
}
// --- Her stress: what the report reads in her own message counts (5.1.2), and so do her own words ---
{
    setup();
    user('Lamb freezes when he walks in, backing against the wall.'); rec();
    bot('He watches her.' + w('moment: Easterman watches Lamb | landed: Lamb: terrified strongly at Easterman / he walked in')); rec();
    ok((R.userStressNow(ch())?.value ?? 0) > 0, 'what the report read in her message (terrified) adds to her stress', R.userStressNow(ch())?.value);
}
{
    setup();
    user('Lamb sits quietly by the window.'); rec();
    bot('He watches her.' + w('moment: Easterman watches Lamb')); rec();
    const quiet = R.userStressNow(ch())?.value ?? 0;
    ok(quiet === 0, 'a quiet message with nothing read in it adds nothing', quiet);
    user('Lamb is terrified, sobbing into her hands, shaking all over.'); rec();
    bot('He stands in the doorway.' + w('moment: Easterman stands in the doorway')); rec();
    const shaken = R.userStressNow(ch())?.value ?? 0;
    ok(shaken > quiet, 'her own words (terrified, sobbing) add to her stress', shaken);
    user('Lamb is not scared of him. She makes tea.'); rec();
    bot('He sits.' + w('moment: Easterman sits')); rec();
    ok((R.userStressNow(ch())?.value ?? 0) <= shaken, 'a negated feeling word adds nothing');
}
// --- The edge: a pushing reply can tip him, a quiet one never does ---
{
    setup();
    let tipped = null, edgeSeen = false, quietBreak = false;
    for (let i = 0; i < 14; i++) {
        user(`Lamb asks about the board, time ${i}.`); rec();
        bot(`He snaps at her, ${i}.` + w(HARD)); rec();
        const s = R.stressNow(ch());
        if (s?.edge) edgeSeen = true;
        if (s?.breaking && !tipped) tipped = { i, s };
    }
    const s = R.stressNow(ch());
    ok(edgeSeen || tipped, 'sustained strain reaches the edge', s?.value);
    ok((s?.tips ?? []).length > 0 && s.tips.every(t => Number.isFinite(t.roll) && Number.isFinite(t.need)), 'edge rolls are kept for the dice log', s?.tips?.slice(-2));
    // A quiet reply at the edge: no strain added, so no roll and no break.
    user('Lamb says nothing.'); rec();
    bot('He sits in the dark.' + w('moment: Easterman sits in the dark')); rec();
    const q = R.stressNow(ch());
    quietBreak = Boolean(q?.breaking);
    ok(!quietBreak, 'a quiet reply never tips him', q?.tips?.at(-1));
    const n = await note();
    ok(!/Make it [^\n]*own and let it land/.test(n.note), 'no old scripted break wording');
    ok(/at the edge|breaking point|coming down from breaking point|(?:Doctor )?Easterman is (?:stressed|strained|under|tense|on edge)/i.test(n.note), 'the note carries his stress as circumstance', n.note.match(/[^\n]*(edge|breaking|stress)[^\n]*/gi));
}
// --- Coping as a habit over skipped time ---
{
    const run = async copes => {
        const { st } = setup(); if (copes) st.copes = copes;
        for (let i = 0; i < 4; i++) { user(`Lamb waits, ${i}.`); rec(); bot(`He paces, ${i}.` + w(HARD)); rec(); }
        user('Two days later, Lamb comes back.'); rec();
        bot('He looks rested.' + w('moment: two days later Easterman meets Lamb at the door')); rec();
        return R.stressNow(ch())?.value ?? 0;
    };
    const without = await run(['none']), withHabits = await run(['exercise', 'music', 'art']);
    ok(withHabits < without, 'healthy coping picks ease more over a long skip', { without, withHabits });
}
// --- Sore spots and fears she set: touched by her message, they add strain and make what lands land harder ---
{
    const run = async said => {
        const { st } = setup();
        st.wants = [{ id: 'a', kind: 'want', text: 'keep Lamb at the house', value: 70 }, { id: 'b', kind: 'fear', text: 'his wife finding out', value: 60 }, { id: 'c', kind: 'button', text: 'being called a coward', value: 70 }];
        user('Lamb waits.'); rec(); bot('He reads.' + w('moment: Easterman reads')); rec();
        user(said); rec();
        bot('His jaw sets.' + w('moment: Easterman answers Lamb | landed: Doctor Easterman: angry clearly / what she said')); rec();
        user('Lamb waits.'); rec();
        const n = await note();
        const W = (await import('../../app/v5/world.js')).worldFor(ch());
        const ang = Object.values(Object.values(W.people).find(p => p.role === 'char').feel).find(f => f.id === 'angry')?.v ?? 0;
        return { s: R.stressNow(ch())?.value ?? 0, ang, n };
    };
    const plain = await run('Lamb says: "Dinner is ready."'), sore = await run('Lamb says: "Your wife called. Coward."');
    ok(sore.s > plain.s, 'a touched sore spot and fear add strain', { plain: plain.s, sore: sore.s });
    ok(sore.ang > plain.ang, 'a feeling lands harder when a sore spot was touched', { plain: plain.ang, sore: sore.ang });
    ok(!/Wants, goals, fears and hot buttons/.test(sore.n.note), 'the old every-reply wants list is gone for version 5');
    ok(!/wants[^\n]*his wife finding out/.test(sore.n.note), 'fears and sore spots are never listed as wants');
}
// --- Her breaking point: it happens to her, she writes it, and only her letting it out her way brings it down ---
{
    const S = await import('../../engine/stress.js');
    const st = { moods: {}, breaks: ['tears'] }, ent = [];
    for (let i = 0; i < 12; i++) ent.push({ pos: i * 2 + 1, stress: 30 });
    let r = S.computeStress(ent, st, -1, { tip: () => 0, owed: true });
    ok(r.owed && r.tips.length === 1, 'her character can reach breaking point too, on the same kept roll', r.owed);
    ent.push({ pos: 40, stress: 0, coped: '' }); r = S.computeStress(ent, st, -1, { tip: () => 0, owed: true });
    ok(r.value >= 90 && r.owed && !r.after, 'her stress waits while she has not let it out', r.value);
    ent.push({ pos: 42, stress: 0, broke: 'Breaks down crying' }); r = S.computeStress(ent, st, -1, { tip: () => 0, owed: true });
    ok(r.value <= 15 && !r.owed && r.after, 'writing her letting it out a picked way brings it down', r.value);
    const R2 = await import('../../app/replies.js');
    ok(typeof R2.herBreakNotice === 'function', 'a pop-up tells her when her character breaks');
}
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
