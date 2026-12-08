// 4.10.0: the layers reach Claude with their substance and fewer repeated props; discovery weighs what the story
// showed, not the engine's own held picks; the story can bring a dynamic in before the meters reach it.
const B = await import('../../engine/bond.js'), D = await import('../../engine/discovery.js');
const { DYNAMICS } = await import('../../data/catalogue/dynamics.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
const row = n => DYNAMICS.find(r => r[0] === n), cue = n => row(n)[2]('Nate', 'Uma');

// Example lists rest on most replies; the core stays.
ok(B.cueNow(cue('Doctor\'s orders'), 0) === 'Nate\'s care for Uma is also control', 'example list trimmed', B.cueNow(cue('Doctor\'s orders'), 0));
ok(B.cueNow(cue('Doctor\'s orders'), 1) === cue('Doctor\'s orders'), 'full description one reply in four');
ok(B.cueNow(cue('Trauma bond'), 0) === cue('Trauma bond'), 'substance after the colon (no props) is kept whole');
ok(/holds the keys and Uma has started to need Nate$/.test(B.cueNow(cue('Stockholm drift'), 2)), 'footsteps rest, the substance stays', B.cueNow(cue('Stockholm drift'), 2));

// The layer underneath without its name.
const dyn = { name: 'Comfortable silence', cue: 'they are easy together', group: 'romance' };
const lines = B.bondBetween({ dynamic: dyn, under: { name: 'Comfortable cage', cue: cue('Comfortable cage'), group: 'captor', unnamed: true } }, 'Nate', 'Uma', [], { names: false, at: 1 });
ok(lines.some(l => /^underneath, slower to change: Uma's confinement is comfortable/.test(l) && !/comfortable cage/i.test(l) && /a few good moments don't undo it/.test(l)), 'underneath goes unnamed, with its substance', lines);

// Discovery: a sweet scene over a darker layer isn't evidence against it; held-over picks count for little.
const group = n => ({ 'Comfortable cage': 'captor', 'Comfortable silence': 'romance', 'Trauma bond': 'toxic' })[n] ?? '';
const pt = (pos, dy, du, dh) => ({ pos, point: { dy, du, ...(dh ? { dh: 1 } : {}) }, events: [] });
const sweetOverDark = D.discover([...Array(12)].map((_, i) => pt(i, i < 4 ? 'Comfortable cage' : 'Comfortable silence', i < 4 ? undefined : 'Comfortable cage')), group);
const g = sweetOverDark.find(x => x.name === 'Comfortable cage');
ok(g && g.against === 0, 'sweet scenes with the dark one still underneath: nothing counted against it', sweetOverDark);
const fresh = D.discover([...Array(10)].map((_, i) => pt(i, 'Trauma bond')), group), held = D.discover([...Array(10)].map((_, i) => pt(i, 'Trauma bond', undefined, i > 0)), group);
ok(held[0].share < fresh[0].share, 'a pick only held over from the reply before weighs less than one the reply showed', [fresh[0].share, held[0].share]);

// The story ahead of the numbers.
const d = { f: 10, r: 10, t: 0, p: 0, l: 0, sx: false };
const sg = { o: { c: {}, u: { approval: 2, captivity: 2 } }, oa: { c: {}, u: { captivity: 2 } }, ox: { c: {}, u: {} }, held: { c: null, u: true }, hidden: null, married: false, work: false, clinic: false, pats: [], need: { c: 0, u: 0 }, n: 20 };
const r = B.rankDynamics(d, [], { sig: sg, groups: {}, words: new Set() });
const sd = r.find(x => x.row[0] === 'Stockholm drift');
ok(sd && sd.early, 'held, attached because of it, seeking approval: Stockholm drift comes in before the meters', r.slice(0, 5).map(x => x.row[0]));
ok(!B.rankDynamics(d, [], { sig: null, groups: {}, words: new Set() }).some(x => x.row[0] === 'Stockholm drift'), 'without that evidence the meters still decide');
ok(!B.rankDynamics(d, [], { sig: { ...sg, oa: { c: {}, u: {} }, o: { c: {}, u: {} } }, groups: {}, words: new Set() }).some(x => x.row[0] === 'Stockholm drift' && x.early), 'held alone is not enough to jump ahead');
console.log(bad ? `${bad} wrong` : 'layers and discovery ok'); process.exit(bad ? 1 : 0);
