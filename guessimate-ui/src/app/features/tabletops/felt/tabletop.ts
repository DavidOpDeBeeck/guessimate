import type {TabletopDefinition} from '../tabletop-definition';

export const felt = {
  id: 'felt',
  name: 'Felt',
  theme: 'ALWAYS_DARK',
  placemat: {type: 'LAID', text: 'LIKE_THE_TABLE'},
  overlay: 'SHOWN',
  animations: {
    type: 'PLAYING',
    ambient: [
      () => import('./lone-ball').then(module => module.loneBall),
      () => import('./lone-ball').then(module => module.ballsCollide)
    ],
    cardLanded: 'NONE',
    consensus: () => import('./billiards').then(module => module.billiards)
  }
} satisfies TabletopDefinition;
