import {LILY_PAD} from '../place-looks';
import {across, between, either, follow, Life, move, oneOf, Point, Stage, svg, times} from './stage';

/** Body and patches. The first two are the most common. */
const BY_DAY: [string, string][] = [['#fbf4ea', '#f38a70'], ['#fbf4ea', '#f38a70'], ['#f7c95f', '#fbf0d2'], ['#fffaf2', '#f7b59f']];
const BY_NIGHT: [string, string][] = [['#8f877a', '#b54a31'], ['#8f877a', '#b54a31'], ['#8f6d29', '#958a6c'], ['#99907f', '#8c5a48']];

// A koi from above, heading right, in the three parts it bends in
const FINS = 'M20 -13C18 -24 8 -33 -3 -33C-9 -32 -9 -26 -4 -22C2 -18 6 -15 8 -11zM20 13C18 24 8 33 -3 33C-9 32 -9 26 -4 22C2 18 6 15 8 11z';
const FRONT = 'M-10 -17C10 -21 30 -16 44 -7C53 -3 53 3 44 7C30 16 10 21 -10 17C-20 12 -20 -12 -10 -17z';
const REAR = 'M0 -17.5C-24 -16 -46 -9 -62 -4L-62 4C-46 9 -24 16 0 17.5z';
const TAIL = 'M-53 -3C-66 -6 -78 -17 -92 -18C-100 -18 -101 -13 -96 -9C-91 -5 -90 5 -96 9C-101 13 -100 18 -92 18C-78 17 -66 6 -53 3z';
const path = (d: string, fill: string) => `<path fill="${fill}" d="${d}"/>`;
const front = (body: string, patch: string, eye: string) => svg('-24 -40 80 80', path(FINS, patch) + path(FRONT, body)
  + path('M44 -7C30 -16 14 -19 0 -18.5C-4 -6 6 7 20 4C32 1 44 3 50 1C51 -2 49 -4.5 44 -7z', patch) + `<circle cx="37" cy="-7.5" r="2" fill="${eye}"/><circle cx="37" cy="7.5" r="2" fill="${eye}"/>`);
const rear = (body: string, patch: string) => svg('-64 -20 64 40', path(REAR, body) + path('M-6 -17C-24 -15 -40 -10 -50 -7C-46 4 -32 10 -22 6C-10 2 -4 -8 -6 -17z', patch));
const tail = (patch: string) => svg('-108 -24 56 48', path(TAIL, patch));
const shadow = (colour: string) => svg('-110 -40 166 80', `<g fill="${colour}"><path d="${FINS}${FRONT}"/><path transform="translate(-8)" d="${REAR}"/><path d="${TAIL}"/></g>`);

/** One stroke of the tail. */
const BEAT = 1050;

type Swim = { path: [Point, Point, Point, Point]; speed: number; size: number; delay?: number };

function swim(stage: Stage, {path, speed, size, delay = 0}: Swim) {
  const {dark, scale} = stage;
  const {steps, length} = follow(path);
  const duration = length / (speed * Math.max(scale, 0.75)) * 1000;
  const along = (element: HTMLElement, dx: number, dy: number) =>
    stage.play(element, steps.map(({x, y, turn}) => ({transform: `${move(x + dx, y + dy, turn)} scale(${size * scale})`})), {duration, delay});
  const outside = move(-999, -999);

  const under = stage.joint(`opacity:${dark ? 0.28 : 0.12};transform:${outside}`);
  stage.add('width:166px;height:80px;left:-110px;top:-40px', shadow(dark ? '#000' : '#2f6264'), under);
  along(under, 9 * scale, 16 * scale);

  const [body, patch] = oneOf(dark ? BY_NIGHT : BY_DAY);
  const koi = stage.joint(`opacity:.55;transform:${outside}`);
  const head = stage.joint('', koi);
  const middle = stage.joint('left:-8px', head);
  const end = stage.joint('left:-48px', middle);
  stage.add('width:56px;height:48px;left:-52px;top:-24px', tail(patch), end);
  stage.add('width:64px;height:40px;left:-56px;top:-20px', rear(body, patch), middle);
  stage.add('width:80px;height:80px;left:-24px;top:-40px', front(body, patch, dark ? '#111' : '#4b4b4b'), head);
  along(koi, 0, 0);
  // Each part follows the one before it
  ([[head, 4, 0], [middle, 11, 0.9], [end, 20, 1.9]] as const).forEach(([part, bend, late]) =>
    stage.play(part, times(9, i => ({transform: `rotate(${(bend * Math.sin(i / 8 * Math.PI * 2 - late)).toFixed(2)}deg)`})), {duration: BEAT, delay, iterations: Math.ceil(duration / BEAT)}));
}

