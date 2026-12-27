import type {Landing} from '../sticker-definition';
import {animatePart, between, CORAL, GOLD, move, spawn} from '../animations';

export function pop(svg: SVGSVGElement, delay: number) {
  animatePart(svg, '.bit', 3600, delay, [
    {offset: 0, transform: 'none'},
    {offset: 0.05, transform: 'translate(calc(var(--x) * -.6), calc(var(--y) * -.6))'},
    {offset: 0.13, transform: 'translate(var(--x), var(--y))'},
    {offset: 0.4, transform: 'none'},
    {offset: 1, transform: 'none'},
  ]);
  animatePart(svg, '.cone', 3600, delay, [
    {offset: 0, transform: 'none'},
    {offset: 0.05, transform: 'scale(.93)'},
    {offset: 0.1, transform: 'scale(1.06) rotate(-3deg)'},
    {offset: 0.17, transform: 'scale(.99) rotate(1deg)'},
    {offset: 0.26, transform: 'none'},
    {offset: 1, transform: 'none'},
  ]);
}

export function scatter({layer, parts, x, y, size}: Landing) {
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
}
