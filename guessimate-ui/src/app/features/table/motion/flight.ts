// How a card flies, yours and everyone else's. It never brakes before its seat: it comes down with speed left, so the landing picks up where the flight ends.

/** Where a card lies: its centre on the screen, its turn, and its size. */
export type Pose = { x: number; y: number; rotation: number; scale: number };
/** Where a card is in the air. `up`: how high it hangs over the table, 0 on it and 1 at the top. */
export type Air = Pose & { up: number };
export type Flight = { duration: number; at: (t: number) => Air };
/** How a card moves when it touches the table: its direction, and which way it turns. */
export type Touchdown = { x: number; y: number; spin: number };

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Starts brisk and slows down, but arrives at a good share of its average speed. */
const arrive = (t: number) => t + 0.45 * t * (1 - t);

/** A point on the curve from a to b, pulled towards c. */
export function bend(e: number, a: number, c: number, b: number) {
  const u = 1 - e;
  return u * u * a + 2 * u * e * c + e * e * b;
}

/** A throw to a seat: low over the table, in a gentle curve. */
export function glide(from: Pose, to: Pose): Flight {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const bow = {x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 30 - distance * 0.1};
  return {
    duration: clamp(distance * 0.75, 340, 500),
    at: t => {
      const e = arrive(t);
      const up = 4 * t * (1 - t);
      return {
        x: bend(e, from.x, bow.x, to.x),
        y: bend(e, from.y, bow.y, to.y),
        rotation: from.rotation + (to.rotation - from.rotation) * e,
        // It has the seat's size well before it lands, so all that's left at the end is coming down
        scale: (to.scale + (from.scale - to.scale) * (1 - t) ** 3) * (1 + 0.2 * up),
        up,
      };
    },
  };
}

export const airTransform = (air: Air) => `rotate(${air.rotation.toFixed(2)}deg) scale(${air.scale.toFixed(4)})`;

/** The higher the card, the further away and softer its shadow. */
export const airShadow = (up: number) =>
  `drop-shadow(0 ${(1 + 22 * up).toFixed(1)}px ${(1 + 18 * up).toFixed(1)}px rgba(0,0,0,${(0.1 + 0.18 * up).toFixed(3)}))`;

/** The flight laid out beforehand, as keyframes for a card that lies at `origin`. */
export function airFrames({duration, at}: Flight, origin: { x: number; y: number }): Keyframe[] {
  const count = Math.ceil(duration / 14);
  return Array.from({length: count + 1}, (_, i) => {
    const air = at(i / count);
    return {
      transform: `translate(${(air.x - origin.x).toFixed(2)}px, ${(air.y - origin.y).toFixed(2)}px) ${airTransform(air)}`,
      filter: airShadow(air.up),
      // It may cross your hand, which you're throwing from
      pointerEvents: 'none',
    };
  });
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
