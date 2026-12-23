import {Trick} from '../../session/models/session.model';

export type Sample = { x: number; y: number; t: number };

export const DRAG = 6;
export const LONG_PRESS = 300;

export function velocityOf(samples: Sample[]) {
  const last = samples.at(-1);
  const first = samples.find(sample => last && last.t - sample.t < 90);
  if (!last || !first || last.t === first.t) return {x: 0, y: 0};
  return {x: (last.x - first.x) / (last.t - first.t), y: (last.y - first.y) / (last.t - first.t)};
}

export type Gesture = {
  velocity: { x: number; y: number };
  path: Sample[];
  toSeat: { x: number; y: number };
  seatSide: number;
  over: boolean;
  edge: number;
  dip: number;
  charged: boolean;
};

const FREE: readonly Trick[] = ['LOOP', 'ZIGZAG', 'BOOMERANG', 'BANK', 'SLINGSHOT', 'COIN', 'DROP', 'WARP'];
export const isFree = (trick: Trick) => FREE.includes(trick);

const TURN = 20;

export function trickOf({velocity, path, toSeat, seatSide, over, edge, dip, charged}: Gesture): Trick {
  const {x: vx, y: vy} = velocity;
  const speed = Math.hypot(vx, vy);
  const start = path[0]!;
  const end = path.at(-1)!;

  const across = turns(path, 'x');
  if (across >= 3 && turns(path, 'y') < 2) return 'ZIGZAG';
  if (winding(path) >= 300) return 'LOOP';
  if (across >= 3) return 'ZIGZAG';

  if (edge && !over && range(path, 'x') >= 70 && speed < 1.2 && vy > -0.25) return 'WARP';
  const lowest = Math.max(...path.map(point => point.y));
  const highest = Math.min(...path.map(point => point.y));
  if (speed < 0.7 && end.y - start.y >= dip && start.y - highest < dip) return 'SLINGSHOT';
  const upward = vy < -0.45 && -vy > Math.abs(vx) * 0.9;
  if (upward && charged) return 'DROP';
  if (upward && lowest - start.y >= dip) return 'COIN';

  const sideways = Math.abs(vx) > 0.8 && Math.abs(vx) > Math.abs(vy) * 0.55;
  const towardsSeat = speed ? (toSeat.x * vx + toSeat.y * vy) / (Math.hypot(toSeat.x, toSeat.y) * speed) : 0;
  if (speed > 0.7 && vy > 0.3 && vy >= Math.abs(vx) * 0.6 && towardsSeat < -0.35) return 'BOOMERANG';
  if (sideways && Math.abs(vx) > 0.9 && Math.sign(vx) === -seatSide) return 'BANK';
  if (speed > 2.6) return 'SLAM';
  if (sideways) return 'CURVE';
  if (Math.hypot(end.x - start.x, end.y - start.y) < 90 && vy < 0) return 'FLIP';
  return speed < 0.9 ? 'FLOAT' : 'SPIN';
}

function range(path: Sample[], axis: 'x' | 'y') {
  const all = path.map(point => point[axis]);
  return Math.max(...all) - Math.min(...all);
}

function winding(path: Sample[]) {
  if (path.length < 8 || range(path, 'x') < 40 || range(path, 'y') < 40) return 0;
  const middle = {x: path.reduce((sum, point) => sum + point.x, 0) / path.length, y: path.reduce((sum, point) => sum + point.y, 0) / path.length};
  let total = 0;
  let last: number | undefined;
  for (const {x, y} of path) {
    if (Math.hypot(x - middle.x, y - middle.y) < 12) continue;
    const angle = Math.atan2(y - middle.y, x - middle.x);
    if (last !== undefined) {
      let turned = angle - last;
      if (turned > Math.PI) turned -= 2 * Math.PI;
      if (turned < -Math.PI) turned += 2 * Math.PI;
      if (Math.abs(turned) < 2) total += turned;
    }
    last = angle;
  }
  return Math.abs((total * 180) / Math.PI);
}

function turns(path: Sample[], axis: 'x' | 'y') {
  let direction = 0;
  let furthest = path[0]![axis];
  let count = 0;
  for (const {[axis]: at} of path) {
    const moved = at - furthest;
    if (direction && moved * direction > 0) {
      furthest = at;
    } else if (Math.abs(moved) >= TURN) {
      if (direction) count++;
      direction = Math.sign(moved);
      furthest = at;
    }
  }
  return count;
}
