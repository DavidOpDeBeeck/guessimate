import {brightLamp} from './lamp';
import {FRAMES, NUMBERED, Room, rolling} from './rolling';
import {move, Point, Stage, TableAnimation, times} from './stage';

/** The middle of each ball, and its edge in the shade. */
const COLOURS = [['#ff5a3c', '#b32c14'], ['#ffc02e', '#b97a06'], ['#2c7a6b', '#123f37'], ['#2b2d33', '#0a0a0c'], ['#3f6fc9', '#1b3a78'], ['#f08a7a', '#ad4334'], ['#8a5bb8', '#4a2a6e']] as const;
const IVORY = '#fbf7ee';
const WHITE = [IVORY, '#a89f8c'] as const;

/** How long they lie still, in moments, and how fast they leave after that. */
const REST = 100;
const LEAVING = 450;

/** A direction on a ball: to the right, down, and towards you. */
type Direction = [number, number, number];
/** Which way the number on it goes, from left to right and from top to bottom. */
type Face = [right: Direction, down: Direction];

/** Balls come in from both sides, knock each other and the cards about, and all of them stop with the card everyone picked on top. When the cards leave no room for them, the lamp above the table gets brighter. */
export const billiards: TableAnimation = stage => {
  const pile = stage.find('[data-pile-card]');
  const room = pile && roomOn(stage, pile.parentElement!);
  if (!room) return brightLamp(stage);
  const value = pile.querySelector('span:not(.you)')?.textContent?.trim() ?? '';
  const paths = rolling(room);
  const middle = (room.block.left + room.block.right) / 2;
  const leaves = Math.ceil(Math.sqrt((stage.width / 2 + 4 * room.radius) / LEAVING) * FRAMES);

  paths.forEach((path, i) => {
    const still = path.length - 1;
    const end = path[still]!;
    const way = end.x < middle ? -1 : 1;
    const points = [...path, ...times(REST + leaves, moment => ({x: end.x + way * LEAVING * (Math.max(0, moment - REST) / FRAMES) ** 2, y: end.y}))];
    const white = room.triangles && i >= NUMBERED;
    const striped = !white && (room.triangles ? (i + (i >> 1)) % 2 === 1 : i % 2 === 1);
    const colours = white ? WHITE : COLOURS[(Math.floor(i / 2) + i % 2 * 3) % COLOURS.length]!;
    draw(stage, points, facesOf(points, still, room.radius), {radius: room.radius, colours, striped, value: white ? null : value});
  });
};

/** None when there's too little of it. */
function roomOn(stage: Stage, pile: Element): Room | null {
  const {width, height} = stage;
  const cards = stage.boxOf(pile);
  const phone = width < 576;
  // Under this width your earlier rounds and the deck lie above the hand
  const narrow = width <= 896;
  const beside = Math.min(cards.x, width - cards.x - cards.width);
  const radius = Math.min(phone ? 19 : narrow ? 27 : 37, beside / 2 - 4);
  const triangles = beside > 8 * radius;
  const top = phone ? 112 : 92;
  const bottom = height - (phone ? 214 : narrow ? 258 : 196);
  if (radius < 10 || bottom - top < 5 * radius) return null;
  return {
    width, top, bottom, radius, triangles,
    block: {left: cards.x - 6, right: cards.x + cards.width + 6, top: cards.y - 12, bottom: cards.y + cards.height + (phone ? 42 : 52)},
    title: phone ? {right: 0, bottom: 0} : {right: 190, bottom: 132},
    speed: triangles ? narrow ? 3000 : 4200 : phone ? 620 : 1150,
  };
}

/** How each ball lies at every moment, reckoned from where it stops with its number upright: back to the start, and on until it's gone. */
function facesOf(points: Point[], still: number, radius: number): Face[] {
  const faces: Face[] = [];
  faces[still] = [[1, 0, 0], [0, 1, 0]];
  const turn = ([right, down]: Face, from: Point, to: Point): Face => [rolled(right, from, to, radius), rolled(down, from, to, radius)];
  for (let i = still; i > 0; i--) faces[i - 1] = turn(faces[i]!, points[i]!, points[i - 1]!);
  for (let i = still; i < points.length - 1; i++) faces[i + 1] = turn(faces[i]!, points[i]!, points[i + 1]!);
  return faces;
}

/** Where a direction on the ball points once it has rolled from here to there. */
function rolled([x, y, z]: Direction, from: Point, to: Point, radius: number): Direction {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  if (far < 1e-6) return [x, y, z];
  // It turns around the line on the table that's square to its way
  const [ax, ay] = [(from.y - to.y) / far, (to.x - from.x) / far];
  const [cos, sin] = [Math.cos(far / radius), Math.sin(far / radius)];
  const along = (ax * x + ay * y) * (1 - cos);
  return [x * cos + ay * z * sin + ax * along, y * cos - ax * z * sin + ay * along, z * cos + (ax * y - ay * x) * sin];
}

