import type {StickerDefinition} from '../sticker-definition';
import drawing from './drawing.svg';
import {pop, scatter} from './animations';

export const confetti = {
  id: 'CONFETTI',
  name: 'Confetti',
  drawing,

  animations: {
    idle: pop,
    landed: scatter
  }
} satisfies StickerDefinition;
