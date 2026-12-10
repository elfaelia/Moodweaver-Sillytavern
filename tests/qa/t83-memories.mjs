// 5.1.16 Memories: offered only when the scene touches them, one at a time, resting after; never with no touch.
import { C, reset, user, bot, rec, note, ch, w } from './sim.mjs';
const CHAT = await import('../../app/chat.js'), M = await import('../../engine/memories.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const mem = 'Mother used to wrap a towel round my head and say I would have made such a pretty girl.';
const st = { memoryList: [{ id: 'a', k: 'dialogue', t: mem }, { id: 'b', k: 'event', t: "Burned his father's letters the winter he left for medical school." }] };
ok(!M.pickMemory(st, 'She sits down and turns the page.', { turn: 5, chance: 'often' }), 'nothing touched: nothing offered');
const hit = [...Array(20).keys()].map(t => M.pickMemory(st, 'You look so pretty tonight.', { turn: t, chance: 'often' })).filter(Boolean);
ok(hit.length >= 12 && hit.every(h => h.id === 'a'), 'touched (pretty): the right memory, most turns on Often', hit.length);
const rare = [...Array(40).keys()].map(t => M.pickMemory(st, 'You look so pretty.', { turn: t, chance: 'rare' })).filter(Boolean).length;
ok(rare > 3 && rare < 22, 'Rarely offers it much less often', rare);
const shown = { a: { at: 10, used: true } };
ok(!M.pickMemory(st, 'pretty', { turn: 20, shown, chance: 'often' }) && [...Array(10).keys()].some(i => M.pickMemory(st, 'pretty', { turn: 31 + i, shown, chance: 'often' })), 'used: rests 20 replies, then can come back');
ok(M.memoryUsed(mem, '"She would wrap my head in a towel and say I\'d have made such a pretty girl," he says.') && !M.memoryUsed(mem, 'He says she looks pretty.'), 'a reply that tells it counts as used; one word does not');
// In the note: only when touched.
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41.' };
const s2 = CHAT.getState(ch()); s2.enabled = true; s2.gender = 'he'; s2.memoryList = [{ id: 'a', k: 'dialogue', t: mem }]; s2.memoryChance = 'often';
user('Lamb sits on the bed.'); rec(); bot('He looks at her.' + w('moment: he looks')); rec();
user('She reads her book.'); rec();
ok(!/Easterman's past that this moment touches/.test((await note()).note), 'note: untouched memory not sent');
let seen = 0; for (let i = 0; i < 4; i++) { bot('He waits.' + w('moment: he waits')); rec(); user('"You look so pretty, Father," she says.'); rec(); if (/Words from Easterman's past that this moment touches[^\n]*pretty girl/.test((await note()).note)) seen++; }
ok(seen >= 1, 'note: touched memory offered', seen);
// Kinds, extra words, the old free-text box and the sample-line star.
ok(/^Something that happened in Doc's past/.test(M.memoryLine('Doc', { k: 'event', t: 'x' })) && /^Something written that Doc knows of/.test(M.memoryLine('Doc', { k: 'document', t: 'x' })), 'each kind has its own opener');
const extra = { memoryList: [{ id: 'c', k: 'event', t: 'The flood of 1937.', w: 'river, rain' }] };
ok([...Array(10).keys()].some(t => M.pickMemory(extra, 'Rain hits the window.', { turn: t, chance: 'often' })), '"also brought up by" words reach it');
const old = M.cleanMemories(null, '"You\'d have made a pretty girl."\n- Burned the letters');
ok(old.length === 2 && old[0].k === 'dialogue' && old[1].t === 'Burned the letters' && old[0].id === 'o0', 'old box becomes kinded rows with steady ids', old);
ok(M.voiceIsMemory('"Mother said I could have been such a pretty girl."', 'Mother said I could have been such a pretty girl.') && !M.voiceIsMemory('Hello there.', 'Goodbye.'), 'star matches its line, quotes ignored');
// 5.1.18: memories sharing words take turns.
const twins = { memoryList: [{ id: 'x', k: 'event', t: 'Mother sewed him a dress for the church fete.' }, { id: 'y', k: 'dialogue', t: 'Mother said a dress would suit him better than trousers.' }] };
const got = new Set([...Array(30).keys()].map(t => M.pickMemory(twins, 'She holds up the dress her mother made.', { turn: t, chance: 'often' })?.id).filter(Boolean));
ok(got.size === 2, 'two memories sharing words both get picked over time', [...got]);
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
