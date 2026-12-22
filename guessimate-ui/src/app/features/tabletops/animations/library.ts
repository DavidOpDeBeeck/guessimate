import {TabletopLook} from '../services/tabletop.service';
import {oneOf, Stage, TableAnimation} from './stage';

/** By the names the server gives them (see `tabletop.json`), fetched only when a table has them. */
const ANIMATIONS: Record<string, () => Promise<TableAnimation>> = {
  'billiards': () => import('./billiards').then(({billiards}) => billiards),
  'koi': () => import('./koi').then(({koi}) => koi),
  'koi-school': () => import('./koi').then(({koiSchool}) => koiSchool),
  'ladybird': () => import('./ladybird').then(({ladybird}) => ladybird),
  'ladybirds': () => import('./ladybird').then(({ladybirds}) => ladybirds),
  'lamp': () => import('./lamp').then(({lamp}) => lamp),
  'ripple': () => import('./ripple').then(({ripple}) => ripple),
  'window-light': () => import('./window-light').then(({windowLight}) => windowLight),
  'window-light-wide': () => import('./window-light').then(({windowLightWide}) => windowLightWide),
};

/** Nothing for a name that isn't known here, or when it can't be fetched: the others still play. */
const load = async (name: string | null) => {
  try {
    return await ANIMATIONS[name ?? '']?.();
  } catch {
    return undefined;
  }
};

export type Animations = {
  /** Now and then the next one of these. */
  ambient?: () => TableAnimation;
  /** On a stage with the seat it landed on. */
  cardLanded?: TableAnimation;
  /** Everyone picked the same card. */
  consensus?: TableAnimation;
  newStage: (host: HTMLElement, seat?: HTMLElement) => Stage;
};

/** Everything that moves on this table. */
export async function animationsOf(look: TabletopLook): Promise<Animations> {
  const {ambient, cardLanded, consensus} = look.animations;
  const [now, landed, agreed] = await Promise.all([Promise.all(ambient.map(load)), load(cardLanded), load(consensus)]);
  return {
    ambient: shuffled(now.filter(animation => !!animation)),
    cardLanded: landed,
    consensus: agreed,
    newStage: (host, seat) => new Stage(host, look, seat),
  };
}

/** One of them each time, and another than the last if there is one. */
function shuffled(all: TableAnimation[]) {
  if (!all.length) return undefined;
  let last: TableAnimation | undefined;
  return () => last = oneOf(all.length > 1 ? all.filter(each => each !== last) : all);
}
