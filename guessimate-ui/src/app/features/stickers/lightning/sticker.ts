import type {StickerDefinition} from '../sticker-definition';
import drawing from './drawing.svg';
import {flash, shock} from './animations';

export const lightning = {
  id: 'LIGHTNING',
  name: 'Lightning',
  drawing,

  animations: {
    idle: flash,
    landed: shock
  }
} satisfies StickerDefinition;