type Look = { radius: number; colours: readonly [string, string]; striped: boolean; value: string | null };

function draw(stage: Stage, points: Point[], faces: Face[], {radius, colours: [colour, shade], striped, value}: Look) {
  const options: KeyframeAnimationOptions = {duration: points.length / FRAMES * 1000, delay: 250, fill: 'none'};
  const size = 2 * radius;
  const round = `width:${size}px;height:${size}px;border-radius:50%`;

  const shadow = stage.joint('opacity:0');
  stage.add(`width:${size * 1.15}px;height:${size * 1.15}px;left:${-size * 0.475}px;top:${-size * 0.4}px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.5) 45%,transparent)`, undefined, shadow);
  const place = stage.joint('opacity:0;z-index:1');
  const ball = stage.add(`${round};left:${-radius}px;top:${-radius}px;overflow:hidden;background:${colour}`, undefined, place);
  const way = points.map(({x, y}) => ({transform: move(x, y), opacity: 1}));
  stage.play(shadow, way, options);
  stage.play(place, way, options);

  if (striped) [1, -1].forEach(end => cap(stage, ball, faces.map(([, [x, y, z]]) => [x * end, y * end, z * end]), radius, colour, options));
  if (value) [1, -1].forEach(side => number(stage, ball, faces, side, radius, value, options));
  // The light on it stays where it is when it rolls
  stage.add(`${round};background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.85) 0 5%,rgba(255,255,255,.28) 14%,transparent 38%),radial-gradient(circle at 42% 38%,transparent 48%,${shade} 112%)`, undefined, ball);
}

/** The number in its white spot. There's one on both sides of a ball. */
function number(stage: Stage, ball: HTMLElement, faces: Face[], side: number, radius: number, value: string, options: KeyframeAnimationOptions) {
  const size = radius * 0.98;
  const spot = stage.add(`width:${size}px;height:${size}px;left:${radius - size / 2}px;top:${radius - size / 2}px;border-radius:50%;background:${IVORY};color:#1c1917;display:grid;place-items:center;font:700 ${radius * (value.length > 2 ? 0.4 : 0.66)}px/1 var(--font-bricolage)`, undefined, ball);
  spot.textContent = value;
  stage.play(spot, faces.map(([right, [dx, dy, dz]]) => {
    const [rx, ry, rz] = right.map(part => part * side) as Direction;
    const middle = [ry * dz - rz * dy, rz * dx - rx * dz].map(part => part * radius * 0.87) as [number, number];
    return {transform: matrix(rx, ry, dx, dy, ...middle), opacity: rx * dy - ry * dx > 0.06 ? 1 : 0};
  }), options);
}

/** How far a white cap of a striped ball reaches, as a share of the radius. */
const CAP = Math.SQRT1_2;

/** One of the two white caps that leave the stripe between them. Seen from above that's an oval, with what lies between it and the edge of the ball when it reaches that far. */
function cap(stage: Stage, ball: HTMLElement, tops: Direction[], radius: number, colour: string, options: KeyframeAnimationOptions) {
  const oval = `width:${2 * radius * CAP}px;height:${2 * radius * CAP}px;left:${radius * (1 - CAP)}px;top:${radius * (1 - CAP)}px;border-radius:50%`;
  const rim = stage.add(`width:${2 * radius}px;height:${2 * radius}px;left:${radius}px;transform-origin:0 50%;background:${IVORY}`, undefined, ball);
  const above = stage.add(`${oval};background:${IVORY}`, undefined, ball);
  // On its way round the back, the oval is where the cap ends
  const below = stage.add(`${oval};background:${colour}`, undefined, ball);
  const seen = tops.map(([x, y, z]) => {
    const out = Math.hypot(x, y);
    const angle = Math.atan2(y, x);
    const [cos, sin, flat] = [Math.cos(angle), Math.sin(angle), Math.max(0.001, Math.abs(z))];
    return {z, atRim: out > CAP, angle, from: CAP / Math.max(out, CAP) * radius, oval: matrix(cos * flat, sin * flat, -sin, cos, x * CAP * radius, y * CAP * radius)};
  });
  const steps = (frames: Keyframe[]) => frames.map(frame => ({...frame, easing: 'step-end'}));
  stage.play(rim, steps(seen.map(({atRim, angle, from}) => ({transform: `rotate(${angle.toFixed(3)}rad) translateX(${from.toFixed(1)}px)`, opacity: atRim ? 1 : 0}))), options);
  stage.play(above, steps(seen.map(({z, oval}) => ({transform: oval, opacity: z > 0 ? 1 : 0}))), options);
  stage.play(below, steps(seen.map(({z, atRim, oval}) => ({transform: oval, opacity: z <= 0 && atRim ? 1 : 0}))), options);
}

const matrix = (...values: [number, number, number, number, number, number]) => `matrix(${values.map(value => value.toFixed(3)).join()})`;
