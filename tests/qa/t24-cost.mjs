// The Cost check: a prompt identical up to the note reads as expected; a changed guide or a trimmed history doesn't.
import { C, reset } from './sim.mjs';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
const CC = await import('../../app/cost-check.js');
reset();
const sys = { role: 'system', content: 'You are a storyteller. '.repeat(400) }, guide = { role: 'system', content: '<moodweaver_guide focus_character="D">rules '.repeat(300) + '</moodweaver_guide>' };
const hist = n => Array.from({ length: n }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `Message ${i} `.repeat(80) }));
const note = i => ({ role: 'user', content: `<moodweaver focus_character="D">note ${i}</moodweaver>` });
let rows = []; CC.onCostCheck(r => rows.push(r));
CC.onPromptReady({ chat: [sys, guide, ...hist(10), note(1)], dryRun: false });
CC.onPromptReady({ chat: [sys, guide, ...hist(12), note(2)], dryRun: false });
CC.onPromptReady({ chat: [sys, { ...guide, content: guide.content + 'x' }, ...hist(14), note(3)], dryRun: false });
CC.onPromptReady({ chat: [sys, guide, ...hist(16).slice(4), note(4)], dryRun: false });
CC.onPromptReady({ chat: [sys, guide, ...hist(16).slice(4), note(4)], dryRun: true });
for (const r of rows) console.log(JSON.stringify({ total: r.total, pct: r.pct, broke: r.broke, expected: r.expected, cents: r.cents }));
console.log(CC.costCheckHtml().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 600));
