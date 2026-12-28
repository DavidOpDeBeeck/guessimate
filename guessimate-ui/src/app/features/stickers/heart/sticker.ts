import type {StickerDefinition} from '../sticker-definition';
import drawing from './drawing.svg';
import {heartbeat, floatingHearts} from './animations';

export const heart = {
  id: 'HEART',
  name: 'Heart',
  drawing,

  animations: {
    idle: heartbeat,
    landed: floatingHearts
  }
} satisfies StickerDefinition;
