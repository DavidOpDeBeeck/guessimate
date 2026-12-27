import type {Landing} from '../sticker-definition';
import {animatePart, move, spawn} from '../animations';

export function heartbeat(svg: SVGSVGElement, delay: number) {
  animatePart(svg, '.heart', 2700, delay, [
    {offset: 0, transform: 'none'},
    {offset: 0.07, transform: 'scale(1.13)'},
    {offset: 0.14, transform: 'scale(.98)'},
    {offset: 0.21, transform: 'scale(1.09)'},
    {offset: 0.34, transform: 'none'},
    {offset: 1, transform: 'none'},
  ]);
}

export function floatingHearts({layer, parts, x, y, size, drawing}: Landing) {
  const heart = drawing.cloneNode(true) as SVGSVGElement;
  heart.querySelector('[data-outline]')?.remove();
  heart.style.filter = 'none';
  [0, -0.42, 0.4].forEach((side, i) => {
    const own = size * [0.42, 0.3, 0.34][i]!;
    const sway = i % 2 ? 7 : -7;
    spawn(layer, `left:${x + side * size - own / 2}px;top:${y - size * 0.45 - own / 2}px;width:${own}px;height:${own}px`, [
      {transform: 'scale(0)', opacity: 1},
      {transform: `translate(${sway}px, ${-size * 0.4}px)`, opacity: 1, offset: 0.4},
      {transform: `translate(${-sway}px, ${-size * 1.1}px)`, opacity: 0},
    ], {duration: 1050, delay: i * 130, easing: 'ease-out', fill: 'both'}, heart.cloneNode(true));
  });
  move(parts, ['none', 'scale(1.035)', 'none', 'scale(1.035)', 'none'], 640);
}
