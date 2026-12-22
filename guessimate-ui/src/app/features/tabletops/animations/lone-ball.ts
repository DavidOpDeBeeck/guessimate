import {COLOURS, draw, facesOf, WHITE} from './ball';
import {FRAMES} from './rolling';
import {between, either, Point, Stage, TableAnimation, times} from './stage';

const radiusOn = (stage: Stage) => stage.phone ? 17 : 30;

/** From here on in this direction, for as long as it takes. `speed` at each moment, in pixels per second. */
function roll(from: Point, turn: number, moments: number, speed: (moment: number) => number) {
  let at = from;
  return times(moments, i => {
    const step = speed(i) / FRAMES;
    return at = {x: at.x + Math.cos(turn) * step, y: at.y + Math.sin(turn) * step};
  });
}

/** 1 to 7 in full colour and 9 to 15 with a stripe, as in a real set. */
const SET = [COLOURS[1], COLOURS[4], COLOURS[0], COLOURS[6], COLOURS[5], COLOURS[2], ['#a8434f', '#5b1a24']] as const;
let last = 0;
/** Another one than the last time. */
function anyBall() {
  let number = last;
  while (number === last) number = 1 + Math.floor(Math.random() * 15);
  last = number;
  return {value: `${number}`, striped: number > 8, colours: number === 8 ? COLOURS[3]! : SET[(number - 1) % 8]!};
}

/** One that someone forgot rolls by. */
export const loneBall: TableAnimation = stage => {
  const {width, height} = stage;
  const radius = radiusOn(stage);
  const way = either() ? 1 : -1;
  const speed = stage.phone ? 130 : 265;
  const moments = Math.ceil((width + 4 * radius) / speed * FRAMES * 1.08);
  const points = stage.clearest(() => roll({x: way > 0 ? -2 * radius : width + 2 * radius, y: between(0.2, 0.68) * height}, way > 0 ? between(-0.12, 0.12) : Math.PI + between(-0.12, 0.12), moments, i => speed * (1.12 - 0.2 * i / moments)), path => path.filter((_, i) => i % 12 === 0), radius + 6);
  // Its number comes up as it passes the open side of the table
  draw(stage, points, facesOf(points, Math.round(moments * 0.17), radius), {radius, ...anyBall()});
};

/** How far from straight on the white one hits it. */
const ASIDE = Math.PI / 6;

/** A ball rolls in and lies still. The white one comes, hits it a bit to the side, and they go their own way off the table. */
export const ballsCollide: TableAnimation = stage => {
  const {width, height, phone} = stage;
  const radius = radiusOn(stage);
  const spot = stage.free(radius + 12, [0.3, 0.7]);
  const way = spot.x < width / 2 ? 1 : -1;
  const ahead = way > 0 ? 0 : Math.PI;
  // Away from the nearest long side, and the white one to the other
  const side = way * (spot.y > height / 2 ? -1 : 1);
  const turn = ahead + side * (0.08 + ASIDE);
  const whiteTurn = ahead + side * 0.08;
  const back = (from: Point, far: number, angle: number) => ({x: from.x - Math.cos(angle) * far, y: from.y - Math.sin(angle) * far});
  const inside = ({x, y}: Point) => x > -2 * radius && x < width + 2 * radius && y > -2 * radius && y < height + 2 * radius;
  /** On until it's off the table. */
  const gone = (from: Point, angle: number, speed: (moment: number) => number) => {
    const points = roll(from, angle, 600, speed);
    const end = points.findIndex(point => !inside(point));
    return end < 0 ? points : points.slice(0, end + 1);
  };
  // The first one slows down evenly until it lies on its spot
  const IN = 84;
  const inTurn = ahead + way * 0.05;
  const far = Math.abs(way > 0 ? spot.x : width - spot.x) + 3 * radius;
  const fast = 2 * far / IN * FRAMES;
  const HIT = 150;
  const off = phone ? 800 : 1350;
  const away = gone(spot, turn, i => off * 0.8 * Math.max(0.55, 1 - i / 260));
  const one = [...roll(back(spot, far, inTurn), inTurn, IN, i => fast * (1 - (i + 0.5) / IN)), ...times(HIT - IN, () => spot), ...away];
  const {colours, striped, value} = anyBall();
  draw(stage, one, facesOf(one, IN + 20, radius), {radius, colours, striped, value});
  // They touch when their middles are two radii apart
  const touch = back(spot, 2 * radius, turn);
  const RUN = Math.ceil((width + 6 * radius) / off * FRAMES);
  const start = back(touch, RUN * off / FRAMES, whiteTurn);
  const leaves = gone(touch, whiteTurn - side * 0.52, i => off * 0.62 * Math.max(0.6, 1 - i / 280));
  const white = [...times(HIT - RUN, () => start), ...roll(start, whiteTurn, Math.min(RUN, HIT), () => off), ...leaves];
  draw(stage, white, facesOf(white, HIT, radius), {radius, colours: WHITE, striped: false, value: null});
};
