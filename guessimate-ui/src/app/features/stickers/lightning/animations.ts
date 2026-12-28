import type {Landing} from '../sticker-definition';
import {animatePart, GOLD, move, spawn} from '../animations';

export function flash(svg: SVGSVGElement, delay: number) {
  animatePart(svg, '.bolt', 3600, delay, [
    {offset: 0, transform: 'none'},
    {offset: 0.03, transform: 'translate(-1.2px, 1.6px) rotate(-5deg)'},
    {offset: 0.06, transform: 'translate(1.2px, -1px) rotate(4deg)'},
    {offset: 0.1, transform: 'translate(-.8px, .6px) rotate(-3deg)'},
    {offset: 0.13, transform: 'translate(.5px, 0) rotate(1.500deg)'},
    {offset: 0.17, transform: 'none'},
    {offset: 1, transform: 'none'},
  ]);
  animatePart(svg, '.flash', 3600, delay, [
    {offset: 0, opacity: 0},
    {offset: 0.02, opacity: .6},
    {offset: 0.05, opacity: 0},
    {offset: 0.09, opacity: 0},
    {offset: 0.11, opacity: .6},
    {offset: 0.2, opacity: 0},
    {offset: 1, opacity: 0},
  ]);
}

function strokes({layer, x, y, size}: Landing, angles: number[], color: string) {
  const long = size * 0.3;
  angles.forEach(angle => {
    const at = (out: number, scale: number) => `rotate(${angle}deg) translateX(${(size * out).toFixed(1)}px) scaleX(${scale})`;
    spawn(layer, `left:${x}px;top:${y - 2}px;width:${long}px;height:4px;border-radius:9px;background:${color};transform-origin:0 50%`,
      [{transform: at(0.5, 0)}, {transform: at(0.62, 1), offset: 0.35}, {transform: at(1.05, 0)}], {duration: 340, fill: 'both', easing: 'ease-out'});
  });
}

export function shock(act: Landing) {
  strokes(act, [-160, -118, -62, -20, 25, 155], GOLD);
  move(act.parts, ['none', 'translate(3px, 4px) rotate(1.4deg)', 'translate(-4px, 0) rotate(-1.4deg)', 'translateX(3px) rotate(.7deg)', 'none'], 380);
}
