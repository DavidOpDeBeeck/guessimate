import {prefersReducedMotion} from '../../shared/ui/motion';
import type {Emoji} from '../session/models/session.model';
import type {StickerDefinition} from './sticker-definition';
import {thumbsUp} from './thumbs-up/sticker';
import {confetti} from './confetti/sticker';
import {heart} from './heart/sticker';
import {fire} from './fire/sticker';
import {lightning} from './lightning/sticker';

const byId = {
  [thumbsUp.id]: thumbsUp,
  [confetti.id]: confetti,
  [heart.id]: heart,
  [fire.id]: fire,
  [lightning.id]: lightning
} satisfies Record<Emoji, StickerDefinition>;

export const stickers = Object.values(byId);
export const stickerFor = (id: Emoji): StickerDefinition => byId[id];

export function playIdle(svg: SVGSVGElement, type: Emoji, delay: number) {
  svg.getAnimations({subtree: true}).forEach(animation => animation.cancel());
  if (!prefersReducedMotion()) stickerFor(type).animations.idle(svg, delay);
}
