import {between, Stage, svg, TableAnimation, times} from './stage';

/** Drawn three times, each a bit thinner: a soft edge without a blur, which would hold up the page. */
const soft = (body: string, colour: string) => [9, 5, 1].map(edge => `<g opacity=".42" fill="${colour}" stroke="${colour}" stroke-width="${edge}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`).join('');

/** A twig with leaves, hanging from its left end. */
const TWIG = '<path fill="none" d="M0 20C120 40 260 60 420 130"/>' + times(26, i => {
  const t = i / 26;
  const lean = 15 + (i % 2 ? 1 : -1) * (35 + (i * 37) % 50);
  return `<path transform="translate(${Math.round(t * 420)} ${Math.round(20 + t * t * 110 + t * 10)}) rotate(${lean}) scale(${(1.2 + (i * 23 % 10) / 11).toFixed(2)})" d="M0 0C10 -9 26 -10 38 0C26 10 10 9 0 0z"/>`;
}).join('');

/** The panes of a window, three by three, with soft edges. */
const PANES = [[90, 210], [180, 260]].map(([angle, size]) => `repeating-linear-gradient(${angle}deg,transparent 0 6px,#000 24px ${size! - 24}px,transparent ${size! - 6}px ${size}px)`).join();

/** The sun through a window, or the moon, with leaves swaying in front of it. */
function shine(stage: Stage, {x, y, size, strength, duration}: { x: number; y: number; size: number; strength: number; duration: number }) {
  const {dark} = stage;
  const wood = dark ? '#2a2019' : '#ead9bd';
  // Skewed, as it falls in at an angle
  const light = stage.add(`width:630px;height:780px;transform-origin:0 0;transform:translate(${x}px,${y}px) scale(${size}) skewX(-18deg);-webkit-mask:${PANES};-webkit-mask-composite:source-in;mask:${PANES};mask-composite:intersect`);
  const glow = stage.add(`width:100%;height:100%;background:${dark ? '#9db8e6' : '#fffdf0'}`, undefined, light);
  const twig = (left: number, top: number, sway: number, period: number) => {
    const leaves = stage.add(`width:640px;height:411px;left:${left}px;top:${top}px;transform-origin:0 0`, svg('-60 -110 560 360', soft(TWIG, wood)), glow);
    stage.play(leaves, [{transform: `rotate(${-sway}deg)`}, {transform: `rotate(${sway}deg)`}], {duration: period, direction: 'alternate', iterations: Math.ceil(duration / period), easing: 'ease-in-out'});
  };
  twig(20, -40, 2.2, 2600);
  twig(-60, 330, -2.8, 3300);
  const lit = (dark ? 0.12 : 0.8) * strength;
  stage.play(light, [{opacity: 0}, {opacity: lit, offset: 0.2}, {opacity: lit, offset: 0.78}, {opacity: 0}], {duration});
}

/** It falls in for a while. */
export const windowLight: TableAnimation = stage =>
  shine(stage, {x: between(0.12, 0.55) * stage.width, y: -40, size: stage.phone ? 0.56 : 1, strength: 1, duration: 11000});

/** It breaks through across the whole table. */
export const windowLightWide: TableAnimation = stage => {
  const size = Math.max(stage.height / 700, stage.width / 1200);
  times(Math.ceil(stage.width / (630 * size)) + 1, i => shine(stage, {x: i * 630 * size, y: -30, size, strength: 1.15, duration: 7000}));
};
