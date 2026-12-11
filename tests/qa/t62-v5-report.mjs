// 5 (all-in-one): Moodweaver 5 is the engine by default. Each reply ends with the short report; the world is folded from
// the reports (app/v5/world.js) and the classic engine's state is never written, so "Go back to classic" picks up
// where classic left off. Feelings carry their causes, her character's feelings are readings only, carried-over
// feelings don't fade by reply count, and a swipe takes its share with it.
import { C, S, R, reset, user, bot, rec, note, ch, meta, w, swipe } from './sim.mjs';
const CHAT = await import('../../app/chat.js');
const WV = await import('../../engine/weave.js');
const RP = await import('../../engine/report.js');
const WD = await import('../../app/v5/world.js');
const VW = await import('../../app/v5/view.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };

function setup(v5 = true) {
    reset({ v5 });
    C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
    C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41, a psychiatrist in 1960. He is married.' };
    const st = CHAT.getState(ch()), me = CHAT.getUserState(); st.enabled = true; me.enabled = true;
    return { st, me };
}
const REPORT = 'moment: Easterman lied to Lamb about where he had been | meant: Easterman: keep her calm | landed: Doctor Easterman: guilty strongly / the lie; Lamb: hurt strongly at Easterman / he lied; Ruth: suspicious a little at Easterman | stirred: Easterman: whether she believed him; Easterman: the guilt over the lie | learned: Easterman: Lamb waits up for him (expectation) | power: Easterman over Lamb: authority held (the locked door)';

// --- On (the default) ---
{
    const { st } = setup(true);
    Object.assign(st.moods, { possessive: 40 });
    R.bondData(ch()); meta().bond['char:easterman.png'].on = true;
    user('Lamb sits on the edge of the bed, a library book open on her knees.'); rec();
    const first = await note();
    ok(/^moment: /m.test(first.guide) && /^landed: /m.test(first.guide) && /^learned: /m.test(first.guide) && /^power: /m.test(first.guide), 'report fields asked by default');
    ok(!/moods: up to twelve/.test(first.guide) && !/^toward: /m.test(first.guide) && !/^meters: /m.test(first.guide), 'old numbered fields not asked');
    ok(!/in most of what they say and do|full force in nearly every line/.test(first.guide), 'no strength-to-frequency wording');
    ok(/possessive/i.test(first.note), 'a feeling from before the move is in the note', first.note.match(/What [^\n]*/)?.[0]);
    bot('He comes in late and says he was at the hospital.' + w(REPORT)); rec();
    user('Lamb looks at him for a long moment.'); rec();
    const n = await note();
    ok(/Underneath/.test(n.note) && /What (?:Doctor )?Easterman feels: [^\n]*guilty, strongly \(the lie\)/.test(n.note), 'his feeling goes with its cause, underneath', n.note.match(/What [^\n]*/)?.[0]);
    ok((n.note.split('\n').filter(l => !/^What meets in them right now/.test(l)).join('\n').match(/guilt/gi) ?? []).length === 1, 'guilt said once outside the one clash line (the open item about it is folded into the feeling)', n.note.match(/[^\n]*guilt[^\n]*/gi));
    ok(/Still open from the last reply[^\n]*believed him/.test(n.note), 'what is still open is carried');
    ok(!/(What|How) [^\n]*Lamb[^\n]* feels?[^\n]*hurt/.test(n.note) && (n.note.match(/[^\n]*hurt[^\n]*/g) ?? []).every(l => /can see or already knows|meets in them right now/.test(l)), "her feeling goes out only as what he can see (never as hers to act)", n.note.match(/[^\n]*hurt[^\n]*/g));
    const raw = C.chatMetadata.moodweaver.characters['char:easterman.png'];
    ok(!(raw.moods.guilty > 0) && raw.moods.possessive === 40, 'the classic state is never written', raw.moods);
    const W = WD.worldFor(ch());
    const me = VW.person5(W, 'user'), him = VW.person5(W, 'char');
    ok(me.readings.some(r => r.feeling === 'hurt') && Object.values(me.feel).some(f => f.id === 'hurt' && f.src === 'read'), 'her feeling read from her message applies (5.1.2), marked as read', me);
    ok(him.imprints.some(m => m.kind === 'expectation') && W.power.some(x => x.kind === 'authority'), 'imprint and power recorded');
    ok(Object.values(W.people).some(p => p.name === 'Ruth' && Object.keys(p.feel).length), 'a side character gets their own feelings');
    // Swipe: the share goes with it.
    C.chat.pop(); swipe('He comes in and kisses her hair.' + w('moment: he came home | landed: Doctor Easterman: tender clearly at Lamb / she waited up')); rec();
    const W2 = WD.worldFor(ch()), him2 = VW.person5(W2, 'char');
    ok(!Object.values(him2.feel).some(f => f.id === 'guilty') && Object.values(him2.feel).some(f => f.about === 'Lamb' && f.causes[0]?.text === 'she waited up'), 'swipe: guilt gone, tenderness in', Object.values(him2.feel).map(f => f.label));
    // Carried-over feelings don't fade by reply count.
    for (let i = 0; i < 15; i++) { user('Lamb reads.'); rec(); bot('He reads too.' + w('moment: a quiet evening')); rec(); }
    const W3 = WD.worldFor(ch()), poss = Object.values(VW.person5(W3, 'char').feel).find(f => f.id === 'possessive');
    ok(poss && poss.v >= 40, 'carried-over possessive still there after 15 quiet replies', poss);
    // Her hand edit: set at this point, later reports move on from it.
    await VW.setFeel5(ch(), 'char', 'angry', 50);
    const W4 = WD.worldFor(ch());
    ok(Object.values(VW.person5(W4, 'char').feel).some(f => f.id === 'angry' && f.v === 50 && f.src === 'you'), 'a feeling set by hand');
    ok(!(C.chatMetadata.moodweaver.characters['char:easterman.png'].moods.angry > 0), 'set by hand goes to version 5, not classic');
}
// --- Classic for this character ---
{
    setup(true); S.setCharSystem(ch(), 'classic', true);
    R.bondData(ch()); meta().bond['char:easterman.png'].on = true;
    user('Lamb waits.'); rec();
    const n = await note();
    ok(/moods: up to twelve/.test(n.guide) && !/^learned: /m.test(n.guide), 'Go back to classic: the classic hidden line');
}
// The report read back.
const rep = WV.parseWeave('x' + w("moment: one | landed: Doctor Easterman: guilty clearly / the lie | learned: Easterman: flinches at raised voices (conditioning); Ruth: her husband lies (expectation) (broken) | power: Lamb over Easterman: emotional sway held (his moods follow hers) | us: joke: the bad coffee (shared); place: the attic (Easterman's view) | story: Lamb: he is keeping her safe | propose: the waiting room (Easterman and Lamb)"));
ok(rep.imprints.length === 2 && rep.imprints[0].kind === 'conditioning' && rep.imprints[1].broken, 'learned read', rep.imprints);
ok(rep.power5[0]?.kind === 'emotional' && rep.power5[0].who === 'Lamb', 'power read', rep.power5);
ok(rep.us.length === 2 && rep.us[0].standing === 'shared' && rep.us[1].standing === 'one', 'us read', rep.us);
ok(rep.stories[0]?.who === 'Lamb' && rep.proposals[0]?.name === 'the waiting room', 'story and propose read');
ok(RP.sameName('Easterman', 'Doctor Easterman') && !RP.sameName('Doctor', 'Doctor Easterman'), 'names match without titles');
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