/** They swim under the leaves. */
const cover = (stage: Stage) => stage.part('pads', 'z-index:1');

/** The lily pad gives way under the card, and soft rings in its shape spread from its edge. */
function ripple(stage: Stage, {x, y}: Point, seat: HTMLElement) {
  [seat, seat.parentElement!.querySelector('app-place')!].forEach(element =>
    element.animate([{scale: 1}, {scale: 0.955, offset: 0.22}, {scale: 1.012, offset: 0.6}, {scale: 1}], {duration: 1100, easing: 'ease-in-out'}));

  const card = seat.offsetWidth;
  const [light, shade] = stage.dark ? ['#7fb3b4', '#000'] : ['#fff', '#2f7f80'];
  // A few lines on top of each other, as a blur is slow
  const line = (width: number, colour: string, opacity: number, size: number) =>
    `<path transform="translate(50 70) scale(${size}) translate(-50 -70)" d="${LILY_PAD}" fill="none" stroke="${colour}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linejoin="round"/>`;
  const water = svg('-24 -24 148 188', line(11, shade, 0.05, 1.05) + line(6, shade, 0.07, 1.05) + line(12, light, 0.2, 0.97) + line(7, light, 0.28, 0.97) + line(3, light, 0.4, 0.97));
  times(2, i => {
    const ring = stage.add(`width:${card * 1.48}px;height:${card * 1.88}px;left:${x - card * 0.74}px;top:${y - card * 0.94}px`, water);
    const at = (size: number) => `${seat.style.transform} scale(${size})`;
    stage.play(ring, [
      {transform: at(0.9), opacity: 0},
      {transform: at(1.04), opacity: (i ? 0.55 : 0.9) * (stage.dark ? 0.5 : 1), offset: 0.25},
      {transform: at(i ? 1.3 : 1.45), opacity: 0},
    ], {duration: 2800, delay: i * 620, easing: 'cubic-bezier(.25,.6,.5,1)'});
  });
}

export const life: Life = {
  parts: ['pads'],
  /** Koi swim by: mostly one, sometimes two or three together. */
  now: stage => {
    cover(stage);
    const way = stage.clearest(() => across(stage, 140 * stage.scale), path => follow(path).steps, 24 * stage.scale);
    const count = oneOf([1, 1, 1, 1, 1, 2, 2, 3]);
    const speed = between(105, 140);
    times(count, i => swim(stage, {
      path: way.map(({x, y}) => ({x, y: y + (i - (count - 1) / 2) * 95 * stage.scale + between(-15, 15) * Math.sign(count - 1)})) as Swim['path'],
      speed,
      size: between(0.82, 1.05),
      delay: i * 650,
    }));
  },
  land: ripple,
  /** A whole school. */
  same: stage => {
    cover(stage);
    const {width, height} = stage;
    const count = stage.phone ? 6 : 10;
    const [from, to] = either() ? [-140, width + 140] : [width + 140, -140];
    times(count, i => {
      const y = height * (0.24 + 0.66 * i / (count - 1));
      const at = (part: number, off: number) => ({x: from + (to - from) * part, y: y + between(-off, off)});
      swim(stage, {path: [at(0, 20), at(1 / 3, 70), at(2 / 3, 70), at(1, 50)], speed: between(190, 240), size: between(0.7, 1), delay: between(0, 2200)});
    });
  },
};
