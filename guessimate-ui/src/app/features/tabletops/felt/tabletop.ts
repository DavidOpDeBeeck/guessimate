import type {TabletopDefinition} from '../tabletop-definition';
import {noAnimation, shuffle} from '../animations/loaders';
import {loneBall, ballsCollide, billiards} from './animations';
import darkSurface from './surface-dark.svg';
import darkPlacemat from './placemat-dark.svg';
import darkOverlay from './overlay-dark.svg';

export const felt = {
  id: 'felt',
  name: 'Felt',

  themes: {
    dark: {
      surface: darkSurface,
      placemat: {drawing: darkPlacemat, textColor: 'LIGHT'},
      overlay: darkOverlay
    }
  },

  animations: {
    ambient: shuffle(loneBall, ballsCollide),
    cardLanded: noAnimation,
    consensus: billiards
  }
} satisfies TabletopDefinition;
