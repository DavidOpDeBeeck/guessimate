// How the card you had leaves its seat when you throw another one.
import {Trick} from '../../session/models/session.model';
import {Air, clamp, Point, Pose, Touchdown} from './flight';
import {rarityOf} from './tricks';

/** NOW: as it was before the prototype. PASS: they pass each other in the air. BUMP: the new one knocks it off. SLIP: it's drawn out from under the new one. */
export type LeaveStyle = 'NOW' | 'PASS' | 'BUMP' | 'SLIP';

export type Leave = {
  /** How long before the new card touches the table it sets off, at the latest. */
  before: number;
  duration: number;
  /** `to`: where it ends up, which may still be moving. */
  at: (t: number, to: Pose) => Air;
};

type Leaving = {
  from: Pose;
  to: Pose;
  /** Where the new card was thrown from. */
  thrownFrom: Point;
  trick: Trick;
  /** How the new card touches the table. */
  hit: Touchdown;
  /** As large as it lies on its seat. */
  width: number;
  height: number;
};

const inOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const outCubic = (t: number) => 1 - (1 - t) ** 3;
const mix = (e: number, a: number, b: number) => a + (b - a) * e;
const cubic = (e: number, a: number, b: number, c: number, d: number) => {
  const u = 1 - e;
  return u ** 3 * a + 3 * u * u * e * b + 3 * u * e * e * c + e ** 3 * d;
};

export function leaveOf(style: LeaveStyle, {from, to, thrownFrom, trick, hit, width, height}: Leaving): Leave {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  switch (style) {
    case 'NOW':
    case 'PASS': {
      // On the other side of the way the new one comes
      const side = Math.sign(to.x - thrownFrom.x) || 1;
      const aside = side * clamp(distance * 0.3, 60, 130);
      const duration = clamp(distance * 1.05, 420, 560);
      return {
        before: duration * 0.82,
        duration,
        at: (t, to) => {
          const e = 0.65 * inOutSine(t) + 0.35 * outCubic(t);
          const up = Math.sin(Math.PI * Math.min(1, t * 1.02));
          return {
            x: cubic(e, from.x, from.x + aside, to.x + aside * 0.7, to.x),
            y: cubic(e, from.y, from.y - 10, mix(0.55, from.y, to.y), to.y),
            rotation: mix(inOutSine(t), from.rotation, to.rotation) + side * 13 * up,
            scale: mix(e, from.scale, to.scale) * (1 + 0.08 * up),
            up: 0.7 * up,
          };
        },
      };
    }
    case 'BUMP': {
      // The way the new one was going, or else away from where it came from
      const side = Math.abs(hit.x) > 0.15 ? Math.sign(hit.x) : Math.sign(from.x - thrownFrom.x) || 1;
      const power = {common: 1, rare: 1.2, legendary: 1.4}[rarityOf(trick)];
      const out = side * width * 1.25 * power;
      const hop = height * 0.62 * power;
      return {
        before: 45,
        duration: clamp(distance * 1.25, 600, 760),
        at: (t, to) => {
          // Off at once, hanging for a moment at the top, then down
          const e = 0.55 * outCubic(t) + 0.45 * t * t;
          const up = Math.sin(Math.PI * t ** 0.8);
          return {
            x: cubic(e, from.x, from.x + out, from.x + out * 1.15, to.x),
            y: cubic(e, from.y, from.y - hop, mix(0.35, from.y, to.y) - hop * 0.5, to.y),
            rotation: mix(t, from.rotation, to.rotation) + side * 360 * (0.6 * outCubic(t) + 0.4 * t),
            scale: mix(e, from.scale, to.scale) * (1 + 0.16 * up),
            up,
          };
        },
      };
    }
    case 'SLIP': {
      const side = Math.sign(to.x - from.x) || 1;
      const nudge = 110;
      const duration = nudge + clamp(distance, 400, 540);
      // Free of the card on top of it
      const clear = clamp(height * 1.02 / (distance || 1), 0.2, 0.75);
      return {
        before: 0,
        duration,
        at: (t, to) => {
          const ms = t * duration;
          // Pushed askew, so a corner of it shows
          const pushed = outCubic(clamp(ms / nudge, 0, 1));
          const e = inOutSine(clamp((ms - nudge * 0.8) / (duration - nudge * 0.8), 0, 1)) ;
          const free = clamp((e - clear) / (1 - clear), 0, 1);
          const up = Math.sin(Math.PI * free);
          return {
            x: mix(e, from.x, to.x) + side * width * 0.07 * pushed * (1 - e),
            y: mix(e, from.y, to.y) + height * 0.03 * pushed * (1 - e) - height * 0.12 * up,
            rotation: mix(e, from.rotation + side * 6 * pushed, to.rotation),
            // It keeps its size while it's under the other one
            scale: mix(inOutSine(clamp((e - clear * 0.6) / (1 - clear * 0.6), 0, 1)), from.scale, to.scale) * (1 + 0.08 * up),
            up: 0.05 + 0.5 * up,
          };
        },
      };
    }
  }
}
