// 5.1.16: on Continue the note asks for more story, not just a new hidden line (her "Continue instantly stops").
import { C, reset, user, bot, rec, ch, w } from './sim.mjs';
const N = await import('../../app/note.js'), CHAT = await import('../../app/chat.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41.' };
const s = CHAT.getState(ch()); s.enabled = true; s.gender = 'he';
user('Lamb sits on the bed.'); rec(); bot('He looks at her.' + w('moment: he looks')); rec();
await N.syncPrompt(true, C.chat, 'continue');
ok((C.prompts['moodweaver-state'] ?? '').includes(N.CONTINUE_LINE), 'Continue: note asks to carry the reply on');
await N.syncPrompt(true, C.chat, 'normal');
ok(!(C.prompts['moodweaver-state'] ?? '').includes('This is a Continue'), 'a normal reply has no Continue line');
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
