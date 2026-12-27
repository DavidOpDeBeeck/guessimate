import type {TabletopLook} from '../services/tabletop.service';
import {load} from './loaders';
import type {Stage, TableAnimation} from './stage';

export type Animations = {
  ambient?: TableAnimation;
  cardLanded?: TableAnimation;
  consensus?: TableAnimation;
  newStage: (host: HTMLElement, seat?: HTMLElement) => Stage;
};

export async function animationsOf(look: TabletopLook): Promise<Animations | undefined> {
  const loaders = look.tabletop.animations;
  const [ambient, cardLanded, consensus] = await Promise.all([
    load(loaders.ambient),
    load(loaders.cardLanded),
    load(loaders.consensus)
  ]);
  if (!ambient && !cardLanded && !consensus) return undefined;

  const {Stage} = await import('./stage');
  return {
    ambient,
    cardLanded,
    consensus,
    newStage: (host, seat) => new Stage(host, look, seat),
  };
}
