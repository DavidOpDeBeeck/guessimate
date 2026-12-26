import {cardBackLook} from '../../../shared/ui/card-back.directive';
import {Pose} from './flight';

export type Prints = ReadonlyMap<string, number>;
export type Side = { type: 'FACE_UP'; prints: Prints } | { type: 'FACE_DOWN'; cardBack: string | null };
type Curve = readonly [number, number, number, number];

export const LIFT = 380;
const GLIDE = 850;
const EVERY = 35;
const SPREAD = 250;
const TURNED = 0.55;
const RISE = 0.05;
const FRAMES = 48;
const GLIDES: Curve = [0.65, 0, 0.2, 1];
const TURNS: Curve = [0.4, 0, 0.3, 1];

const course = Array.from({length: FRAMES + 1}, (_, i) => {
  const time = i / FRAMES;
  const along = ease(GLIDES, time);
  return {along, over: ease(TURNS, Math.min(1, time / TURNED)), high: 1 + RISE * Math.sin(Math.PI * along)};
});
const ON_THE_PILE = course.findIndex(({along}) => along >= 0.9) / FRAMES;
const EDGE_ON = course.findIndex(({over}) => over >= 0.5) / FRAMES;

const delayOf = (index: number, cards: number) => index * Math.min(EVERY, SPREAD / Math.max(1, cards - 1));
export const turnsAfter = (index: number, cards: number) => delayOf(index, cards) + GLIDE * EDGE_ON;
export const openAfter = (cards: number) => turnsAfter(cards - 1, cards);
export const stackedAfter = (index: number, cards: number) => delayOf(index, cards) + GLIDE * ON_THE_PILE;
export const gatheredAfter = (cards: number) => delayOf(cards - 1, cards) + GLIDE;

export const printsOf = (card: HTMLElement): Prints =>
  new Map(printed(card).map(print => [print.dataset['print']!, Number.parseFloat(getComputedStyle(print).fontSize) / card.offsetWidth]));

const printed = (card: HTMLElement) => [...card.querySelectorAll<HTMLElement>('[data-print]')];

export function turnToPile(card: HTMLElement, from: Pose, to: Pose, side: Side, index: number, cards: number) {
  const timing: KeyframeAnimationOptions = {duration: GLIDE, delay: delayOf(index, cards), fill: 'both'};
  const way = card.animate(course.map(({along, over, high}) => {
    const between = (start: number, end: number) => start + (end - start) * along;
    const turn = side.type === 'FACE_DOWN' ? 180 * (1 - over) : 0;
    return {transform: `translate(${between(from.x - to.x, 0)}px, ${between(from.y - to.y, 0)}px) rotate(${between(from.rotation, to.rotation)}deg) scale(${between(from.scale, 1) * high}) perspective(900px) rotateY(${turn}deg)`};
  }), {...timing, fill: 'backwards'});
  const parts: HTMLElement[] = [];

  const covering = card.nextElementSibling?.hasAttribute('data-pile-card');
  const estimate = card.dataset['estimate'];
  if (covering && estimate) {
    const number = document.createElement('span');
    number.className = 'absolute inset-0 grid place-items-center';
    number.dataset['print'] = 'face';
    number.textContent = estimate;
    number.animate([{opacity: 1}, {opacity: 1, offset: 0.55}, {opacity: 0, offset: 0.85}, {opacity: 0}], timing);
    parts.push(number);
  }
  if (side.type === 'FACE_DOWN') {
    const back = document.createElement('div');
    Object.assign(back.style, {...cardBackLook(side.cardBack), position: 'absolute', inset: '-1px', transform: 'scaleX(-1)'});
    back.animate([{opacity: 1}, {opacity: 1, offset: EDGE_ON}, {opacity: 0, offset: EDGE_ON}, {opacity: 0}], timing);
    parts.push(back);
  }
  card.append(...parts);
  if (side.type === 'FACE_UP') resize(card, side.prints, {...timing, fill: 'backwards'});
  const settle = () => parts.forEach(part => part.remove());
  way.finished.then(settle, settle);
}

function resize(card: HTMLElement, before: Prints, timing: KeyframeAnimationOptions) {
  const now = printsOf(card);
  printed(card).forEach(print => {
    const name = print.dataset['print']!;
    const was = before.get(name);
    if (!was) return;
    const start = was / now.get(name)!;
    print.animate(course.map(({along}) => ({scale: start + (1 - start) * along})), timing);
  });
}

function ease([x1, y1, x2, y2]: Curve, time: number) {
  const along = (s: number, one: number, two: number) => 3 * (1 - s) ** 2 * s * one + 3 * (1 - s) * s * s * two + s ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (along(middle, x1, x2) < time) low = middle;
    else high = middle;
  }
  return time < 1 ? along(low, y1, y2) : 1;
}
