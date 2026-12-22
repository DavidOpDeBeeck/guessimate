// How billiard balls roll over the table and knock into each other. It's worked out from start to end before the first one moves.
import {between, either, Point, times} from './stage';

/** Moments in a second. */
export const FRAMES = 60;
/** Steps to work out for each of those moments. */
const EVERY = 4;
const TICKS = FRAMES * EVERY;
const LONGEST = 8 * TICKS;
/** The rows of a triangle of six lie this far apart, for a ball with a radius of one. */
const ROW = Math.sqrt(3);
/** The triangle rolls in, and lies still before it's hit. In moments. */
const ROLL_IN = 58;
const LIE_STILL = 14;
export const NUMBERED = 12;

/** Where they can go. `block`: what lies in the middle, the cards and the names under them. `title`: they don't stop on this corner. */
export type Room = {
  width: number;
  top: number;
  bottom: number;
  block: { left: number; right: number; top: number; bottom: number };
  title: { right: number; bottom: number };
  radius: number;
  /** Two triangles and two white balls, instead of a few that roll in by themselves. */
  triangles: boolean;
  /** How hard they're hit, in pixels per second. */
  speed: number;
};
type Ball = Point & { vx: number; vy: number; inside: boolean };

/** Where each ball is at every moment, until all of them lie still. With triangles the last two are the white ones. */
export function rolling(room: Room): Point[][] {
  // It never goes the same way twice, so take the one with the most to see
  const tries = times(room.triangles ? 16 : 24, () => play(room));
  return tries.reduce((best, next) => next.score > best.score ? next : best).paths;
}

/** One by one from both sides, towards the cards. */
function loose({width, top, bottom, block, radius, speed}: Room): Ball[] {
  return times(width < 576 ? 6 : 10, i => {
    const right = i % 2;
    const behind = radius * (1.4 + Math.floor(i / 2) * 2.4);
    const from = {x: right ? width + behind : -behind, y: between(top + radius, bottom - radius)};
    const to = {x: right ? block.right : block.left, y: between(block.top - 30, block.bottom)};
    return hit(from, to, speed * between(0.9, 1.15));
  });
}

/** On each side a triangle that points outward, and a white ball that's on its way there. On one side it's a moment later. */
function triangles({width, block, radius, speed}: Room): Ball[] {
  const later = either() ? 0 : 1;
  const sides = [-1, 1].map(side => {
    const near = side > 0 ? block.right : block.left;
    const space = side > 0 ? width - near : near;
    const foot = Math.max(radius * 1.3, (space - 2 * ROW * radius) * 0.4);
    return {side, at: (row: number) => near + side * (foot + row * (ROW * radius + 0.4)), y: block.top + (block.bottom - block.top) * between(0.38, 0.52)};
  });
  const numbered = [[0, -1], [0, 0], [0, 1], [1, -0.5], [1, 0.5], [2, 0]].flatMap(([row, across]) =>
    sides.map(({at, y}) => ({x: at(row!), y: y + across! * (2 * radius + 0.5), vx: 0, vy: 0, inside: true})));
  const white = sides.map(({side, at, y}, i) => {
    const hard = speed * between(0.95, 1.1);
    const tip = {x: at(2), y: y + between(-0.6, 0.6) * radius};
    const away = (side > 0 ? width - tip.x : tip.x) + 2 * radius + (i === later ? hard * 0.2 : 0);
    return hit({x: tip.x + side * away, y: tip.y + between(-0.12, 0.12) * away}, tip, hard);
  });
  return [...numbered, ...white];
}

function hit(from: Point, to: Point, speed: number): Ball {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  return {...from, vx: (to.x - from.x) / far * speed, vy: (to.y - from.y) / far * speed, inside: false};
}

