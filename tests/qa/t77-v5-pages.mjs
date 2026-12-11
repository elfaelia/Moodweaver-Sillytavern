// 5 S7: pages and fixes. A fact the story took off that she sets again by hand stays on (until the story takes it
// off again later).
import { C, reset, user, bot, rec, ch, w, note, CH } from './sim.mjs';
import { liveState } from '../../app/v5/view.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CH.getState(ch()); st.enabled = true; st.gender = 'he';
const FACT = 'drunk';
st.moods[FACT] = 60;
user('Hi.'); rec(); bot('He sobers up over coffee.' + w(`moment: he sobers up | facts: drunk off`)); rec();
ok(!(liveState('char', ch())?.moods?.[FACT] > 0), 'the story took it off', liveState('char', ch())?.moods?.[FACT]);
const saved = CH.getState(ch()); saved.moods[FACT] = 0; await CH.persist(saved); liveState('char', ch());
saved.moods[FACT] = 70; await CH.persist(saved);
ok(liveState('char', ch())?.moods?.[FACT] === 70, 'she set it again by hand: it stays', liveState('char', ch())?.moods?.[FACT]);
user('Another drink?'); rec(); bot('He drinks.' + w('moment: he drinks')); rec();
ok(liveState('char', ch())?.moods?.[FACT] === 70, 'still on after more replies');
bot('He sleeps it off.' + w(`moment: he sleeps it off | facts: drunk off`)); rec();
ok(!(liveState('char', ch())?.moods?.[FACT] > 0), 'the story can take it off again later');
// The Us page: his story, hers as a reading, what they have, power, the weave with a remove button; removing a link stops it.
{ const DYN = await import('../../panel/v2/dyn.js'), ST = await import('../../app/state.js'), WV = await import('../../app/v5/weave.js');
  const link = 'links: Doctor Easterman: guilt over Mary feeds protecting Lamb';
  bot('He watches her.' + w('moment: he watches | story: Doctor Easterman: she is his to keep safe; Lamb: she thinks he is lonely | us: ritual: tea at nine (shared) | power: Doctor Easterman over Lamb: institutional held (the ward) | ' + link)); rec();
  for (let i = 0; i < 3; i++) { user('Mm.'); rec(); bot('Quiet.' + w('moment: quiet')); rec(); }
  bot('Again.' + w('moment: again | ' + link)); rec();
  ST.ui.dynSub = 'us';
  const usHtml = DYN.dynBody(ch(), () => '');
  ST.ui.dynSub = 'weave';
  const weaveHtml = DYN.dynBody(ch(), () => '');
  ok(!/guilt over Mary/.test(usHtml) && /data-link-off=/.test(weaveHtml), '5.1.7: the weave is its own view, not on Us');
  const html = usHtml + weaveHtml;
  ok(/she is his to keep safe/.test(html) && /she thinks he is lonely[^<]*<em[^>]*>from what you wrote/.test(html), 'Us: his story, hers marked as from what she wrote');
  ok(/tea at nine/.test(html) && /institutional, held/.test(html), 'Us: what they have, power by kind');
  const key = html.match(/data-link-off="([^"]+)"/)?.[1]; ok(Boolean(key) && /guilt over Mary/.test(html), 'Us: weave link with a remove button');
  user('Mary was your wife?'); rec();
  ok(/Underneath, what drives what/.test((await note()).note), 'link sent before removal');
  await WV.setLinkOff(key.replace(/&#39;/g, "'"));
  ok(!/Underneath, what drives what/.test((await note()).note), 'removed link not sent'); }
// Her needs on her page (v5).
{ const NT = await import('../../panel/needs-tab.js'), R = await import('../../app/replies.js');
  user('I haven\u2019t eaten all day and I am starving.'); rec();
  const list = R.userNeedsFor(ch()); const html = NT.herNeedsBlock(list, 'Lamb');
  ok(/run down with the story/.test(html) && /data-her-needs-self/.test(html) && list.length > 0, 'her needs block renders', list.slice(0, 2)); }
// Why did he do that?: the note kept on the reply, dice, and the reply's own account (her reading marked).
{ const N = await import('../../app/note.js'), DL = await import('../../app/v5/dicelog.js'), WY = await import('../../app/v5/why.js'), SL = await import('../../panel/storylog-card.js');
  user('Will you let me go home?'); rec(); await N.syncPrompt(true);
  bot('He says no, gently.' + w('moment: he refuses | meant: Doctor Easterman: keep her calm | landed: Lamb: hurt clearly / he refused; Doctor Easterman: guilty a little at Lamb / she cried | stirred: Doctor Easterman: whether she will forgive him'));
  DL.recordTray(); rec();
  const pos = C.chat.length - 1, y = WY.whyOf(ch(), pos);
  ok(y.kept && y.known.length > 3, 'why: the note for this reply is kept', y.known.length);
  ok(y.inferred.some(t => /meant: keep her calm/.test(t)) && y.inferred.some(t => /reading of Lamb: hurt.*read from your own message/.test(t)), 'why: inferred, with her reading marked', y.inferred);
  const html = SL.storyLogView(ch(), 'Easterman', 'Lamb');
  ok(/Why did Easterman do that\?/.test(html) && /What Claude was shown/.test(html), 'why: on the Story log'); }
// Keep this moment: kept by the message, listed on the Story log, sent as memory when the scene touches it.
{ const K = await import('../../app/v5/keep.js'), SL = await import('../../panel/storylog-card.js');
  user('Hello.'); rec(); bot('He gives her the silver locket that belonged to his mother.' + w('moment: the locket')); rec();
  const at = C.chat.length - 1; await K.keepMoment(at, true);
  ok(K.isKept(C.chat[at]) && K.keptList().some(k => k.pos === at), 'kept by the message');
  ok(/Kept moments/.test(SL.storyLogView(ch(), 'Easterman', 'Lamb')), 'listed on the Story log');
  for (let i = 0; i < 4; i++) { user('Mm.'); rec(); bot('Quiet.' + w('moment: quiet')); rec(); }
  user('I still wear the silver locket from your mother.'); rec();
  ok(/A moment the player marked to keep, as memory, not something to repeat: He gives her the silver locket/.test((await note()).note), 'sent as memory when touched');
  await K.keepMoment(at, false); ok(!K.isKept(C.chat[at]), 'unkept'); }
// Starting relationship, different for each side.
{ const SS = await import('../../engine/starts.js');
  const bond = { sides: { set: { c: {}, u: {} } } };
  SS.applyStartSide(bond, 'c', 'lovers', []); SS.applyStartSide(bond, 'u', 'know', []);
  ok(bond.sides.set.c.a.v > bond.sides.set.u.a.v && bond.start.sides.c === 'lovers' && bond.start.sides.u === 'know', 'each side starts from its own shape', bond.start); }
// Note page: the last note by tier.
{ const NP = await import('../../panel/v2/notepage.js'), ST = await import('../../app/state.js');
  await note(); const t = NP.noteTiers(ST.run.promptInfo?.prompt ?? '');
  ok(['Underneath', 'This reply'].every(x => t.some(y => y.name === x)), 'note tiers found', t.map(x => x.name));
  ok(/Note parts/.test(NP.notePage()), 'note page shows the tiers'); }
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
