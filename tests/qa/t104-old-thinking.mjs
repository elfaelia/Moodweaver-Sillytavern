// 5.1.53: old thinking never goes back to the model inside earlier replies (Opus 5.5 refuses such requests).
import { dropOldThinking } from '../../engine/reasoning-guard.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const msgs = [
    { role: 'system', content: '<think>not a reply</think> system stays' },
    { role: 'user', content: '<think>hers stays</think> hi' },
    { role: 'assistant', content: '<think>\nHe should be warm here.\n</think>\n\nHe smiles.' },
    { role: 'assistant', content: 'He nods. Later he says <think> out loud.' },
    { role: 'assistant', content: [{ type: 'thinking', thinking: 'x', signature: 's' }, { type: 'text', text: 'He waits.' }] },
    { role: 'assistant', content: 'He sits.', reasoning: 'old thoughts', reasoning_details: [{ type: 'reasoning.text', text: 'x' }] },
    { role: 'assistant', content: '[[ ]]plan[[/]]He stands.' },
    { role: 'assistant', content: '<thinking>only thinking</thinking>' },
];
const n = dropOldThinking(msgs, { prefix: '[[ ]]', suffix: '[[/]]' });
ok(msgs[0].content.startsWith('<think>') && msgs[1].content.startsWith('<think>'), 'system and player turns are left alone');
ok(msgs[2].content === 'He smiles.', 'a leading think block comes out of a reply', msgs[2].content);
ok(msgs[3].content.includes('<think> out loud'), 'a tag later in the story text stays');
ok(msgs[4].content.length === 1 && msgs[4].content[0].text === 'He waits.', 'thinking parts come out of a reply');
ok(!('reasoning' in msgs[5]) && !('reasoning_details' in msgs[5]) && msgs[5].content === 'He sits.', 'reasoning fields come off a reply');
ok(msgs[6].content === 'He stands.', 'the player\'s own reasoning prefix and suffix are read', msgs[6].content);
ok(msgs[7].content === '<thinking>only thinking</thinking>', 'a turn that would be left empty is not emptied');
ok(n === 4, 'counts the turns it changed', n);
if (bad) { console.log(`${bad} failed`); process.exit(1); } else console.log('all ok');
