// 4.0.1 (new look): the painted art and the small drawn marks shared by the new pages. Images load only when a page
// that uses them is shown; the drawn stars are inline SVG, so they cost nothing.
const base = new URL('../../art/v2/', import.meta.url).href;
export const art = name => `${base}${name}.webp`;
export const CAST_MOONS = ['ice', 'teal', 'sand', 'jade', 'rust', 'lilac', 'moon'];
// A side character keeps the same moon: picked from their name.
export const castMoon = name => { let h = 0; for (const c of String(name ?? '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return CAST_MOONS[h % CAST_MOONS.length]; };
// Drawn stars: a long four-point star and a small eight-point one.
export const STAR4 = 'M10 0 11.6 8.4 20 10 11.6 11.6 10 20 8.4 11.6 0 10 8.4 8.4Z';
export const star4 = (size = 12, cls = '', style = '') => `<svg class="v2-star ${cls}"${style ? ` style="${style}"` : ''} width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true"><path d="${STAR4}"/></svg>`;
export const longStar = (w = 18, cls = '') => `<svg class="v2-star ${cls}" width="${w}" height="${w}" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0 11 8.2 20 10 11 11.8 10 20 9 11.8 0 10 9 8.2Z"/></svg>`;
export const chev = '<svg class="v2-cv" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5l3 3 3-3"/></svg>';
