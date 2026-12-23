import {Trick} from '../../session/models/session.model';

export type Rarity = 'common' | 'rare' | 'legendary';

const RARITY: Record<Trick, Rarity> = {
  GLIDE: 'common',
  SPIN: 'common',
  FLOAT: 'common',
  CURVE: 'rare',
  FLIP: 'rare',
  SLAM: 'rare',
  SLINGSHOT: 'rare',
  COIN: 'rare',
  LOOP: 'legendary',
  ZIGZAG: 'legendary',
  BOOMERANG: 'legendary',
  BANK: 'legendary',
  DROP: 'legendary',
  WARP: 'legendary',
};
export const rarityOf = (trick: Trick) => RARITY[trick];

export const GREY = 'var(--on-table-stroke)';
export const CORAL = 'var(--color-coral)';
export const YELLOW = 'var(--color-sunny)';
export const OUTLINE = '#f59e0b';

export const sparkle = (size: number) =>
  `<svg viewBox="-2 -2 28 28" width="${size}" height="${size}" style="display:block;overflow:visible"><path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" style="fill:${YELLOW};stroke:${OUTLINE};stroke-width:1.6;stroke-linejoin:round"/></svg>`;
