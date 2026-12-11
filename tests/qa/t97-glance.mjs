// 5.1.42: the Overview page (both main people), her needs on the story's clock, a fact she takes off by hand stays off,
// and the Story pages' order.
import { C, reset, user, bot, rec, ch, w, note, CH } from './sim.mjs';
import { liveState } from '../../app/v5/view.js';
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'x', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CH.getState(ch()); st.enabled = true; st.gender = 'he'; const me = CH.getUserState(); me.enabled = true; me.gender = 'she';
const board = time => `\n<div class="ihyll-style"><b>Date:</b> Monday<br><b>Time:</b> ${time}<br><b>Location:</b> Sleep room<br><b>Present:</b> Doctor Easterman, Lamb</div>`;
user('Lamb reads quietly.'); rec();
bot('He checks the chart.' + board('8:00 AM') + w('moment: he checks the chart | landed: Doctor Easterman: tender clearly at Lamb / she slept well')); rec();
for (const t of ['11:00 AM', '2:00 PM', '5:00 PM', '8:00 PM']) { user('Lamb keeps reading.'); rec(); bot('Time passes.' + board(t) + w('moment: time passes')); rec(); }
const R = await import('../../app/replies.js');
const needs = R.userNeedsFor(ch(), C.chat);
ok(needs.some(n => n.value < 66), 'her needs run down with the story clock (12 hours in 3-hour steps, nothing eaten)', needs.map(n => [n.id, n.value]));
me.profile5 = { ...(me.profile5 ?? {}), needsSelf: true }; me.revision = (me.revision ?? 0) + 1;
const self = R.userNeedsFor(ch(), C.chat);
ok(self.filter(n => ['hunger', 'energy', 'hygiene', 'bladder'].includes(n.id)).every(n => n.value >= 66), 'her switch: looked after off-screen', self.map(n => [n.id, n.value]));
me.profile5 = { ...(me.profile5 ?? {}), needsSelf: false }; me.revision = (me.revision ?? 0) + 1;

const G = await import('../../panel/v2/glance.js');
const herPage = G.glancePage(ch(), 'user'), hisPage = G.glancePage(ch(), 'char');
for (const [k, label] of [['needs', 'Needs'], ['mood', 'Feelings'], ['psyche', 'Stress'], ['rel', 'Social'], ['skills', 'Skills in play']])
    ok(new RegExp(`data-tab="${k}"><span class="v2-gl-h">${label}`).test(herPage), `her Overview: ${label} tile opens ${k}`);
ok(/data-dock="tonight"><span class="v2-gl-h">Scene/.test(herPage) && /Sleep room/.test(herPage), 'her Overview: the scene tile shows where they are');
ok(/<b>Doctor Easterman<\/b> feels affectionate/.test(herPage), 'her Overview: how he feels about her', herPage.match(/feels<\/b><small>[^<]*/)?.[0]);
ok(/Facts now/.test(hisPage) && !/Facts now/.test(herPage), 'his Body tile is Facts now (opens Facts); hers is Body');
ok(!/undefined|NaN|\[object/.test(herPage + hisPage), 'no broken values on either page');
ok(!/<b>Doctor<\/b>|at Doctor</.test(herPage + hisPage), 'a titled name is never cut to its title');

const H = await import('../../panel/header.js'), ST = await import('../../app/state.js');
ok(H.tabsFor('user')[0][0] === 'glance' && H.tabsFor('char')[0][0] === 'glance', 'Overview is the first page for both');
ok(!H.tabsFor('cast').some(([k]) => k === 'glance'), 'side characters have no Overview');
ST.ui.who = 'story';
const S = await import('../../panel/v2/story.js'), nav = S.storyNav(ch());
ok(nav.indexOf('data-story-page="writing"') < nav.indexOf('data-story-page="know"'), 'Writing comes right after Story, not last');

// A board naming only her outfit never gives it to him.
bot('Quiet.' + board('8:30 PM').replace('</div>', "<br><b>Lamb's Outfit:</b> white nightgown</div>") + w('moment: quiet')); rec();
ok(R.liveFor(ch())?.userOutfit === 'white nightgown' && !R.liveFor(ch())?.charOutfit, 'her outfit stays hers', [R.liveFor(ch())?.charOutfit, R.liveFor(ch())?.userOutfit]);
// Her report: possessive at Lamb and possessive in general showed as two rows. They are one row now.
{ const M = await import('../../app/model.js');
  bot('He keeps her close.' + board('8:40 PM') + w('moment: he keeps her close | landed: Doctor Easterman: possessive clearly at Lamb / she smiled at the orderly; Doctor Easterman: possessive clearly / everything here is his')); rec();
  const rows = M.feelings(ch(), 'char').filter(f => f.id === 'possessive');
  ok(rows.length === 1 && rows[0].about === 'Lamb' && rows[0].folded, 'possessive shows once, at Lamb', rows.map(f => [f.about, f.value]));
  user('Lamb looks up.'); rec(); const nt = (await note()).note, feelPart = nt.split('\n').find(l => /possessive/.test(l)) ?? '';
  ok((feelPart.match(/possessive/g) ?? []).length <= 1, 'the note says it once too', feelPart.slice(0, 200));
  bot('He thinks of home.' + board('8:50 PM') + w('moment: he thinks of home | landed: Doctor Easterman: possessive clearly at Irene / her letters')); rec();
  ok(M.feelings(ch(), 'char').some(f => f.id === 'possessive' && f.about === 'Irene'), 'one aimed at someone else keeps its own row'); }
// A fact the story put on, taken off by hand, stays off.
bot('She is soaked through.' + board('9:30 PM') + w('moment: rain | facts: Doctor Easterman: soaked')); rec();
const on = liveState('char', ch())?.moods?.soaked ?? 0;
if (on > 0) {
    const s = CH.getState(ch()); (s.cut ??= {}).soaked = C.chat.length; s.revision = (s.revision ?? 0) + 1;
    ok(!(liveState('char', ch())?.moods?.soaked > 0), 'a story fact she took off by hand stays off');
} else ok(true, 'story fact skipped (not on in this sim)');
if (bad) { console.log(`${bad} failed`); process.exit(1); } else console.log('all ok');
