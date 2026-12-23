import {TabletopAnimation} from '../../session/models/session.model';
import {TabletopLook} from '../services/tabletop.service';
import {oneOf, Stage, TableAnimation} from './stage';

const ANIMATIONS: Record<string, () => Promise<TableAnimation>> = {
  'autumn-leaf': () => import('./autumn-leaf').then(({autumnLeaf}) => autumnLeaf),
  'balls-collide': () => import('./lone-ball').then(({ballsCollide}) => ballsCollide),
  'billiards': () => import('./billiards').then(({billiards}) => billiards),
  'cloth-ripple': () => import('./ripples').then(({clothRipple}) => clothRipple),
  'dragonfly': () => import('./dragonfly').then(({dragonfly}) => dragonfly),
  'dust': () => import('./dust').then(({dust}) => dust),
  'koi': () => import('./koi').then(({koi}) => koi),
  'koi-school': () => import('./koi').then(({koiSchool}) => koiSchool),
  'ladybird': () => import('./ladybird').then(({ladybird}) => ladybird),
  'ladybirds': () => import('./ladybird').then(({ladybirds}) => ladybirds),
  'lone-ball': () => import('./lone-ball').then(({loneBall}) => loneBall),
  'rain': () => import('./rain').then(({rain}) => rain),
  'water-ripple': () => import('./ripples').then(({waterRipple}) => waterRipple),
  'window-light': () => import('./window-light').then(({windowLight}) => windowLight),
  'window-light-wide': () => import('./window-light').then(({windowLightWide}) => windowLightWide),
};

const load = async (name: string) => {
  try {
    return await ANIMATIONS[name]?.();
  } catch {
    return undefined;
  }
};

const loadOne = async (animation: TabletopAnimation) => animation.type === 'PLAYING' ? load(animation.name) : undefined;

export type Animations = {
  ambient?: () => TableAnimation;
  cardLanded?: TableAnimation;
  consensus?: TableAnimation;
  newStage: (host: HTMLElement, seat?: HTMLElement) => Stage;
};

export async function animationsOf(look: TabletopLook): Promise<Animations> {
  const {ambient, cardLanded, consensus} = look.animations;
  const [now, landed, agreed] = await Promise.all([Promise.all(ambient.map(load)), loadOne(cardLanded), loadOne(consensus)]);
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
