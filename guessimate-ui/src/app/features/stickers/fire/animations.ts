import type {Landing} from '../sticker-definition';
import {animatePart, between, CORAL, GOLD, move, spawn} from '../animations';

export function flicker(svg: SVGSVGElement, delay: number) {
  animatePart(svg, '.flame', 1900, delay, [
    {offset: 0, transform: 'none'},
    {offset: 0.22, transform: 'skewX(4deg) scale(.98, 1.05)'},
    {offset: 0.46, transform: 'skewX(-3deg) scale(1.02, .96)'},
    {offset: 0.7, transform: 'skewX(-5deg) scale(.98, 1.04)'},
    {offset: 0.86, transform: 'skewX(2deg) scale(1.01, .98)'},
    {offset: 1, transform: 'none'},
  ]);
  animatePart(svg, '.ember', 1900, delay, [
    {offset: 0, transform: 'none'},
    {offset: 0.3, transform: 'skewX(-6deg) scale(.94, 1.14)'},
    {offset: 0.62, transform: 'skewX(6deg) scale(1.05, .9)'},
    {offset: 1, transform: 'none'},
  ]);
}

export function sparks({layer, parts, x, y, size}: Landing) {
  for (let i = 0; i < 5; i++) {
    spawn(layer, `left:${x + (i - 2) * size * 0.16 - 2}px;top:${y - size * 0.35}px;width:4px;height:4px;border-radius:50%;background:${i % 2 ? GOLD : CORAL}`,
      [{transform: 'none', opacity: 1}, {transform: `translate(${between(-9, 9)}px, ${-size * between(0.7, 1.1)}px) scale(.4)`, opacity: 0}], {duration: 720, delay: 60 + i * 120, easing: 'ease-out', fill: 'both'});
  }
  move(parts, ['none', 'rotate(-.6deg)', 'rotate(.6deg)', 'rotate(-.5deg)', 'rotate(.4deg)', 'none'], 700);
}
