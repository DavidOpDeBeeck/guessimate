// The five reactions, drawn flat in the table's own colours so they look the same on every machine. As stickers they get a white edge.
import {Emoji} from '../../session/models/session.model';

export const EMOJIS: { type: Emoji; label: string }[] = [
  {type: 'THUMBS_UP', label: 'Thumbs up'},
  {type: 'CONFETTI', label: 'Confetti'},
  {type: 'HEART', label: 'Heart'},
  {type: 'FIRE', label: 'Fire'},
  {type: 'LIGHTNING', label: 'Lightning'},
];

export const CORAL = 'var(--color-coral)';
export const GOLD = '#ffbe1a';
const HEART = 'M24 41C10.500 31.500 5.500 24.500 5.500 17.200 5.500 11.500 9.800 7.500 14.800 7.500c3.900 0 7.300 2.200 9.200 5.800 1.900-3.600 5.300-5.800 9.200-5.800 5 0 9.300 4 9.300 9.700 0 7.300-5 14.300-18.500 23.800Z';
const FLAME = 'M24.500 4.500C26.500 12.500 38 17.500 38 29.800a14 14 0 0 1-28 0c0-6.300 3.300-10.300 6.800-13.600.4 3.500 1.900 5.600 3.900 5.600 3.300-4.300 1.300-10.800 3.800-17.300Z';
const BOLT = 'M28.500 5.500 11.500 27H22l-3.500 15.500L37 20.500H26Z';
const HAND = 'M17.500 23 24 8.500c3 0 4.900 2.300 4.300 5.400L27 20.500h10.200c2.900 0 4.700 2.500 3.900 5.200l-3 11.300A5 5 0 0 1 33.300 40.500H17.500Z';
const CUFF = 'M7.500 23.500h4.500v17H7.500Z';
const CONE = 'M7.500 41 16.500 19 29 31.500Z';
const BITS = 'M32.500 9.500h.1M40.500 20.500h.1M22.500 9h.1M39 32h.1';

/** The outline a sticker's white edge follows, and the drawing. Strokes in the shape's own colour round its corners. */
const ART: Record<Emoji, { edge: string; art: string }> = {
  HEART: {edge: HEART, art: `<path d="${HEART}" fill="${CORAL}"/>`},
  FIRE: {edge: FLAME, art: `<path d="${FLAME}" fill="${CORAL}"/><path d="M24 25.500c3.800 3.800 6.500 6.500 6.500 10.500a6.500 6.500 0 0 1-13 0c0-4 2.700-6.700 6.500-10.500Z" fill="${GOLD}"/>`},
  LIGHTNING: {edge: BOLT, art: `<path d="${BOLT}" fill="${GOLD}" stroke="${GOLD}" stroke-width="3" stroke-linejoin="round"/>`},
  THUMBS_UP: {edge: HAND + CUFF, art: `<path d="${HAND}" fill="${GOLD}" stroke="${GOLD}" stroke-width="3" stroke-linejoin="round"/><path d="${CUFF}" fill="${CORAL}" stroke="${CORAL}" stroke-width="3" stroke-linejoin="round"/>`},
  CONFETTI: {
    edge: CONE + BITS,
    art:
      `<path d="${CONE}" fill="${CORAL}" stroke="${CORAL}" stroke-width="3" stroke-linejoin="round"/><path d="m13 28 7 7" stroke="${GOLD}" stroke-width="4"/>` +
      `<path d="M27 21.500c1.500-4 5-3 6.500-6.500" stroke="${GOLD}" stroke-width="3.200" stroke-linecap="round" fill="none"/><path d="M32.500 8.500h.1M40.500 20.500h.1" stroke="${CORAL}" stroke-width="5.500" stroke-linecap="round"/><path d="M22.500 9.500h.1M39 32h.1" stroke="${GOLD}" stroke-width="5.500" stroke-linecap="round"/>`,
  },
};

const white = (path: string) => `<path d="${path}" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>`;
const bit = (spot: string, color: string, x: number, y: number) => `<g class="live-bit" style="--x:${x}px;--y:${y}px">${white(spot)}<path d="${spot}" stroke="${color}" stroke-width="5.500" stroke-linecap="round"/></g>`;

/** The same stickers with their parts apart. Small movements stay inside the white edge; where the whole shape moves, its edge goes along. */
const LIVE: Record<Emoji, string> = {
  HEART: `${white(HEART)}<g class="live-heart">${ART.HEART.art}</g>`,
  FIRE:
    `${white(FLAME)}<path class="live-flame" d="${FLAME}" fill="${CORAL}"/>` +
    `<path class="live-ember" d="M24 25.500c3.800 3.800 6.500 6.500 6.500 10.500a6.500 6.500 0 0 1-13 0c0-4 2.700-6.700 6.500-10.500Z" fill="${GOLD}"/>`,
  LIGHTNING: `<g class="live-bolt">${white(BOLT)}${ART.LIGHTNING.art}<path class="live-flash" d="${BOLT}" fill="#fff6c9" stroke="#fff6c9" stroke-width="3" stroke-linejoin="round"/></g>`,
  THUMBS_UP: `<g class="live-thumb">${white(HAND + CUFF)}${ART.THUMBS_UP.art}</g>`,
  CONFETTI:
    bit('M32.500 9h.1', CORAL, 1.5, -4) + bit('M40.500 20.500h.1', CORAL, 4, -1) + bit('M22.500 9.300h.1', GOLD, -1, -4) + bit('M39 32h.1', GOLD, 4, 1.5) +
    `<g class="live-cone">${white(CONE)}<path d="${CONE}" fill="${CORAL}" stroke="${CORAL}" stroke-width="3" stroke-linejoin="round"/><path d="m13 28 7 7" stroke="${GOLD}" stroke-width="4"/>` +
    `<path d="M27 21.500c1.500-4 5-3 6.500-6.500" stroke="${GOLD}" stroke-width="3.200" stroke-linecap="round" fill="none"/></g>`,
};

/** The drawing as markup, for things that fly outside a template. */
export const emoteSvg = (type: Emoji, sticker = false, live = false) => {
  const {edge, art} = ART[type];
  const shadow = sticker ? ';filter:drop-shadow(0 1.500px 1.500px rgba(30,20,10,.32))' : '';
  return `<svg viewBox="0 0 48 48" fill="none" style="display:block;width:100%;height:100%;overflow:visible${shadow}" aria-hidden="true">${live ? LIVE[type] : (sticker ? white(edge) : '') + art}</svg>`;
};

/** Only its cut-out shape, for the place it was taken from. */
export const gapSvg = (type: Emoji) =>
  `<svg viewBox="0 0 48 48" style="display:block;width:100%;height:100%;overflow:visible" aria-hidden="true"><path d="${ART[type].edge}" fill="currentColor" stroke="currentColor" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
