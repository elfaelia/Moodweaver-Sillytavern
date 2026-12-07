// 4.4.0: impersonation context. When the player asks Claude to write her own character's message, Moodweaver used to
// send nothing at all. Now one short note goes, with physical continuity only: where and when, who is there, what she
// is wearing and carrying, what the story has left on her (body, clothes, substances, restraints), and where the
// things in play are. Never her feelings, intentions or decisions, and nothing about the other character's mind:
// those stay hers, and the impersonation writes from her own messages and persona.
import { getCast, playerName, target } from './chat.js';
import { liveChat, liveFor, reactions } from './replies.js';
import { things } from './model.js';
import { settings } from './settings.js';

const clean = (t, max = 90) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const mine = (where, u) => { const first = String(u).toLowerCase().split(/\s+/)[0]; return first && new RegExp(`\\b${first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(where); };
export function impersonationNote(ch = target(true), chat = liveChat()) {
    if (settings().impersonateContext === false || !ch) return '';
    const u = playerName(), parts = [];
    let board = null; try { board = liveFor(ch, chat); } catch { board = null; }
    const when = [board?.day, board?.time].map(x => clean(x, 40)).filter(Boolean).join(', '), where = clean(board?.location, 80);
    if (when || where) parts.push(`${[when, where].filter(Boolean).join(', at ')}.`);
    const here = [...new Set([ch.name, ...getCast(ch).filter(p => p.inScene && p.name).map(p => p.name)].map(x => clean(x, 40)).filter(Boolean))];
    if (here.length) parts.push(`With ${u}: ${here.join(', ')}.`);
    const outfit = clean(board?.userOutfit, 120); if (outfit) parts.push(`${u} is wearing: ${outfit}.`);
    let on = []; try { on = (reactions(ch, chat, board).condition ?? []).map(x => clean(x, 60)).filter(Boolean).slice(0, 6); } catch { on = []; }
    if (on.length) parts.push(`On ${u} from the story so far: ${on.join('; ')}.`);
    let list = []; try { list = things(ch, chat) ?? []; } catch { list = []; }
    const known = list.filter(t => t.where).slice(-8), held = known.filter(t => mine(t.where, u)), rest = known.filter(t => !held.includes(t)).slice(-4);
    if (held.length) parts.push(`${u} has: ${held.map(t => `${clean(t.name, 40)} (${clean(t.where, 60)}${t.state ? `, ${clean(t.state, 40)}` : ''})`).join('; ')}.`);
    if (rest.length) parts.push(`Elsewhere: ${rest.map(t => `${clean(t.name, 40)} (${clean(t.where, 60)})`).join('; ')}.`);
    if (!parts.length) return '';
    return `For continuity only, where things physically stand: ${parts.join(' ')} What ${u} feels, wants, says and decides comes from the player's own messages and persona, not from this.`;
}
