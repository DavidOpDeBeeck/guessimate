import type {CardBackDefinition} from './card-back-definition';
import {classic} from './classic/card-back';
import {blue} from './blue/card-back';
import {green} from './green/card-back';
import {yellow} from './yellow/card-back';
import {holo} from './holo/card-back';
import {prism} from './prism/card-back';
import {terrazzo} from './terrazzo/card-back';
import {azulejo} from './azulejo/card-back';
import {koi} from './koi/card-back';
import {turtle} from './turtle/card-back';
import {blossom} from './blossom/card-back';
import {wheatField} from './wheat-field/card-back';
import {starryNight} from './starry-night/card-back';

export const cardBacks = [
  classic,
  blue,
  green,
  yellow,
  holo,
  prism,
  terrazzo,
  azulejo,
  koi,
  turtle,
  blossom,
  wheatField,
  starryNight
] as const satisfies readonly CardBackDefinition[];

export const cardBackFor = (id: string | null): CardBackDefinition =>
  cardBacks.find(cardBack => cardBack.id === id) ?? cardBacks[0];
