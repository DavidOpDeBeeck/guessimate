import {between, either, oneOf, Point, Stage, svg, TableAnimation, times} from './stage';

/** The upper half of each leaf, from its tip to its stem, and its veins. The other half is the same, a bit darker. */
const KINDS = {
  oak: {half: 'M46 0C42 -5 38 -7 34 -5C34 -12 28 -17 21 -13C20 -21 10 -24 5 -16C1 -22 -9 -21 -11 -13C-17 -18 -26 -14 -25 -7C-30 -8 -34 -4 -36 0', veins: 'M30 0L34 -4M19 0L22 -10M7 0L7 -15M-6 0L-9 -12M-19 0L-22 -6'},
  maple: {half: 'M46 0L37 -4L38 -11L28 -8L13 -7L19 -18L27 -20L25 -27L28 -36L18 -33L11 -36L7 -27L1 -14L-5 -20L-10 -17L-14 -23L-24 -21L-19 -14L-21 -9L-13 -5L-18 0', veins: 'M-14 0L22 -29M-14 0L-17 -17M24 0L33 -7'},
  birch: {half: 'M46 0C36 -3 32 -9 26 -13L23 -12L20 -16L16 -15L12 -19L8 -17L3 -21L-1 -19L-7 -21L-10 -18L-17 -18L-20 -14C-27 -11 -29 -5 -29 0', veins: 'M28 0L32 -7M16 0L22 -12M3 0L10 -16M-9 0L-3 -17M-20 0L-15 -14'},
} as const;
type Kind = keyof typeof KINDS;
/** Light half, dark half and veins. */
type Colours = readonly [light: string, deep: string, vein: string];
const DAY: Colours[] = [['#e08a45', '#cf6f30', '#a54e1e'], ['#d95f3c', '#c24a2a', '#8f2f17'], ['#eab54a', '#dc9f33', '#ad7419'], ['#c0793f', '#aa6630', '#7c4519']];
const NIGHT: Colours[] = [['#a85a2d', '#924a22', '#632f12'], ['#9d4129', '#87331d', '#5a1e0f'], ['#a87c2e', '#936a22', '#644512'], ['#85532b', '#714421', '#4a2a12']];

const BOX = 'width:104px;height:80px;left:-56px;top:-40px';
const VIEW = '-56 -40 104 80';
const both = (body: string) => `${body}<g transform="scale(1 -1)">${body}</g>`;
function leafOf(kind: Kind, [light, deep, vein]: Colours) {
  const {half, veins} = KINDS[kind];
  const side = (fill: string) => `<path d="${half}z" fill="${fill}" stroke="${fill}" stroke-width="2" stroke-linejoin="round"/>`;
  return `<g transform="scale(1 -1)">${side(deep)}</g>${side(light)}<g fill="none" stroke="${vein}" stroke-linecap="round" stroke-width="1.100" stroke-opacity=".6">${both(`<path d="${veins}"/>`)}</g><path d="M40 0C10 .6 -20 -.6 -34 0C-42 .5 -46 2 -51 5" fill="none" stroke="${vein}" stroke-width="1.900" stroke-linecap="round"/>`;
}

/** `tip`: how it's tilted around its length. `high`: from 0 on the table to 1 well above it. */
type At = Point & { at: number; turn: number; tip: number; high: number };

/** A leaf along these moments, with its shadow further away the higher it is. */
function blow(stage: Stage, kind: Kind, frames: At[]) {
  const {dark, scale} = stage;
  const total = frames.at(-1)!.at;
  const place = (element: HTMLElement, dx: number, dy: number, lift: number) => stage.play(element, frames.map(({at, x, y, turn, tip, high}) =>
    ({offset: Math.min(1, at / total), transform: `translate(${(x + dx * (high + 0.05)).toFixed(1)}px,${(y + dy * (high + 0.05)).toFixed(1)}px) rotate(${turn.toFixed(1)}deg) rotateX(${tip.toFixed(1)}deg) scale(${(scale * (1 + lift * high)).toFixed(3)})`})), {duration: total});
  const {half} = KINDS[kind];
  const shadow = stage.joint();
  // On the drawing itself: Safari leaves it out for something without a size that tilts
  stage.add(`${BOX};opacity:${dark ? 0.45 : 0.17}`, svg(VIEW, both(`<path d="${half}z"/>`)), shadow);
  place(shadow, 46 * scale, 74 * scale, 0);
  const leaf = stage.joint();
  stage.add(BOX, svg(VIEW, leafOf(kind, oneOf(dark ? NIGHT : DAY))), leaf);
  place(leaf, 0, 0, 0.55);
}

let last: Kind | undefined;
/** Another one than the last time. */
const nextKind = () => last = oneOf((Object.keys(KINDS) as Kind[]).filter(kind => kind !== last));

/** It slides over the wood, a bit further with every breath of wind. */
export const autumnLeaf: TableAnimation = stage => {
  const {width, height, scale} = stage;
  const spot = stage.free(46 * scale, [0.35, 0.65]);
  const way = either() ? 1 : -1;
  const outside = 80;
  const xOf = (part: number) => way > 0 ? -outside + (width + 2 * outside) * part : width + outside - (width + 2 * outside) * part;
  const middle = way > 0 ? spot.x / width : 1 - spot.x / width;
  const stops = [0, middle - between(0.24, 0.3), middle, middle + between(0.18, 0.26), 1.04];
  const frames: At[] = [];
  let at = 0;
  let turn = between(0, 360);
  let y = spot.y + between(-0.03, 0.03) * height;
  stops.slice(1).forEach((to, k) => {
    const from = stops[k]!;
    const leaves = k === stops.length - 2;
    const time = leaves ? 1300 : 1250 + (to - from) * 1500;
    const spin = way * between(70, 160) * (k % 2 ? -0.6 : 1);
    const nextY = Math.max(40, Math.min(height - 40, k === 1 ? spot.y : y + between(-14, 14)));
    times(21, i => {
      const t = i / 20;
      // Quick when the wind takes it, and the wood slows it down
      const part = leaves ? t ** 1.7 : 1 - (1 - t) ** 2.4;
      const loose = leaves ? Math.sin(t * Math.PI / 2) : Math.sin(Math.min(1, t * 1.6) * Math.PI);
      frames.push({at: at + time * t, x: xOf(from + (to - from) * part), y: y + (nextY - y) * part, turn: turn + spin * part, tip: loose * (10 + Math.sin(t * 22) * 13), high: loose * (leaves ? 0.22 : 0.07)});
    });
    at += time + between(380, 950);
    turn += spin;
    y = nextY;
  });
  blow(stage, nextKind(), frames);
};
