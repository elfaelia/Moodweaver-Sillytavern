// 4.3.1: the note's ledger (what was sent and what was left out, and why) and pins (send it anyway).
import { CH, reset, user, bot, rec, st, w, note } from './sim.mjs';
const M = await import('../../app/model.js');
const ch = () => CH.target();
let bad = 0; const check = (ok, what, got) => { if (!ok) { bad++; console.log('WRONG', what, got === undefined ? '' : JSON.stringify(got)); } };
reset(); st();
const cast = CH.getCast(ch()); cast.push({ id: 'ruth1', name: 'Ruth Hale', inScene: false, state: undefined });
user('She hides the letter.'); rec();
bot('He watches.' + w('moods calm +5 | things: the letter: under the mattress (hidden) | knows Ruth suspects Damien is sleeping with Lily (saw)')); rec();
for (let i = 0; i < 8; i++) { user('Ordinary evening ' + i); bot('They talk.' + w('moods calm +1')); rec(); }
let n = await note(), L = M.noteLedger();
check(L.at > 0 && Array.isArray(L.sent) && Array.isArray(L.left), 'ledger shape', L);
check(L.left.some(x => x.kind === 'thing' && /letter/.test(x.text) && /not named/.test(x.why)), 'letter left out: not in play', L.left);
check(L.left.some(x => x.kind === 'belief' && /nobody who holds it/.test(x.why)), 'belief left out: holder away', L.left);
check(L.left.some(x => x.kind === 'side' && x.token === 'side|ruth1'), 'Ruth left out: not named', L.left);
check(!/letter: under the mattress/.test(n.note), 'letter not sent');
// pins
const letter = M.things(ch()).find(t => /letter/.test(t.name));
await M.pin(ch(), letter.forget, letter.name); await M.pin(ch(), 'side|ruth1', 'Ruth');
const belief = M.beliefs(ch())[0]; await M.pin(ch(), belief.forget, belief.claim);
n = await note(); L = M.noteLedger();
check(/letter: under the mattress, hidden/.test(n.note), 'pinned thing sent', n.note.match(/Things in play[^\n]*/)?.[0]);
check(/Ruth suspects Damien is sleeping with Lily/.test(n.note), 'pinned belief sent');
check(/Named but not in this scene[^\n]*Ruth/.test(n.note), 'pinned side character sent');
check(L.sent.some(x => x.kind === 'things') && !L.left.some(x => x.kind === 'thing' && /letter/.test(x.text)), 'ledger moves it to sent');
check(M.pinned().length === 3, 'three pins', M.pinned());
await M.unpin(ch(), letter.forget); n = await note();
check(!/letter: under the mattress/.test(n.note), 'unpinned: back to the filter');
// removed items show as left, by you
await M.forget(ch(), belief.forget, belief.claim); await note();
check(M.noteLedger().left.some(x => x.kind === 'removed' && x.why === 'you removed it'), 'removed listed');
// held outside pressure shows when Hold normal life is on (only if one would have come; at least never crashes)
await M.setHoldNormal(ch(), true); await note();
check(!M.noteLedger().sent.some(x => /From outside/.test(x.text)), 'no outside pressure while held');
// 4.3.4: a budget kind pinned from the Note page never rests its turn
await M.setHoldNormal(ch(), false);
const { S } = await import('./sim.mjs'); S.settings().blendPlan = true;
const restedNow = async () => { const out = new Set(); for (let i = 0; i < 4; i++) { user('more ' + i); bot('ok' + w('moods calm +1')); rec(); await note(); for (const x of M.noteLedger().left) if (x.kind === 'cycle') out.add(x.token); } return out; };
const before = await restedNow();
check(before.has('kind|plan'), 'plan rests its turn by default', [...before]); if (before.size) { const tok = [...before][0]; await M.pin(ch(), tok, tok); const after = await restedNow(); check(!after.has(tok), 'pinned kind no longer rests', [...after]); await M.unpin(ch(), tok); }
console.log(bad ? `${bad} wrong` : 'ledger ok'); process.exit(bad ? 1 : 0);
