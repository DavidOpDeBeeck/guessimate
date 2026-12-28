import type {StickerDefinition} from '../sticker-definition';
import drawing from './drawing.svg';
import {wave, bounce} from './animations';

export const thumbsUp = {
  id: 'THUMBS_UP',
  name: 'Thumbs up',
  drawing,

  animations: {
    idle: wave,
    landed: bounce
  }
} satisfies StickerDefinition;
