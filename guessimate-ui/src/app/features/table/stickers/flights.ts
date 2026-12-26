import {Emoji} from '../../session/models/session.model';
import {arrive, bend, clamp} from '../motion/flight';
import {emoteSvg} from './drawings';

export type Point = { x: number; y: number; size: number };

export type Launch = { from: Point; turn: number; velocity: { x: number; y: number } };

export function spawn(layer: HTMLElement, css: string, frames: Keyframe[], options: KeyframeAnimationOptions, html = ''): HTMLElement {
  const element = document.createElement('span');
  element.style.cssText = `position:absolute;pointer-events:none;${css}`;
  element.innerHTML = html;
  layer.appendChild(element);
  const waits = Number(options.delay ?? 0) > 0;
  const shown = waits ? [{...frames[0], opacity: 0, offset: 0}, {opacity: 1, ...frames[0], offset: 0.001}, ...frames.slice(1)] : frames;
  const remove = () => element.remove();
  element.animate(shown, options).finished.then(remove, remove);
  return element;
}

export function fly(layer: HTMLElement, type: Emoji, from: Point, to: Point, end: number, tilt: number, turn = -7) {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const far = Math.hypot(dx, dy);
  const duration = Math.min(460, 160 + far * 0.6);
  const start = from.size / to.size;
  const arc = Math.min(46, far * 0.16);
  const element = spawn(layer, boxOf(to), [
    {transform: `translate(${dx}px, ${dy}px) rotate(${turn}deg) scale(${start})`},
    {transform: `translate(${dx * 0.42}px, ${dy * 0.5 - arc}px) rotate(${turn - arc / 2}deg) scale(${Math.max(start, end) * 1.1})`, offset: 0.52},
    {transform: `rotate(${tilt}deg) scale(${end})`},
  ], {duration, easing: 'ease-in-out', fill: 'both'}, emoteSvg(type, true));
  return {element, duration};
}

export function toss(layer: HTMLElement, type: Emoji, {from, turn, velocity}: Launch, to: Point, end: number, tilt: number) {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const far = Math.hypot(dx, dy);
  const speed = Math.hypot(velocity.x, velocity.y);
  const duration = clamp(1.45 * far / speed, 130, 380);
  const start = from.size / to.size;
  const pull = {x: dx + velocity.x / speed * far * 0.5, y: dy + velocity.y / speed * far * 0.5};
  const count = Math.ceil(duration / 14);
  const element = spawn(layer, boxOf(to), Array.from({length: count + 1}, (_, i) => {
    const e = arrive(i / count);
    return {transform: `translate(${bend(e, dx, pull.x, 0)}px, ${bend(e, dy, pull.y, 0)}px) rotate(${turn + (tilt - turn) * e}deg) scale(${start + (end - start) * e})`};
  }), {duration, fill: 'both'}, emoteSvg(type, true));
  return {element, duration};
}

export function peel(layer: HTMLElement, type: Emoji, at: Point, tilt: number) {
  return spawn(layer, boxOf(at), [
    {transform: `rotate(${tilt}deg)`, opacity: 1},
    {transform: `translateY(${-at.size * 0.5}px) rotate(${tilt - 14}deg) scale(1.2)`, opacity: 0},
  ], {duration: 260, easing: 'ease-out', fill: 'both'}, emoteSvg(type, true));
}

const boxOf = ({x, y, size}: Point) => `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`;

export function replay(sticker: HTMLElement, after: number) {
  const art = sticker.querySelector('guess-emote')!;
  art.innerHTML = art.innerHTML;
  art.firstElementChild?.getAnimations({subtree: true}).forEach(move => (move.currentTime = Number(move.effect?.getTiming().delay ?? 0) - after));
}
