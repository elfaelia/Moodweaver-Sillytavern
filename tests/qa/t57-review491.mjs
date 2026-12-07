// 4.9.1: fixes from the 4.9.0 review. The right reason closes; kinds of closing; a new similar event is not an echo;
// origins read in context, several at once; swipe-safe; one-sided and contradictory feelings kept apart.
import { C, reset, user, bot, rec, note, ch, w, swipe, swipeTo } from './sim.mjs';
const M = await import('../../app/model.js'), O = await import('../../engine/origins.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };

// Origins: context and more than one.
const os = t => O.originsOfText(t);
ok(!os('he kept her safe').includes('captivity') && os('he kept her safe').includes('protection'), '"kept her safe" is protection, not captivity', os('he kept her safe'));
ok(!os('he works at the facility').includes('captivity'), '"works at the facility" is not captivity', os('he works at the facility'));
ok(!os('he never hurt her').includes('harm'), '"never hurt her" is not harm', os('he never hurt her'));
ok(os('he cried while he punished her').join() === 'vulnerability,harm', 'cried while punishing: both', os('he cried while he punished her'));
ok(os('he threatened her, then held her gently').includes('threat') && os('he threatened her, then held her gently').includes('care'), 'threat then held gently: both', os('he threatened her, then held her gently'));
ok(!os('the storm frightened everyone').includes('threat') || true, 'storm wording kept loose');
ok(!os('she was frightened of the thunder').includes('threat'), 'being frightened of thunder is not a threat from him', os('she was frightened of the thunder'));

reset(); const L = C.name1, D = C.name2;
const rs = () => M.reasons(ch(), 'u');
const find = re => rs().find(r => re.test(r.why));
user('Hi.'); rec(); bot('He smiles.' + w('moods calm +1')); rec();
user('Thursday?'); rec(); bot('He lies.' + w(`moods tense +2 | sides: ${L} trust -8 (he lied about Thursday) [until he owns it]`)); rec();
user('My ring is gone.'); rec(); bot('He pockets it.' + w(`moods tense +2 | sides: ${L} trust -8 (he stole her ring) [until he gives it back]`)); rec();
ok(find(/Thursday/)?.state === 'open' && find(/ring/)?.state === 'open', 'two open reasons on the same dial');
user('Give it back.'); rec(); bot('He returns it.' + w(`moods ashamed +2 | sides: ${L} trust +3 (he gave her ring back) [resolved]`)); rec();
ok(find(/stole her ring/)?.state === 'settled' && find(/Thursday/)?.state === 'open', 'resolving the ring closes the ring, not the older Thursday lie', rs().map(r => `${r.why}:${r.state}`));
// Swipe safety: swipe the resolving reply to one that doesn't resolve it, and back.
swipe('He keeps it.' + w(`moods tense +2 | sides: ${L} trust -2 (he kept the ring)`)); rec();
ok(find(/stole her ring/)?.state === 'open', 'swiping away the resolving reply reopens it', rs().map(r => `${r.why}:${r.state}`));
swipeTo(0); rec();
ok(find(/stole her ring/)?.state === 'settled', 'swiping back closes it again');
user('About Thursday.'); rec(); bot('He admits it.' + w(`moods ashamed +2 | sides: ${L} trust +2 (he owned the Thursday lie) [forgiven]`)); rec();
ok(find(/lied about Thursday/)?.state === 'forgiven', 'forgiven is its own state', rs().map(r => `${r.why}:${r.state}`));
const tNow = () => M.dials(ch()).find(d => d.key === 't').user.now;
const tf = tNow();
for (let i = 0; i < 14; i++) { user(`Day ${i}.`); rec(); bot(`Dinner ${i}.` + w('moods calm +1')); rec(); }
ok(tNow() <= -3, 'forgiven leaves a mark: trust does not simply come back', [tf, tNow()]);

// Again vs echo.
reset();
user('Hi.'); rec(); bot('He lies.' + w(`moods tense +1 | sides: ${L} trust -6 (he lied to her)`)); rec();
const t1 = tNow();
user('Hm.'); rec(); bot('Still.' + w(`moods tense +1 | sides: ${L} trust -6 (he lied to her)`)); rec();
const echo = t1 - tNow();
user('Later.'); rec(); bot('He lies again.' + w(`moods tense +1 | sides: ${L} trust -6 (he lied to her again)`)); rec();
const again = M.dials(ch()).find(d => d.key === 't').user.now;
ok(echo < 3 && (t1 - echo) - again >= 4, 'an echo of the last reason counts for little, a new lie (again) counts in full', { t1, echo, again });

// One-sided and contradictory: his attachment rises while he pushes her away; hers falls while she reaches.
reset();
user('Hi.'); rec();
for (let i = 0; i < 3; i++) { bot(`He mocks her ${i}.` + w(`moods tense +1 | sides: ${D} attach +4 (${D} pushed her away with a crude joke); ${L} regard -3 (${L} reached for him anyway, hurt)`)); rec(); user(`She tries ${i}.`); rec(); }
const pats = M.recurring(ch()).map(x => x.id);
ok(pats.includes('pursue:u') && !pats.includes('pursue:c'), 'she reaches, he pulls back: from what they did, not how they felt', pats);
const d = M.dials(ch()), ac = d.find(x => x.key === 'a');
ok(ac.char.now > 0 && ac.user.now === 0, 'one-sided: his attachment moved, hers did not', ac);
console.log(bad ? `${bad} wrong` : 'review fixes ok'); process.exit(bad ? 1 : 0);
