import type {TabletopDefinition} from '../tabletop-definition';
import {shuffle} from '../animations/loaders';
import {windowLight, autumnLeaf, dust, windowLightWide} from './animations';
import lightSurface from './surface-light.svg';
import lightPlacemat from './placemat-light.svg';
import lightOverlay from './overlay-light.svg';
import darkSurface from './surface-dark.svg';
import darkPlacemat from './placemat-dark.svg';
import darkOverlay from './overlay-dark.svg';

export const oak = {
  id: 'oak',
  name: 'Oak',

  themes: {
    light: {
      surface: lightSurface,
      placemat: {drawing: lightPlacemat, textColor: 'LIGHT'},
      overlay: lightOverlay
    },
    dark: {
      surface: darkSurface,
      placemat: {drawing: darkPlacemat, textColor: 'LIGHT'},
      overlay: darkOverlay
    }
  },

  animations: {
    ambient: shuffle(windowLight, autumnLeaf),
    cardLanded: dust,
    consensus: windowLightWide
  }
} satisfies TabletopDefinition;
