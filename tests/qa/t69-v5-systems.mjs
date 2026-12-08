// 5: systems outside the note read the live v5 picture, not the saved classic moods (which v5 never writes, so they
// would freeze): music, the timeline and story-thread cycles go through liveState.
import { C, reset, user, bot, rec, ch, w } from './sim.mjs';
const CHAT = await import('../../app/chat.js');
const { liveState } = await import('../../app/v5/view.js');
const LOG = await import('../../app/storylog.js');
let bad = 0; const ok = (c, m, got) => { if (!c) { bad++; console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } else console.log('ok  ', m); };
reset({ v5: true });
C.name1 = 'Lamb'; C.name2 = 'Doctor Easterman';
C.characters[0] = { name: 'Doctor Easterman', avatar: 'easterman.png', description: 'Doctor Easterman is a man, 41.', personality: '', scenario: '', first_mes: '', mes_example: '' };
const st = CHAT.getState(ch()), me = CHAT.getUserState();
st.enabled = true; me.enabled = true; st.gender = 'he'; me.gender = 'she';
user('Lamb lies to him.'); rec();
const m = bot('He finds out.' + w('moment: Easterman finds out Lamb lied | landed: Doctor Easterman: angry strongly at Lamb / she lied')); rec();
const live = liveState('char');
const angerIds = Object.entries(live?.moods ?? {}).filter(([, v]) => v > 0).map(([id]) => id);
ok(angerIds.length > 0, 'the live view has the feeling the report landed', angerIds);
ok(!angerIds.some(id => (st.moods?.[id] ?? 0) > 0), 'and the saved classic moods were never written');
const pt = LOG.recordPoint ? LOG.recordPoint(ch(), m, C.chat) : null;
ok(angerIds.some(id => JSON.stringify(pt ?? {}).includes(id)), 'the timeline point records the live feeling', pt);
console.log(bad ? `${bad} failing` : 'all passing');
process.exit(bad ? 1 : 0);
