import type {TabletopDefinition} from './tabletop-definition';
import {plain} from './plain/tabletop';
import {linen} from './linen/tabletop';
import {oak} from './oak/tabletop';
import {pond} from './pond/tabletop';
import {felt} from './felt/tabletop';

export const tabletops = [
  plain,
  linen,
  oak,
  pond,
  felt
] as const satisfies readonly TabletopDefinition[];

export const tabletopFor = (id: string): TabletopDefinition =>
  tabletops.find(tabletop => tabletop.id === id) ?? tabletops[0];
