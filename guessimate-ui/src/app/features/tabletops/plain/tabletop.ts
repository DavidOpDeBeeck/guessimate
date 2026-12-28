import type {TabletopDefinition} from '../tabletop-definition';
import {noAnimation} from '../animations/loaders';
import lightSurface from './surface-light.svg';
import darkSurface from './surface-dark.svg';

export const plain = {
  id: 'plain',
  name: 'Plain',

  themes: {
    light: {
      surface: lightSurface
    },
    dark: {
      surface: darkSurface
    }
  },

  animations: {
    ambient: noAnimation,
    cardLanded: noAnimation,
    consensus: noAnimation
  }
} satisfies TabletopDefinition;
