// 5: older systems wired into the v5 engine (they read classic records v5 never writes): Aftermath reads the strong
// feelings a reply let go of from the v5 fold.
import { C, reset, user, bot, rec, ch, w } from './sim.mjs';
const CHAT = await import('../../app/chat.js');
const { trackFor, AFTER5 } = await import('../../app/v5/world.js');
const { aftermathLines } = await import('../../engine/echoes.js');
const { liveState } = await import('../../app/v5/view.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41.', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CHAT.getState(ch()), me = CHAT.getUserState();
st.enabled = true; me.enabled = true; st.gender = 'he'; me.gender = 'she';
user('A man with a knife steps out of the alley.'); rec();
bot('He freezes.' + w('moment: a man with a knife corners Easterman | landed: Doctor Easterman: terrified strongly / the knife')); rec();
user('Two days later, Lamb visits him.'); rec();
bot('Two days later he opens the door to her.' + w('moment: Lamb visits Easterman | landed: Doctor Easterman: calm a little / home')); rec();
const recs = [...trackFor(ch(), C.chat).values()];
const drops = recs.filter(r => r.m);
ok(drops.length === 1, 'one reply let a strong feeling go', recs.map(r => r.m));
const lines = aftermathLines(recs, liveState('char'), 'Doctor Easterman', AFTER5);
ok(lines.length === 1 && /adrenaline crash/.test(lines[0]), 'Aftermath line comes from the v5 fold', lines);
ok(!Object.keys(C.chatMetadata?.moodweaver?.applied ?? {}).length, 'no classic applied records were written', C.chatMetadata?.moodweaver?.applied);
// Direct the scene: a feeling goes in as a v5 edit (the saved feelings stay untouched), a fact as before.
const { ui } = await import('../../app/state.js');
const { applyDirect } = await import('../../app/direct.js');
ui.direct = { items: [{ who: 'char', on: true, hold: false, kind: 'mood', id: 'jealous', value: 70, label: 'Jealous, strong' }, { who: 'char', on: true, hold: false, kind: 'fact', id: 'drunk', value: 60, label: 'Drunk' }] };
await applyDirect();
const after = liveState('char');
ok((after.moods?.jealous ?? 0) >= 61, 'Direct: the feeling shows in the live view', after.moods);
ok(!((CHAT.getState(ch()).moods?.jealous ?? 0) > 0), 'Direct: the saved classic feelings were not written');
ok((after.moods?.drunk ?? 0) > 0, 'Direct: the fact shows too');
// Scene reader: starts from the live feelings, his go in as v5 edits, the saved ones stay as they were, hers aren't read in.
const { settings } = await import('../../app/settings.js');
const { analyse } = await import('../../app/reader.js');
settings().readerProfile = 'test';
const reads = [];
C.ConnectionManagerRequestService = { sendRequest: async (p, messages) => { reads.push(messages.map(m => m.content).join('\n')); return { content: JSON.stringify({ moods: { jealous: 30, affectionate: 70 }, reason: 'read' }) }; } };
const savedBefore = JSON.stringify(CHAT.getState(ch()).moods);
await analyse(true, 'char', ch());
const read = liveState('char');
ok(/jealous/i.test(reads[0] ?? ''), 'reader was told the live feelings (jealous from Direct)');
ok((read.moods?.affectionate ?? 0) >= 61, 'reader: a new feeling goes in as a v5 edit', Object.fromEntries(Object.entries(read.moods).filter(([,v])=>v>0)));
ok((read.moods?.jealous ?? 0) < 61, 'reader: a feeling it lowered comes down', read.moods);
const savedNow = CHAT.getState(ch()).moods;
ok(!(savedNow.affectionate > 0) && !(savedNow.jealous > 0), 'reader: saved classic feelings untouched', savedNow);
ok(savedNow.drunk > 0, 'reader: facts stay saved as before');
C.ConnectionManagerRequestService = { sendRequest: async () => ({ content: JSON.stringify({ moods: { afraid: 80 }, reason: 'read' }) }) };
me.readScope = CHAT.getState(ch()).readScope;
await analyse(true, 'user', ch());
ok(!((liveState('user').moods?.afraid ?? 0) > 0) && /yours to set/.test((await import('../../app/state.js')).run.status), 'reader: her feelings are never read in, and the status says so');
// Opposite facts in the v5 fold: one the story put on comes off when its opposite comes on; one she set by hand stays.
CHAT.getState(ch()).moods.cold = 60; CHAT.getState(ch()).revision = (CHAT.getState(ch()).revision ?? 0) + 1;
user('Pour us another.'); rec();
bot('He drinks.' + w('moment: Easterman drinks | facts: tipsy')); rec();
user('And another.'); rec();
bot('He drinks again.' + w('moment: Easterman drinks more | facts: blackout drunk, hot')); rec();
const f5 = liveState('char');
ok(!(f5.moods.tipsy > 0) && (f5.moods.blackout_drunk ?? 0) > 0, 'opposites: the story\u2019s Tipsy came off when Blackout drunk came on', { tipsy: f5.moods.tipsy, bd: f5.moods.blackout_drunk });
ok((f5.moods.cold ?? 0) > 0, 'opposites: Cold she set by hand stays');
// Relationship web: feelings about side characters still build from v5 reports, and his feelings toward her reach the
// web's main pair (the replies' meter reads that used to move it aren't asked for on v5).
const R = await import('../../app/replies.js');
const { webNow } = await import('../../app/web.js');
user('Ruth asks where he was.'); rec();
bot('He glares at Ruth.' + w('moment: Ruth pries | landed: Doctor Easterman: resentful strongly at Ruth / she pried')); rec();
ok(R.opinionsNow(ch(), C.chat).some(o => o.name === 'Ruth' && o.score < 0), 'web: his feeling about Ruth builds', R.opinionsNow(ch(), C.chat));
user('He looks at her.'); rec();
bot('He wants her.' + w('moment: he looks at Lamb | landed: Doctor Easterman: desire strongly at Lamb / her')); rec();
const edge = [...(webNow(ch(), C.chat)?.web.edges.values() ?? [])].find(e => e.a === 'easterman' && e.b === 'lamb');
ok((edge?.w ?? 0) >= 40, 'web: his desire for her reaches the main pair', edge);
// Bonds: his side moves from the v5 sides line, and two entries for him in one reply both count.
{ const R = await import('../../app/replies.js'), S = await import('../../engine/sides.js');
  bot('She lies to him and smiles.' + w('moment: she lies | sides: Doctor Easterman desire up strongly (her smile); Doctor Easterman trust down clearly (she lied)')); rec();
  const s = S.computeSides(R.bondData(ch()), R.bondList(ch()), 10).recent.c;
  ok(s.d > 0 && s.t < 0, 'bonds: both of his side steps count on v5', s); }
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
