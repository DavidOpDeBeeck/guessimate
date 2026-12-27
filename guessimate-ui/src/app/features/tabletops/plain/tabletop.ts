import type {TabletopDefinition} from '../tabletop-definition';

export const plain = {
  id: 'plain',
  name: 'Plain',
  theme: 'DAY_AND_NIGHT',
  placemat: {type: 'NONE'},
  overlay: 'NONE',
  animations: {type: 'NONE'}
} satisfies TabletopDefinition;
