import type {TabletopDefinition} from '../tabletop-definition';
import {ladybird, clothRipple, ladybirds} from './animations';
import lightSurface from './surface-light.svg';
import lightPlacemat from './placemat-light.svg';
import darkSurface from './surface-dark.svg';
import darkPlacemat from './placemat-dark.svg';

export const linen = {
  id: 'linen',
  name: 'Linen',

  themes: {
    light: {
      surface: lightSurface,
      placemat: {drawing: lightPlacemat, textColor: 'DARK'}
    },
    dark: {
      surface: darkSurface,
      placemat: {drawing: darkPlacemat, textColor: 'LIGHT'}
    }
  },

  animations: {
    ambient: ladybird,
    cardLanded: clothRipple,
    consensus: ladybirds
  }
} satisfies TabletopDefinition;
