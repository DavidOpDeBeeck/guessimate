// How a card flies, yours and everyone else's: a path for every trick. It never brakes before its seat: it comes down with speed left, so the landing picks up where the flight ends.
import {Trick} from '../../session/models/session.model';

export type Point = { x: number; y: number };
/** Where a card lies: its centre on the screen, its turn, and its size. */
export type Pose = Point & { rotation: number; scale: number };
/** Where a card is in the air. `up`: how high it hangs over the table, 0 on it and 1 at the top. `rx`, `ry`: how far it has turned over. `sx`, `sy`: squashed or stretched. */
export type Air = Pose & { up: number; rx?: number; ry?: number; sx?: number; sy?: number };
export type Flight = {
  duration: number;
  at: (t: number) => Air;
  /** The same card a table's width further, for what sticks out over the edge. */
  twin?: (t: number) => Air;
};
export type Throw = {
  trick: Trick;
  from: Pose;
  to: Pose;
  width: number;
  height: number;
  /** Which way the throw leans: -1 or 1. */
  side: number;
  /** The way the card left the hand, as a direction. */
  launch: Point;
  /** The sides of the table. */
  walls: { left: number; right: number };
};
/** How a card moves when it touches the table: its direction, and which way it turns. */
export type Touchdown = Point & { spin: number };

/** Once the round has ended, whatever is still in the air lands within this time. */
export const RUSH = 200;

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

const inQuad = (t: number) => t * t;
const inOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
/** Starts brisk and slows down, but arrives at this share of its average speed. */
export const arrive = (t: number, speed = 0.55) => t + (1 - speed) * t * (1 - t);
/** Gathers speed first, then arrives like `arrive`. */
const swoop = (t: number, speed = 0.5) => (1 - speed) * inOutSine(t) + speed * t;
/** A thrown thing's height: up, over, and falling faster and faster. */
const arc = (t: number) => 4 * t * (1 - t);

/** A point on the curve from a to b, pulled towards c. */
export function bend(e: number, a: number, c: number, b: number) {
  const u = 1 - e;
  return u * u * a + 2 * u * e * c + e * e * b;
}

const curve = (e: number, a: Point, c: Point, b: Point): Point => ({x: bend(e, a.x, c.x, b.x), y: bend(e, a.y, c.y, b.y)});

