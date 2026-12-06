// Edit the prose of the newest reply (not its hidden line): do prose-read effects follow the edit?
import { C, R, CH, reset, user, bot, rec, st, w } from './sim.mjs';
reset(); st(); st().inventory = [{ id: 'k', text: 'hunting knife', carried: true }];
user('Party?'); const m = bot('He snorts a line of coke off the table. He tosses the knife in the car.' + w('moods reckless +10')); rec();
const show = l => console.log(l.padEnd(14), 'facts/moods', JSON.stringify(Object.fromEntries(Object.entries(st().moods).filter(([,v])=>v>0))), '| knife at', st().inventory[0].at ?? '(on him)');
show('after reply:');
m.mes = 'He refuses the coke and keeps the knife on him.' + w('moods reckless +10'); m.swipes[0] = m.mes; console.log(rec());
show('after edit:');
