// How the card you had leaves its seat when you throw another one: they trade places and pass each other in the air.
import {Air, clamp, Point, Pose} from './flight';

export type Leave = {
  /** How long before the new card touches the table it sets off, at the latest. So it's back about when the new one lies still. */
  before: number;
  duration: number;
  /** `to`: where it ends up, which may still be moving. */
  at: (t: number, to: Pose) => Air;
};

type Leaving = {
  from: Pose;
  to: Pose;
  /** Where the new card comes from. */
  thrownFrom: Point;
  /** Of a card on its seat. */
  height: number;
};

const inOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const outCubic = (t: number) => 1 - (1 - t) ** 3;
const mix = (e: number, a: number, b: number) => a + (b - a) * e;
/** A point on the curve from a to d, pulled towards b and then c. */
const cubic = (e: number, a: number, b: number, c: number, d: number) => {
  const u = 1 - e;
  return u ** 3 * a + 3 * u * u * e * b + 3 * u * e * e * c + e ** 3 * d;
};

export function leaveOf({from, to, thrownFrom, height}: Leaving): Leave {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  // On the other side of the way the new one comes
  const side = Math.sign(to.x - thrownFrom.x) || 1;
  const aside = side * clamp(distance * 0.3, 60, 130);
  const hop = height * 0.08;
  const duration = clamp(distance * 1.05, 420, 560);
  return {
    before: duration * 0.82,
    duration,
    at: (t, to) => {
      const e = 0.65 * inOutSine(t) + 0.35 * outCubic(t);
      const up = Math.sin(Math.PI * Math.min(1, t * 1.02));
      return {
        x: cubic(e, from.x, from.x + aside, to.x + aside * 0.7, to.x),
        y: cubic(e, from.y, from.y - hop, mix(0.55, from.y, to.y) - hop * 0.6, to.y),
        rotation: mix(inOutSine(t), from.rotation, to.rotation) + side * 13 * up,
        scale: mix(e, from.scale, to.scale) * (1 + 0.08 * up),
        up: 0.7 * up,
      };
    },
  };
}
