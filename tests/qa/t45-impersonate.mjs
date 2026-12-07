// 4.4.0: impersonation context is physical continuity only: never the player's feelings, wants or decisions.
import { C, CH, reset, user, bot, rec, w } from './sim.mjs';
const I = await import('../../app/impersonate.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset(); user('I pick up the knife.'); rec();
bot('He watches her.' + w(`moods jealous +20 | you: bruised wrist, tipsy | seems afraid, wants to leave | things knife: in ${C.name1}’s hand; letters: in ${C.name2}’s coat`)); rec();
const t = I.impersonationNote(CH.target());
console.log(t);
ok(/knife \(in Lily/.test(t), 'what she carries');
ok(/letters/.test(t) && /Elsewhere/.test(t), 'where other things are');
ok(/bruised wrist/.test(t), 'what the story left on her body');
ok(!/afraid|leave|jealous/i.test(t), 'none of her read feelings or wants, nor his feelings');
ok(/comes from the player's own messages/.test(t), 'says her mind is hers');
CH; const S = await import('../../app/settings.js'); S.settings().impersonateContext = false;
ok(I.impersonationNote(CH.target()) === '', 'off sends nothing');
process.exit(bad ? 1 : 0);
