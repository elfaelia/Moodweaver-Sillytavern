// 3.3: painted planets (art/sky/p-*.webp). The character is the gold world, you are the rose one, and everyone else
// gets one of the rest, picked from their name so they keep the same planet every time. Pictures are set by class in
// style.css, so their paths resolve next to the stylesheet.
const CAST = ['ice', 'teal', 'sand', 'jade', 'rust', 'lilac', 'moon'];
const hash = s => [...String(s ?? '').toLowerCase()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const planetOf = (who, name = '') => who === 'char' ? 'gold' : who === 'user' ? 'rose' : CAST[hash(name) % CAST.length];
// A planet as an inline element; size in px.
export const planet = (kind, size, cls = '') => `<i class="mw-planet is-p-${kind}${cls ? ` ${cls}` : ''}" style="--s:${size}px" aria-hidden="true"></i>`;
