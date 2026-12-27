import type {TabletopDefinition} from '../tabletop-definition';

export const linen = {
  id: 'linen',
  name: 'Linen',
  theme: 'DAY_AND_NIGHT',
  placemat: {type: 'LAID', text: 'LIKE_THE_TABLE'},
  overlay: 'NONE',
  animations: {
    type: 'PLAYING',
    ambient: [
      () => import('./ladybird').then(module => module.ladybird)
    ],
    cardLanded: () => import('../animations/ripples').then(module => module.clothRipple),
    consensus: () => import('./ladybird').then(module => module.ladybirds)
  }
} satisfies TabletopDefinition;
