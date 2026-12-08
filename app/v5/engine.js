// Moodweaver 5: which engine a character runs on, and version 5's own place in the chat's data.
// Version 5 is the default. "Go back to classic" (Settings > Just for [character]) runs the 4.11 engine for that
// character instead; the two never run together. Version 5 keeps everything it works out under its own key
// (chatMetadata.moodweaver.v5) and never writes the classic engine's state, so going back, or reinstalling 4.11.1,
// picks up where the classic engine left off.
import { charSystem, settings } from '../settings.js';
import { KEY, ctx } from '../state.js';

// settings().engine 'classic' runs everyone on the classic engine unless a character is set otherwise (the old tests use it).
export const isV5 = ch => Boolean(ch) && charSystem(ch, 'classic') !== true && !(settings().engine === 'classic' && charSystem(ch, 'classic') !== false);
export function v5Meta(create = true) {
    const meta = ctx().chatMetadata?.[KEY]; if (!meta) return null;
    if (!meta.v5 && !create) return null;
    meta.v5 ??= { ver: 1, base: {}, edits: [], kept: {}, dismissed: {}, confirmed: {} };
    const m = meta.v5;
    m.base ??= {}; m.edits ??= []; m.kept ??= {}; m.dismissed ??= {}; m.confirmed ??= {};
    return m;
}
// The classic engine's saved state for a person, read as it is (never through the version 5 view).
export const rawState = key => ctx().chatMetadata?.[KEY]?.characters?.[key] ?? null;
export const rawUser = () => ctx().chatMetadata?.[KEY]?.user ?? null;
