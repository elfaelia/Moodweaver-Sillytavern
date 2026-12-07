// 4.6.0: response repertoire. Two people who feel the same jealousy handle it differently; the note names a few of
// this person's ways only when the situation is live, turns their order, keeps contradictions, learns from `handled:`.
import { C, reset, user, bot, rec, note, ch, st, w, S } from './sim.mjs';
const M = await import('../../app/model.js'), R = await import('../../engine/repertoire.js'), W = await import('../../engine/weave.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const ids = list => list.slice(0, 3).map(x => x.id);
// Same situation, different people.
const cold = R.waysFor('jealousy', { stoic: 80, control_freak: 70 }), hot = R.waysFor('jealousy', { anxious_attachment: 80, sensitive: 70 });
ok(ids(cold).includes('control') && ids(cold).includes('cold'), 'stoic controller: colder, tighter control', ids(cold));
ok(ids(hot).includes('cling') && !ids(hot).includes('control'), 'anxious and sensitive: clinging, not control', ids(hot));
const both = R.waysFor('jealousy', { stoic: 80, explosive_rage: 80 });
ok(ids(both).includes('lash') && ids(both).includes('cold'), 'contradictions kept side by side, never averaged', ids(both));
ok(!R.waysFor('cared', { cruel: 90 }).some(x => x.id === 'lash'), 'a way that does not fit the situation stays out');
const watched = R.waysFor('jealousy', { emotional: 70, stoic: 50 }, { watched: true }), alone = R.waysFor('jealousy', { emotional: 70, stoic: 50 });
ok(watched[0].id === 'conceal' || watched[0].id === 'cold', 'with others watching, hiding comes first', ids(watched));
ok(alone[0].id === 'breakdown', 'alone, the same person comes apart', ids(alone));
// handled: parsing
const p = W.parseWeave('He smiles.' + w('moods jealous +12 | handled: Damien: jealousy -> punished her, crying while he did it; Lily: fear -> joked'));
ok(p.handled.length === 2 && p.handled[0].situation === 'jealousy' && p.handled[0].way === 'breakdown' && /crying while/.test(p.handled[0].did), 'handled reads situation, way and keeps the words', p.handled);
ok(R.situationOf('jealous') === 'jealousy' && R.situationOf('ashamed') === 'guilt' && R.situationOf('content') === null, 'feeling names to situations');
// In the chat.
reset(); const s = st(); s.moods.stoic = 80; s.moods.control_freak = 75; s.moods.explosive_rage = 45;
const L = C.name1, D = C.name2;
user('Hello.'); rec(); bot('He nods.' + w('moods calm +5')); rec();
let n = await note();
ok(!/own ways with/.test(n.note), 'nothing live: no line', n.note.match(/own ways[^\n]*/)?.[0]);
user('She laughs with another man at the bar.'); rec();
n = await note();
const line = n.note.match(/[^\n]*own ways with jealousy[^\n]*/)?.[0] ?? '';
ok(/^If what Lily just did stirs jealousy in Damien: Damien's own ways with jealousy/.test(line) && /colder|control/.test(line) && /something new; whether it shows at all/.test(line), 'her flirting: his ways with jealousy, as a lean', line);
bot('He goes still.' + w(`moods jealous +12 | handled: ${D}: jealousy -> made her pay for it, crying while he did it`)); rec();
for (let i = 0; i < 6; i++) { user(`Dinner ${i}.`); rec(); bot(`They eat ${i}.` + w('moods calm +1')); rec(); }
user('She dances with another man.'); rec();
n = await note();
const l2 = n.note.match(/[^\n]*own ways with jealousy[^\n]*/)?.[0] ?? '';
ok(/Last time it came up \(\d+ replies ago\), Damien made her pay for it, crying while he did it/.test(l2), 'what he did last time, in the story\u2019s own words', l2);
const rp = M.repertoire(ch(), 'char').find(x => x.id === 'jealousy');
ok(rp && rp.ways.length >= 2 && rp.last?.did, 'repertoire list for the page', rp);
// Their own feeling, rising in the newest reply.
bot('He pours a drink.' + w('moods ashamed +15')); rec();
ok(M.situationNow(ch())?.id === 'guilt', 'shame that just rose is the live situation', M.situationNow(ch()));
n = await note(); const g = n.note.match(/[^\n]*own ways with guilt[^\n]*/)?.[0] ?? '';
ok(/^Damien's own ways with guilt/.test(g), 'their own feeling: no "what she just did"', g);
bot('He stares at the glass.' + w('moods ashamed +10')); rec();
ok(M.situationNow(ch()) === null, 'still rising the reply after: not news, no line');
// Per-character switch.
user('She flirts with the waiter.'); rec();
S.setCharSystem(ch(), 'repertoire', false); n = await note();
ok(!/own ways with/.test(n.note), 'switched off for this character: no line');
S.setCharSystem(ch(), 'repertoire', null);
console.log(bad ? `${bad} wrong` : 'repertoire ok'); process.exit(bad ? 1 : 0);