/** The way a card goes when you throw it like this. */
export function flightOf({trick, from, to, width, height, side, launch, walls}: Throw): Flight {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const turn = to.rotation - from.rotation;
  const middle = (from.x + to.x) / 2;
  const top = Math.min(from.y, to.y);
  // It has the seat's size well before it lands, so all that's left at the end is coming down
  const scaleAt = (t: number) => to.scale + (from.scale - to.scale) * (1 - t) ** 3;

  switch (trick) {
    case 'GLIDE':
      // Low over the table, in a gentle curve
      return {
        duration: clamp(distance * 0.75, 340, 500),
        at: t => {
          const e = arrive(t);
          const up = arc(t);
          return {...curve(e, from, {x: middle, y: top - 30 - distance * 0.1}, to), rotation: from.rotation + turn * e, scale: scaleAt(t) * (1 + 0.2 * up), up};
        },
      };
    case 'SPIN':
      return {
        duration: clamp(distance * 0.9, 460, 620),
        at: t => {
          const e = arrive(t);
          const up = arc(t);
          return {...curve(e, from, {x: middle, y: top - 50 - distance * 0.2}, to), rotation: from.rotation + turn * e + side * 720 * arrive(t, 0.3), scale: scaleAt(t) * (1 + 0.2 * up), up};
        },
      };
    case 'FLOAT':
      // Sways down like a leaf
      return {
        duration: 960,
        at: t => {
          const e = arrive(t, 0.4);
          const up = arc(t);
          const left = 1 - t;
          const {x, y} = curve(e, from, {x: middle, y: top - 150}, to);
          return {
            x: x + side * Math.sin(t * Math.PI * 3) * 38 * left,
            y,
            rotation: from.rotation + turn * e + side * Math.sin(t * Math.PI * 3 + 0.9) * 15 * Math.min(1, t * 6) * left,
            scale: scaleAt(t) * (1 + 0.15 * up),
            up,
          };
        },
      };
    case 'CURVE': {
      // A wide swing out to the side and back in, leaning into the turn
      const swing = side * clamp(distance * 0.75, 160, 320);
      return {
        duration: 640,
        at: t => {
          const e = swoop(t);
          const out = Math.sin(Math.PI * e);
          const up = arc(t);
          return {
            x: from.x + dx * e + swing * out,
            y: from.y + dy * e - 30 * out,
            rotation: from.rotation + turn * e - side * 34 * Math.cos(Math.PI * e) * out + side * 45 * out * out,
            scale: scaleAt(t) * (1 + 0.16 * up),
            up,
          };
        },
      };
    }
    case 'FLIP':
      return {
        duration: 620,
        at: t => {
          const e = arrive(t);
          const up = arc(t);
          return {
            ...curve(e, from, {x: middle, y: top - 120 - distance * 0.25}, to),
            rotation: from.rotation + turn * e,
            scale: scaleAt(t) * (1 + 0.26 * up),
            rx: 360 * inOutSine(clamp((t - 0.06) / 0.86, 0, 1)),
            up,
          };
        },
      };
    case 'SLAM':
      // Hangs over the table for a moment, then comes down hard
      return {
        duration: 300,
        at: t => {
          const e = 0.75 * inQuad(t) + 0.25 * t;
          const up = Math.sin(Math.PI * t ** 0.8);
          return {x: from.x + dx * e, y: from.y + dy * e, rotation: from.rotation + turn * arrive(t), scale: scaleAt(t) * (1 + 0.34 * up), up};
        },
      };
    case 'SLINGSHOT': {
      // Shot straight at the seat, stretched by its speed and low over the table; it goes a little too far, as if on elastic, and snaps back
      const over = clamp(distance * 0.08, 16, 32) / (distance || 1);
      const back = 0.52;
      const heading = distance > 60 ? (Math.atan2(dx, -dy) * 180) / Math.PI : from.rotation;
      return {
        duration: 460,
        at: t => {
          const out = clamp(t / back, 0, 1);
          const home = clamp((t - back) / (1 - back), 0, 1);
          const e = (1 + over) * (1 - (1 - out) ** 2) - over * home * home;
          const taut = Math.min(1, t * 9) * (1 - out) + 0.35 * home * (1 - home) * 4;
          const aim = from.rotation + (heading - from.rotation) * Math.min(1, t * 7);
          return {
            x: from.x + dx * e,
            y: from.y + dy * e,
            rotation: aim + (to.rotation - aim) * inOutSine(clamp((t - 0.3) / 0.5, 0, 1)),
            scale: scaleAt(t),
            up: 0.25 * Math.sin((Math.PI / 2) * out) * (1 - home * home),
            sx: 1 - 0.07 * taut,
            sy: 1 + 0.12 * taut,
          };
        },
      };
    }
    case 'COIN':
      // Tossed up, turning round and round on its long side
      return {
        duration: 940,
        at: t => {
          const e = arrive(t);
          const up = arc(t);
          return {
            ...curve(e, from, {x: middle, y: top - 190 - distance * 0.2}, to),
            rotation: from.rotation + turn * e + side * 16 * Math.sin(Math.PI * t),
            scale: scaleAt(t) * (1 + 0.32 * up),
            ry: side * 1080 * arrive(t, 0.8),
            up,
          };
        },
      };
    case 'LOOP': {
      // Swoops into a loop beside the seat, goes all the way round and rises into the seat, without ever slowing down
      const radius = clamp(height * 1.05, 60, 110);
      const way = from.x <= to.x ? 1 : -1;
      const centre = {x: to.x - way * radius * 1.25, y: to.y + radius * 0.15};
      const bottom = {x: centre.x, y: centre.y + radius};
      const steps = 40;
      const round = (i: number) => (i / steps) * 2 * Math.PI;
      const path = evenly([
        ...Array.from({length: steps}, (_, i) => curve(i / steps, from, {x: bottom.x - way * radius * 1.3, y: bottom.y}, bottom)),
        ...Array.from({length: steps}, (_, i) => ({x: centre.x + way * radius * Math.sin(round(i)), y: centre.y + radius * Math.cos(round(i))})),
        ...Array.from({length: steps + 1}, (_, i) => curve(i / steps, bottom, {x: to.x, y: bottom.y}, to)),
      ]);
      const into = path.shareAt(steps) * 0.8;
      const out = path.shareAt(2 * steps);
      return {
        duration: 1100,
        at: t => {
          const e = arrive(t, 0.75);
          const around = clamp((e - into) / (out + (1 - out) * 0.6 - into), 0, 1);
          const up = Math.sin(Math.PI * t);
          return {...path.at(e), rotation: from.rotation + turn * e - way * 360 * (0.6 * inOutSine(around) + 0.4 * around), scale: scaleAt(t) * (1 + 0.22 * up), up};
        },
      };
    }
    case 'ZIGZAG': {
      // Darts left and right across the line to the seat, leaning at every turn
      const across = distance ? {x: -dy / distance, y: dx / distance} : {x: 0, y: 0};
      const reach = clamp(distance * 0.22, 50, 110);
      return {
        duration: 900,
        at: t => {
          const e = swoop(t);
          const wave = side * reach * (1 - e * 0.55) * Math.sin(e * Math.PI * 4);
          const up = arc(t);
          return {
            x: from.x + dx * e + across.x * wave,
            y: from.y + dy * e + across.y * wave - 30 * up,
            rotation: from.rotation + turn * e + side * 26 * Math.cos(e * Math.PI * 4) * (1 - e) * Math.min(1, t * 8),
            scale: scaleAt(t) * (1 + 0.17 * up),
            up,
          };
        },
      };
    }
    case 'BOOMERANG': {
      // Flies out the way it was thrown, spinning, swings round and comes home to the seat
      const way = to.x >= from.x ? 1 : -1;
      const out = {x: from.x + launch.x * 220, y: from.y + launch.y * 121};
      const round = {x: to.x + way * 260, y: to.y + 40};
      const cubic = (e: number, a: number, b: number, c: number, d: number) => {
        const u = 1 - e;
        return u ** 3 * a + 3 * u * u * e * b + 3 * u * e * e * c + e ** 3 * d;
      };
      return {
        duration: 1150,
        at: t => {
          const e = swoop(t);
          const up = arc(t);
          return {
            x: cubic(e, from.x, out.x, round.x, to.x),
            y: cubic(e, from.y, out.y, round.y, to.y),
            rotation: from.rotation + turn * e - way * 1080 * arrive(t, 0.4),
            scale: scaleAt(t) * (1 + 0.12 * up),
            up,
          };
        },
      };
    }
    case 'BANK': {
      // Off to the side of the table, squashes flat against it, then bounces into the seat
      const wall = {x: (side < 0 ? walls.left : walls.right) - side * width * 0.42, y: to.y + (from.y - to.y) * 0.5};
      const touch = 0.42;
      const leave = 0.52;
      return {
        duration: 820,
        at: t => {
          const up = 0.7 * Math.sin(Math.PI * t);
          const scale = scaleAt(t) * (1 + 0.2 * up);
          if (t < touch) {
            const e = 0.4 * inQuad(t / touch) + 0.6 * (t / touch);
            return {x: from.x + (wall.x - from.x) * e, y: from.y + (wall.y - from.y) * e, rotation: from.rotation + side * 25 * e, scale, up};
          }
          if (t < leave) {
            const squash = Math.sin((Math.PI * (t - touch)) / (leave - touch));
            return {x: wall.x + side * width * 0.12 * squash, y: wall.y, rotation: from.rotation + side * 25, scale, up, sx: 1 - 0.38 * squash};
          }
          const e = arrive((t - leave) / (1 - leave));
          return {
            ...curve(e, wall, {x: (wall.x + to.x) / 2, y: Math.min(wall.y, to.y) - 70}, to),
            rotation: from.rotation + side * 25 + (turn - side * 25) * e - side * 360 * e,
            scale,
            up,
          };
        },
      };
    }
    case 'DROP': {
      // Up over its seat, hangs there for a moment, and falls like a stone
      const risen = 0.4;
      const falls = 0.8;
      const big = 1.25;
      // As far over the seat as it can be without going out at the side
      const half = (width * to.scale * big) / 2 + 12;
      const over = walls.right - walls.left > 2 * half ? clamp(to.x, walls.left + half, walls.right - half) : (walls.left + walls.right) / 2;
      return {
        duration: 940,
        at: t => {
          const rise = clamp(t / risen, 0, 1);
          const e = 1 - (1 - rise) ** 3;
          const hang = clamp((t - risen * 0.6) / (falls - risen * 0.6), 0, 1);
          const fall = clamp((t - falls) / (1 - falls), 0, 1) ** 2.2;
          const high = inOutSine(rise) * (1 + 0.05 * Math.sin(Math.PI * hang)) * (1 - fall);
          const sway = side * (-6 * e + 10 * inOutSine(hang));
          return {
            x: from.x + dx * e + (over - to.x) * high,
            y: from.y + dy * e - 10 * high,
            rotation: from.rotation + turn * e + sway * (1 - fall),
            scale: (to.scale + (from.scale - to.scale) * (1 - rise) ** 2) * (1 + (big - 1) * high),
            up: 0.8 * high,
          };
        },
      };
    }
    case 'WARP': {
      // Out through one side of the table and in again at the other, without slowing down
      const wide = walls.right - walls.left;
      const far = to.x + side * wide - from.x;
      const at = (t: number): Air => {
        const e = arrive(t, 0.7);
        const up = 0.45 * Math.sin(Math.PI * t);
        return {
          x: walls.left + ((((from.x + far * e - walls.left) % wide) + wide) % wide),
          y: from.y + dy * inOutSine(clamp(t / 0.85, 0, 1)),
          rotation: from.rotation + turn * e + side * 12 * Math.sin(Math.PI * e),
          scale: scaleAt(t) * (1 + 0.14 * up),
          up,
        };
      };
      return {
        duration: clamp(Math.abs(far) * 0.85, 620, 1050),
        at,
        twin: t => {
          const air = at(t);
          return {...air, x: air.x + (air.x > walls.left + wide / 2 ? -wide : wide)};
        },
      };
    }
  }
}

