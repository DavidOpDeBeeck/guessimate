import type {TabletopDefinition} from '../tabletop-definition';

export const oak = {
  id: 'oak',
  name: 'Oak',
  theme: 'DAY_AND_NIGHT',
  placemat: {type: 'LAID', text: 'LIGHT'},
  overlay: 'SHOWN',
  animations: {
    type: 'PLAYING',
    ambient: [
      () => import('./window-light').then(module => module.windowLight),
      () => import('./autumn-leaf').then(module => module.autumnLeaf)
    ],
    cardLanded: () => import('./dust').then(module => module.dust),
    consensus: () => import('./window-light').then(module => module.windowLightWide)
  }
} satisfies TabletopDefinition;