function play(room: Room): { paths: Point[][]; score: number } {
  const {width, block, title, radius} = room;
  const balls = room.triangles ? triangles(room) : loose(room);
  const before = room.triangles ? ROLL_IN + LIE_STILL + 1 : 1;
  const paths = balls.map(({x, y}, i) => times(before, moment => {
    const off = room.triangles && i < NUMBERED ? width * 0.45 * (1 - Math.min(1, moment / ROLL_IN)) ** 2 : 0;
    return {x: x + (i % 2 ? off : -off), y};
  }));

  let clicks = 0;
  for (let tick = 1; tick < LONGEST; tick++) {
    const fastest = Math.max(...balls.map(ball => {
      const speed = roll(ball, room);
      stayOnTable(ball, room);
      bounceOffCards(ball, room);
      return speed;
    }));
    balls.forEach((one, i) => balls.slice(i + 1).forEach(two => {
      if (knock(one, two, radius)) clicks++;
    }));
    if (tick % EVERY) continue;
    balls.forEach(({x, y}, i) => paths[i]!.push({x, y}));
    if (fastest < 1) break;
  }

  const lost = balls.filter(({x, y, inside}) => !inside || x < radius - 1 || x > width - radius + 1
    || x > block.left && x < block.right && y > block.top && y < block.bottom).length;
  const covers = balls.filter(({x, y}) => x < title.right + radius && y < title.bottom + radius).length;
  return {paths, score: Math.min(clicks, room.triangles ? 60 : 24) - lost * 100 - covers * 50};
}

/** Moves it on, a bit slower than before. */
function roll(ball: Ball, {width, triangles}: Room) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (!speed) return 0;
  const cloth = triangles ? 260 + speed * 0.45 : (width < 576 ? 210 : 330) + speed * 0.35;
  const next = Math.max(0, speed - cloth / TICKS);
  ball.vx *= next / speed;
  ball.vy *= next / speed;
  ball.x += ball.vx / TICKS;
  ball.y += ball.vy / TICKS;
  return next;
}

const bounceOf = ({triangles}: Room) => triangles ? 0.82 : 0.75;

function stayOnTable(ball: Ball, room: Room) {
  const {width, top, bottom, radius} = room;
  const [x, y] = [Math.min(width - radius, Math.max(radius, ball.x)), Math.min(bottom - radius, Math.max(top + radius, ball.y))];
  // It comes in from outside
  if (x === ball.x) ball.inside = true;
  else if (ball.inside) {
    ball.vx *= -bounceOf(room);
    ball.x = x;
  }
  if (y !== ball.y) {
    ball.vy *= -bounceOf(room);
    ball.y = y;
  }
}

function bounceOffCards(ball: Ball, room: Room) {
  const {block, radius} = room;
  const near = {x: Math.min(block.right, Math.max(block.left, ball.x)), y: Math.min(block.bottom, Math.max(block.top, ball.y))};
  const far = Math.hypot(ball.x - near.x, ball.y - near.y);
  if (!far || far >= radius) return;
  const [nx, ny] = [(ball.x - near.x) / far, (ball.y - near.y) / far];
  const into = Math.min(0, ball.vx * nx + ball.vy * ny) * (1 + bounceOf(room));
  ball.vx -= into * nx;
  ball.vy -= into * ny;
  ball.x = near.x + nx * radius;
  ball.y = near.y + ny * radius;
}

/** Whether they hit each other. Then the one passes its speed on to the other. */
function knock(one: Ball, two: Ball, radius: number) {
  const far = Math.hypot(two.x - one.x, two.y - one.y);
  if (!far || far >= 2 * radius) return false;
  const [nx, ny] = [(two.x - one.x) / far, (two.y - one.y) / far];
  const over = radius - far / 2;
  one.x -= nx * over;
  one.y -= ny * over;
  two.x += nx * over;
  two.y += ny * over;
  const into = ((one.vx - two.vx) * nx + (one.vy - two.vy) * ny) * 0.96;
  if (into <= 0) return false;
  one.vx -= into * nx;
  one.vy -= into * ny;
  two.vx += into * nx;
  two.vy += into * ny;
  return true;
}
