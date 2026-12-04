// Inked line icons (2.2): one 24-unit grid, drawn with currentColor so they take the colour of whatever holds them.
// Used by the dock, the chapter tabs, the page headers and the top bar instead of text symbols, so every icon has
// the same weight and size on every phone.
const P = {
    items: '<path d="M4 8l8-4 8 4-8 4z"/><path d="M4 8v8l8 4 8-4V8"/><path d="M12 12v8"/>',
    crime: '<circle cx="10" cy="10" r="5.5"/><path d="M14 14l6 6"/><path d="M8 9.5c.6-1.4 2.6-1.6 3.4-.4M7.6 12c1.2.9 3 .9 4.4-.2"/>',
    scene: '<circle cx="10" cy="13" r="4.5"/><path d="M10 5.5v1.3M10 19.2v1.3M2.5 13h1.3M16.2 13h1.3M4.7 7.7l.9.9M4.7 18.3l.9-.9"/><path d="M18.5 3.2a3.6 3.6 0 1 0 2.6 6.3a4.4 4.4 0 0 1-2.6-6.3z"/>',
    planet: '<circle cx="12" cy="12" r="5.6"/><ellipse cx="12" cy="12" rx="10.5" ry="3" transform="rotate(-18 12 12)"/>',
    earth: '<circle cx="11.5" cy="12.5" r="7"/><path d="M7 10.5c1.8.8 2.6-.8 4.4 0s1.8 2.4 3.6 1.6M7.6 15.6c1.6-.8 3.4.8 5 0"/><circle cx="20.5" cy="4.5" r="1.6"/>',
    side: '<circle cx="12" cy="12" r="6"/><path d="M12 6a6 6 0 0 1 0 12z" fill="currentColor" stroke="none" opacity=".35"/>',
    bond: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
    story: '<path d="M5 20c5-2.5 10-8.5 14-16-5 1.6-9.2 5.8-11 11"/><path d="M5 20l2.6-5"/>',
    music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    close: '<path d="M6 9l6 6 6-6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    mood: '<path d="M15.5 4a8 8 0 1 0 4.5 13.5A7 7 0 0 1 15.5 4z"/>',
    needs: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none" opacity=".45"/>',
    you: '<circle cx="12" cy="9" r="3.6"/><path d="M5 20c1.2-3.6 3.8-5.4 7-5.4s5.8 1.8 7 5.4"/>',
    state: '<path d="M6 4h9l3 3v13H6z"/><path d="M9 10h6M9 14h6M9 18h3"/>',
    trait: '<path d="M12 3l2.2 6.3L21 9.5l-5.4 4.1L17.6 20 12 16.2 6.4 20l2-6.4L3 9.5l6.8-.2z"/>',
    psyche: '<circle cx="12" cy="12" r="8"/><path d="M12 4a4 4 0 0 1 0 8a4 4 0 0 0 0 8"/>',
    skills: '<path d="M5 19l9-9M14 4l6 6-3 3-6-6zM4 20l2-2"/>',
    period: '<path d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-5h4v5"/>',
    wants: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    dyn: '<path d="M4 15c3-6 6-6 8 0s5 6 8 0"/><circle cx="4" cy="15" r="1.4"/><circle cx="20" cy="15" r="1.4"/>',
    rel: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 19c.8-3 2.8-4.5 5-4.5s4.2 1.5 5 4.5M11 19c.8-3 2.8-4.5 5-4.5s4.2 1.5 5 4.5"/>',
    turn: '<path d="M5 9h12l-3-3M19 15H7l3 3"/>',
    intimacy: '<path d="M12 19s-6-3.8-6-8.4A3.4 3.4 0 0 1 12 8.4a3.4 3.4 0 0 1 6 2.2c0 4.6-6 8.4-6 8.4z"/><path d="M9 4.5c1 .8 2 .8 3 0s2-.8 3 0"/>',
    star: '<path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" fill="currentColor" stroke="none"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    read: '<path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
};
export const ICON_NAMES = Object.keys(P);
export const icon = (name, cls = '') => P[name] ? `<svg class="mw-i${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[name]}</svg>` : '';
