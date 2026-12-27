import type {TabletopDefinition} from '../tabletop-definition';

export const pond = {
  id: 'pond',
  name: 'Pond',
  theme: 'DAY_AND_NIGHT',
  placemat: {type: 'LAID', text: 'LIGHT'},
  overlay: 'SHOWN',
  animations: {
    type: 'PLAYING',
    ambient: [
      () => import('./koi').then(module => module.koi),
      () => import('./dragonfly').then(module => module.dragonfly),
      () => import('./rain').then(module => module.rain)
    ],
    cardLanded: () => import('../animations/ripples').then(module => module.waterRipple),
    consensus: () => import('./koi').then(module => module.koiSchool)
  }
} satisfies TabletopDefinition;
