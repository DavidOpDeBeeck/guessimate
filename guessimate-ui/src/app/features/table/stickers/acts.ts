// What a sticker does to the card it lands on. Each emoji does one small thing, from where the sticker is.
import {Emoji} from '../../session/models/session.model';
import {CORAL, emoteSvg, GOLD} from './drawings';
import {spawn} from './flights';

/** `parts` move together: the card and the stickers on it. `x`, `y` and `size` are the sticker's, in the layer's pixels. */
export type Act = { layer: HTMLElement; parts: HTMLElement[]; x: number; y: number; size: number };

const between = (low: number, high: number) => low + Math.random() * (high - low);

const move = (parts: HTMLElement[], frames: string[], duration: number) =>
  parts.forEach(part => part.animate(frames.map(transform => ({transform})), {duration, easing: 'ease-out', composite: 'add'}));

/** Short strokes shooting out all round the sticker. */
function strokes({layer, x, y, size}: Act, angles: number[], color: string) {
  const long = size * 0.3;
  angles.forEach(angle => {
    const at = (out: number, scale: number) => `rotate(${angle}deg) translateX(${(size * out).toFixed(1)}px) scaleX(${scale})`;
    spawn(layer, `left:${x}px;top:${y - 2}px;width:${long}px;height:4px;border-radius:9px;background:${color};transform-origin:0 50%`,
      [{transform: at(0.5, 0)}, {transform: at(0.62, 1), offset: 0.35}, {transform: at(1.05, 0)}], {duration: 340, fill: 'both', easing: 'ease-out'});
  });
}

const ACTS: Record<Emoji, (act: Act) => void> = {
  THUMBS_UP(act) {
    move(act.parts, ['none', 'translateY(9px) scale(.985)', 'translateY(-5px)', 'translateY(1px)', 'none'], 460);
  },
  CONFETTI({layer, parts, x, y, size}) {
    for (let i = 0; i < 12; i++) {
      const angle = (-90 + (i - 5.5) * 13 + between(-4, 4)) * (Math.PI / 180);
      const reach = size * between(0.9, 1.6);
      const dx = Math.cos(angle) * reach;
      const dy = Math.sin(angle) * reach;
      const spin = between(-240, 240);
      spawn(layer, `left:${x - 3}px;top:${y - 3}px;width:5px;height:${i % 2 ? 5 : 9}px;border-radius:${i % 2 ? 50 : 30}%;background:${[CORAL, GOLD, '#ffd9cf'][i % 3]}`, [
        {transform: 'scale(.3)', opacity: 1, easing: 'cubic-bezier(.1,.8,.3,1)'},
        {transform: `translate(${dx}px, ${dy}px) rotate(${spin * 0.6}deg)`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(.5,0,.9,.7)'},
        {transform: `translate(${dx * 1.15}px, ${dy + size}px) rotate(${spin}deg)`, opacity: 0},
      ], {duration: between(850, 1100), fill: 'both'});
    }
    move(parts, ['none', 'translateY(4px)', 'none'], 260);
  },
  HEART({layer, parts, x, y, size}) {
    [0, -0.42, 0.4].forEach((side, i) => {
      const own = size * [0.42, 0.3, 0.34][i]!;
      const sway = i % 2 ? 7 : -7;
      spawn(layer, `left:${x + side * size - own / 2}px;top:${y - size * 0.45 - own / 2}px;width:${own}px;height:${own}px`, [
        {transform: 'scale(0)', opacity: 1},
        {transform: `translate(${sway}px, ${-size * 0.4}px)`, opacity: 1, offset: 0.4},
        {transform: `translate(${-sway}px, ${-size * 1.1}px)`, opacity: 0},
      ], {duration: 1050, delay: i * 130, easing: 'ease-out', fill: 'both'}, emoteSvg('HEART'));
    });
    move(parts, ['none', 'scale(1.035)', 'none', 'scale(1.035)', 'none'], 640);
  },
  // Only embers: the flame itself is already on the card.
  FIRE({layer, parts, x, y, size}) {
    for (let i = 0; i < 5; i++) {
      spawn(layer, `left:${x + (i - 2) * size * 0.16 - 2}px;top:${y - size * 0.35}px;width:4px;height:4px;border-radius:50%;background:${i % 2 ? GOLD : CORAL}`,
        [{transform: 'none', opacity: 1}, {transform: `translate(${between(-9, 9)}px, ${-size * between(0.7, 1.1)}px) scale(.4)`, opacity: 0}], {duration: 720, delay: 60 + i * 120, easing: 'ease-out', fill: 'both'});
    }
    move(parts, ['none', 'rotate(-.6deg)', 'rotate(.6deg)', 'rotate(-.5deg)', 'rotate(.4deg)', 'none'], 700);
  },
  LIGHTNING(act) {
    strokes(act, [-160, -118, -62, -20, 25, 155], GOLD);
    move(act.parts, ['none', 'translate(3px, 4px) rotate(1.4deg)', 'translate(-4px, 0) rotate(-1.4deg)', 'translateX(3px) rotate(.7deg)', 'none'], 380);
  },
};

export const act = (type: Emoji, stage: Act) => ACTS[type](stage);
