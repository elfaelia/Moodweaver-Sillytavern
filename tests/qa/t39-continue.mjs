// 4.3.6: Continue on a reply that already has its hidden line asks only for what changes in the new part, so the
// continued reply's two lines (merged by parseWeave) don't count the same changes twice. A reply cut off before
// its hidden line, and a normal reply, don't get the line. Also checks the guide's 4.3.6 wording.
import { C, N, reset, user, bot, rec, w } from './sim.mjs';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const ASK = 'holds only what changes in the new part';
reset(); user('Hi.'); rec(); bot('He looks up.' + w('moods wary +10')); rec();
await N.syncPrompt(true, C.chat, 'continue');
ok((C.prompts['moodweaver-state'] ?? '').includes(ASK), 'continue on a finished reply asks for the new part only');
await N.syncPrompt(true, C.chat, 'normal');
ok(!(C.prompts['moodweaver-state'] ?? '').includes(ASK), 'a normal reply has no continue line');
reset(); user('Hi.'); rec(); bot('He looks up and starts to'); rec();
await N.syncPrompt(true, C.chat, 'continue');
ok(!(C.prompts['moodweaver-state'] ?? '').includes(ASK), 'a reply cut off before its line is reported whole');
const g = C.prompts['moodweaver-guide'] ?? '';
ok(g.includes('Menace has reasons') && !g.includes('harden rather than soften'), 'guide: menace has reasons, no forced hardening');
ok(g.includes('Humour comes from who each person is') && !g.includes('composed or clever'), 'guide: humour by person, no flattening of clever talk');
process.exit(bad ? 1 : 0);
