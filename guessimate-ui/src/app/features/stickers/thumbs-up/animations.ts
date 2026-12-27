import type {Landing} from '../sticker-definition';
import {animatePart, move} from '../animations';

export function wave(svg: SVGSVGElement, delay: number) {
  animatePart(svg, '.thumb', 3900, delay, [
    {offset: 0, transform: 'none'},
    {offset: 0.07, transform: 'rotate(6deg)'},
    {offset: 0.15, transform: 'rotate(-9deg) scale(1.03)'},
    {offset: 0.21, transform: 'rotate(2deg)'},
    {offset: 0.26, transform: 'rotate(-1deg)'},
    {offset: 0.32, transform: 'none'},
    {offset: 1, transform: 'none'},
  ]);
}

export function bounce(act: Landing) {
  move(act.parts, ['none', 'translateY(9px) scale(.985)', 'translateY(-5px)', 'translateY(1px)', 'none'], 460);
}
