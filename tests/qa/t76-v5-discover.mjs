// 5 S6: discoveries. Story proposals become discoveries (near duplicates count as one, a longer name grows from a
// shorter one), go out only when kept or named twice, with her send option, and her say (keep, rename, dismiss, pin,
// more of this) works. The Discoveries view renders on the Dynamics page.
import { C, reset, user, bot, rec, ch, w, note, CH, ST } from './sim.mjs';
import { discoveries5, setDiscovery, setSendMode5 } from '../../app/v5/discover.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CH.getState(ch()); st.enabled = true; st.gender = 'he';
const line = n => (n.match(/What the story (has become|between them)[^\n]*/) ?? [''])[0];
user('Hi.'); rec(); bot('He locks the ward door behind her.' + w('moment: he locks her in the ward | propose: The Locked Ward (Lamb)')); rec();
user('Let me out.'); rec();
let { note: n1 } = await note();
ok(/as a name, not a script: The Locked Ward\.$/.test(line(n1)), 'named once: sent from the first time (5.1.4)', line(n1));
ok(/that the notes don't already give/.test((await note()).guide + n1), 'propose ask: not a name the notes give');
bot('He keeps the key on him.' + w('moment: he pockets the key | propose: the locked ward')); rec();
user('Please.'); rec();
let { note: n2 } = await note();
ok(/What the story has become, as a name, not a script: The Locked Ward\./.test(line(n2)) && (line(n2).match(/Locked Ward/gi) ?? []).length === 1, 'named twice: still one label', line(n2));
bot('She starts to like the routine.' + w('moment: she settles into the routine | propose: The Locked Ward, and liking it (Lamb)')); rec();
let L = discoveries5(ch());
const grown = L.find(d => /liking it/.test(d.name));
ok(grown?.grewFrom === 'The Locked Ward', 'lineage: grew from the shorter one', grown);
await setDiscovery(ch(), grown.key, { state: 'kept' });
user('Fine.'); rec();
let { note: n3 } = await note();
ok(/The Locked Ward, and liking it\./.test(line(n3)) && !/underneath, The Locked Ward\b/.test(line(n3)), 'kept: sent; the one it grew from is not sent beside it', line(n3));
await setSendMode5(ch(), 'substance');
let { note: n4 } = await note();
ok(/as history: it grew from she settles into the routine/.test(line(n4)) && !/liking it/.test(line(n4)), 'history only: moments, no name', line(n4));
await setSendMode5(ch(), 'both'); await setDiscovery(ch(), grown.key, { lean: true, name: 'Ward Life' });
let { note: n5 } = await note();
ok(/Ward Life, which the player wants more of \(it grew from/.test(line(n5)), 'rename + more of this, both', line(n5));
await setDiscovery(ch(), grown.key, { state: 'dismissed', lean: false });
let { note: n6 } = await note();
ok(!/Ward Life/.test(n6), 'dismissed: not sent');
await setSendMode5(ch(), 'off');
let { note: n7 } = await note();
ok(!line(n7), 'off: nothing sent');
// The page.
const DYN = await import('../../panel/v2/dyn.js');
ST.ui.dynSub = 'patterns';
const html = DYN.dynBody(ch(), () => '');
ok(/>Discoveries</.test(html) && /data-disc-send="labels"/.test(html) && /Ward Life/.test(html) && /Bring back/.test(html), 'Discoveries view renders', html.slice(0, 300));
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
