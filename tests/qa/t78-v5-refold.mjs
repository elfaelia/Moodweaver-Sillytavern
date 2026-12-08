// 5.1.1: speed work. Older stretches keep fewer checkpoints, so a swipe, edit or delete far back must still refold to
// exactly what a cold fold gives. Also: repertoire shares its situation-free work and gives the same lists.
import { C, reset, user, bot, ch, w, CH } from './sim.mjs';
import { forgetWorlds, worldFor } from '../../app/v5/world.js';
import { herFeelings } from '../../engine/v5/herfeel.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
CH.getState(ch()).enabled = true;
const moods = ['guilty', 'angry', 'tender', 'afraid'];
for (let i = 0; i < 300; i++) { user(`I'm so tired ${i}.`); bot(`He answers ${i}.` + w(`moment: talk ${i} | landed: Doctor Easterman: ${moods[i % 4]} ${i % 3 ? 'a little' : 'strongly'} at Lamb / reason ${i % 7}`)); }
const ser = W => JSON.stringify(W);
worldFor(ch());
for (const at of [51, 251, 589]) {
    C.chat[at].mes = C.chat[at].mes.replace(/landed: [^|]*/, `landed: Doctor Easterman: furious overwhelmingly at Lamb / edit ${at}`);
    const warm = ser(worldFor(ch())); forgetWorlds(); ok(warm === ser(worldFor(ch())), `edit at ${at} refolds the same as cold`);
}
C.chat.splice(120, 2); { const warm = ser(worldFor(ch())); forgetWorlds(); ok(warm === ser(worldFor(ch())), 'delete far back refolds the same as cold'); }
const a = herFeelings('I am so scared and tired'), b = herFeelings('I am so scared and tired');
ok(JSON.stringify(a) === JSON.stringify(b) && a !== b, 'her feelings: cached read gives the same, as a copy', a);
b.push(['x', 1]); ok(herFeelings('I am so scared and tired').length === a.length, 'cached read not changed by the caller');
// 5.1.2: her side of the bond and her feelings move from what the report reads in her own message.
{
    const { weavePrompt } = await import('../../engine/weave.js');
    const ask = weavePrompt({ v5: true, n: 'Easterman', u: 'Lamb', bond: true }).join('\n'), steer = weavePrompt({ v5: true, n: 'Easterman', u: 'Lamb', bond: true, sides: 'steer' }).join('\n');
    ok(/sides: [^\n]*Lamb's toward Easterman only from what the player's message shows/.test(ask), 'the report asks for her side, from her message only');
    ok(!/Lamb's toward Easterman/.test(steer), 'with I steer, her side is not asked for');
    const M = await import('../../app/model.js');
    reset({ v5: true }); C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
    C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
    CH.getState(ch()).enabled = true;
    user('"Don\'t touch me," I snap, shoving his hand away.');
    bot('He steps back.' + w('moment: she pushes him away | landed: Lamb: angry strongly at Doctor Easterman / he touched her | sides: Lamb trust down clearly (he touched her)'));
    const t = M.dials(ch()).find(d => d.key === 't');
    ok(t.user.now < 0, 'her trust moved from the report', t.user);
    const her = Object.values(worldFor(ch()).people).find(p => p.role === 'user');
    ok(Object.values(her.feel).some(f => f.id === 'angry' && f.src === 'read'), 'her anger applied, marked as read', her.feel);
}
// 5.1.3: a feeling can build through a scene (a stronger word for the same cause lifts it); the same word again doesn't.
{
    const { landFeeling } = await import('../../engine/v5/fold.js');
    const p = { feel: {} };
    landFeeling(p, { feeling: 'angry', delta: 4, cause: 'the insult' }, 1); const a = Object.values(p.feel)[0].v;
    landFeeling(p, { feeling: 'angry', delta: 4, cause: 'the insult' }, 3); const b = Object.values(p.feel)[0].v;
    landFeeling(p, { feeling: 'angry', delta: 15, cause: 'the insult' }, 5); const c = Object.values(p.feel)[0].v;
    ok(a === b, 'the same word for the same cause soon after is an echo (no change)', [a, b]);
    ok(c >= 45, 'a stronger word for the same cause still lifts it', c);
}
// 5.1.3: her feelings from before Moodweaver 5 carry over as feelings, and her faces and self are kept.
{
    reset({ v5: true }); C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
    C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
    CH.getState(ch()).enabled = true; const me = CH.getUserState(); me.enabled = true; me.moods = { ...(me.moods ?? {}), devoted: 60 };
    forgetWorlds();
    user('I smile at him across the ward.');
    bot('He nods.' + w('moment: she smiles | faces: Lamb to the nurses: cheerful'));
    const her = Object.values(worldFor(ch()).people).find(p => p.role === 'user');
    ok(Object.values(her.feel).some(f => f.id === 'devoted' && f.src === 'old'), 'her old feeling carried over as a feeling', her.feel);
}
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
