// Moodweaver 5: her say on the weave (links she removes) and what the Us page shows.
import { persist } from '../chat.js';
import { v5Meta } from './engine.js';

export const linkKey = m => `${String(m.who).toLowerCase()}|${String(m.a).toLowerCase()}|${String(m.b).toLowerCase()}`;
export const linksOff = () => v5Meta(false)?.linkOff ?? {};
export const liveLinks = (links = []) => { const off = linksOff(); return links.filter(m => !off[linkKey(m)]); };
export async function setLinkOff(key, on = true) {
    const m = v5Meta(); if (!m || !key) return;
    m.linkOff ??= {}; if (on) m.linkOff[key] = true; else delete m.linkOff[key];
    m.rev = (m.rev ?? 0) + 1; await persist(null);
}
