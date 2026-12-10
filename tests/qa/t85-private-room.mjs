// 5.1.17: a private room in the newest text beats public words and a lit public place fact (her report: restraint
// in Lamb's private sleep room, "one of my notes places them out among other people").
import { publicScene } from '../../engine/scene-words.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
ok(publicScene('They sit in a booth at the diner. The waitress refills his cup.'), 'a diner is public');
ok(!publicScene('He sits on the edge of her bed in the sleep room and she pulls him close.', true), 'her sleep room beats a lit public place fact');
ok(!publicScene('Years ago, in his office at the clinic, strangers would train their eyes on him. Now he closes the door behind him.'), 'backstory words (office, strangers, train) no longer read as public');
ok(!publicScene('He holds her. <!-- weave: moment: they talk about the street party | ... -->'), 'hidden line ignored');
ok(publicScene('At the bar, everyone is watching them.'), 'the bar with people watching is public');
console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
