import type {AnimationLoader} from '../tabletop-definition';
import type {TabletopLook} from '../services/tabletop.service';
import {oneOf, Stage, TableAnimation} from './stage';

const load = (animation: AnimationLoader) => animation().catch(() => undefined);

export type Animations = {
  ambient?: () => TableAnimation;
  cardLanded?: TableAnimation;
  consensus?: TableAnimation;
  newStage: (host: HTMLElement, seat?: HTMLElement) => Stage;
};

export async function animationsOf(look: TabletopLook): Promise<Animations | undefined> {
  if (look.animations.type === 'NONE') return undefined;
  const {ambient, cardLanded, consensus} = look.animations;
  const [now, landed, agreed] = await Promise.all([
    Promise.all(ambient.map(load)),
    cardLanded === 'NONE' ? undefined : load(cardLanded),
    load(consensus)
  ]);
  return {
    ambient: shuffled(now.filter(animation => !!animation)),
    cardLanded: landed,
    consensus: agreed,
    newStage: (host, seat) => new Stage(host, look, seat),
  };
}

function shuffled(all: TableAnimation[]) {
  if (!all.length) return undefined;
  let last: TableAnimation | undefined;
  return () => last = oneOf(all.length > 1 ? all.filter(each => each !== last) : all);
}
