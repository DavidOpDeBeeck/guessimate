import {Stage, TableAnimation, times} from './stage';

/** The light side of the ripple and its shade, how strong they are, and how angular it is: from 0 for a circle to 1. */
type Look = { light: string; shade: string; lit: number; dim: number; angular: number };
const cloth = (dark: boolean): Look => ({...dark ? {light: '#b9ab95', shade: '#000', lit: 0.27, dim: 0.6} : {light: '#fff', shade: '#8a7350', lit: 0.98, dim: 0.34}, angular: 0.42});
const water = (dark: boolean): Look => ({...dark ? {light: '#8cc3c4', shade: '#000', lit: 0.42, dim: 0.3} : {light: '#fff', shade: '#2f7f80', lit: 0.98, dim: 0.34}, angular: 0.12});

const WIDE = 8;
const STEPS = 36;

/** Around a card that's 100 wide, this many times as large. */
function around(size: number, angular: number) {
  const bent = (value: number) => Math.sign(value) * Math.abs(value) ** (1 / (1 + angular));
  const points = times(48, i => {
    const angle = i / 48 * 2 * Math.PI;
    return `${(bent(Math.cos(angle)) * 50 * size).toFixed(1)} ${(bent(Math.sin(angle)) * (50 * size + 16)).toFixed(1)}`;
  });
  return `M${points.join('L')}z`;
}

/** A few lines on top of each other, as a blur is slow: the light, and the shade just behind it. */
const lines = (d: string, {light, shade, lit, dim}: Look) =>
  times(5, i => `<path d="${d}" stroke="${shade}" stroke-opacity="${dim / 5}" stroke-width="${WIDE * (1.5 - i * 0.26)}" transform="translate(${WIDE * 0.16} ${WIDE * 0.3})"/>`).join('')
  + times(5, i => `<path d="${d}" stroke="${light}" stroke-opacity="${lit / 5}" stroke-width="${WIDE * (1 - i * 0.18)}" transform="translate(${-WIDE * 0.1} ${-WIDE * 0.16})"/>`).join('');

/** From under your card in one movement: fast at the touch, and ever slower on its way out. What it passes lies still. `far`: in cards, from the middle to its side. */
function spread(stage: Stage, look: Look, {from, far, strength, duration}: { from: number; far: number; strength: number; duration: number }) {
  const {seat} = stage;
  if (!seat) return;
  const {x, y} = stage.middleOf(seat);
  // Drawn as large as it gets, so it's sharp all the way
  const half = far * 100 + 40;
  const size = 2 * half * seat.offsetWidth / 100;
  const place = stage.joint(`transform:translate(${x}px,${y}px) ${seat.style.transform}`);
  const ring = stage.add(`width:${size}px;height:${size}px;left:${-size / 2}px;top:${-size / 2}px`, undefined, place);
  ring.innerHTML = `<svg viewBox="${-half} ${-half} ${2 * half} ${2 * half}" style="display:block;width:100%;height:100%" fill="none">${lines(around(far * 2, look.angular), look)}</svg>`;
  stage.play(ring, times(STEPS + 1, i => {
    const t = i / STEPS;
    const reached = from + (far - from) * (1 - (1 - t) ** 2.7);
    return {transform: `scale(${(reached / far).toFixed(4)})`, opacity: (strength * Math.min(1, t * 14) * (1 - t) ** 1.5).toFixed(3)};
  }), {duration});
}

/** The air goes out from under your card, and ripples away through the cloth. */
export const clothRipple: TableAnimation = stage => spread(stage, cloth(stage.dark), {from: 0.52, far: 1.2, strength: 0.42, duration: 1400});

/** It comes out from under your lily pad, and runs away over the water. */
export const waterRipple: TableAnimation = stage => spread(stage, water(stage.dark), {from: 0.5, far: 1.5, strength: 0.5, duration: 1900});
