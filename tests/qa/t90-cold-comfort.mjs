// 5.1.28 (her report): Easterman kept "feeling cold" in her bed during a foot rub, and his comfort never rose. Being cold
// is the body, not a feeling; an undirected cold mood fades; comfort comes back when the story stops saying it's low,
// and being warmed beats "cold" on the board. Her words about his cold foot aren't her own needs.
import './sim.mjs';
const F = await import('../../engine/v5/fold.js'), B = await import('../../engine/board.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got ?? ''); } else console.log('ok  ', m); };
ok(F.bodyNotFeeling({ feeling: 'cold', cause: 'the room' }) && F.bodyNotFeeling({ feeling: 'cold' }) && F.bodyNotFeeling({ feeling: 'cold feet', cause: 'bare floor' }), 'cold from the room, plain cold, cold feet: body, not a feeling');
ok(!F.bodyNotFeeling({ feeling: 'cold', about: 'Lamb', cause: 'she lied to him' }) && !F.bodyNotFeeling({ feeling: 'detached', cause: 'the room' }), 'cold at Lamb over a lie stays a feeling; detached stays a feeling');
ok(!F.isLasting({ id: 'icy', v: 50 }) && F.isLasting({ id: 'icy', v: 50, about: 'Lamb' }), 'an undirected cold mood fades; cold at someone lasts');
const sim = boards => B.simulateNeeds(boards.map((physical, i) => ({ index: i, board: { physical, state: '' }, needs: {}, deltas: {} })), { self: true }).values.comfort;
ok(sim(['cold feet', 'cold feet warming in her lap']) >= 75, 'being warmed beats cold in the same phrase', sim(['cold feet', 'cold feet warming in her lap']));
ok(sim(['chilled, shivering']) <= 35, 'plain cold still lowers comfort');
ok(sim(['chilled, shivering', 'fine', 'fine', 'fine']) >= 60, 'comfort comes back once the board stops saying it', sim(['chilled, shivering', 'fine', 'fine', 'fine']));
ok(!('comfort' in B.needsInText('Lamb rubs his cold foot between her hands.', 'he')), 'his cold foot in her message is not her comfort');
ok(B.needsInText('Lamb shivers, cold to the bone.', 'he').comfort <= 35, 'her own cold still counts');
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