/** Walks a drawn line at an even pace. */
function evenly(points: Point[]) {
  const reached = [0];
  for (let i = 1; i < points.length; i++) reached.push(reached[i - 1]! + Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y));
  const total = reached.at(-1)! || 1;
  return {
    shareAt: (index: number) => reached[index]! / total,
    at: (share: number): Point => {
      const goal = share * total;
      let i = 1;
      while (i < points.length - 1 && reached[i]! < goal) i++;
      const a = points[i - 1]!;
      const b = points[i]!;
      const between = clamp((goal - reached[i - 1]!) / (reached[i]! - reached[i - 1]! || 1), 0, 1);
      return {x: a.x + (b.x - a.x) * between, y: a.y + (b.y - a.y) * between};
    },
  };
}

export const airTransform = ({rotation, scale, rx, ry, sx = 1, sy = 1}: Air) =>
  `perspective(600px) rotate(${rotation.toFixed(2)}deg) rotateX(${(rx ?? 0).toFixed(2)}deg) rotateY(${(ry ?? 0).toFixed(2)}deg) scale(${(scale * sx).toFixed(4)}, ${(scale * sy).toFixed(4)})`;

/** Whether you're looking at the other side of the card. */
export const isTurnedOver = ({rx = 0, ry = 0}: Air) => Math.cos((rx * Math.PI) / 180) * Math.cos((ry * Math.PI) / 180) < 0;

