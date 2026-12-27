import type {StickerDefinition} from '../sticker-definition';
import drawing from './drawing.svg';
import {flicker, sparks} from './animations';

export const fire = {
  id: 'FIRE',
  name: 'Fire',
  drawing,

  animations: {
    idle: flicker,
    landed: sparks
  }
} satisfies StickerDefinition;