/** The higher the card, the further away and softer its shadow. */
export const airShadow = (up: number) =>
  `drop-shadow(0 ${(1 + 22 * up).toFixed(1)}px ${(1 + 18 * up).toFixed(1)}px rgba(0,0,0,${(0.1 + 0.18 * up).toFixed(3)}))`;

/** The flight laid out beforehand, as keyframes for a card that lies at `origin`. */
export function airFrames(duration: number, at: (t: number) => Air, origin: Point): Keyframe[] {
  const count = Math.ceil(duration / 14);
  const airs = Array.from({length: count + 1}, (_, i) => at(i / count));
  return airs.map((air, i) => ({
    transform: `translate(${(air.x - origin.x).toFixed(2)}px, ${(air.y - origin.y).toFixed(2)}px) ${airTransform(air)}`,
    filter: airShadow(air.up),
    // It may cross your hand, which you're throwing from
    pointerEvents: 'none',
    // From one side of the table to the other in one go, not past everything in between
    easing: Math.abs((airs[i + 1]?.x ?? air.x) - air.x) > 200 ? 'steps(1, end)' : 'linear',
  }));
}

export function touchdown({at}: Flight): Touchdown {
  const before = at(0.96);
  const last = at(1);
  const x = last.x - before.x;
  const y = last.y - before.y;
  const far = Math.hypot(x, y) || 1;
  const spin = last.rotation - before.rotation;
  return {x: x / far, y: y / far, spin: Math.abs(spin) < 0.4 ? 0 : Math.sign(spin)};
}
