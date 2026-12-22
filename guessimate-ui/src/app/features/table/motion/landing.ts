// How a card lands. From the frame of contact it presses into the table, skids on a little the way it was going and springs to rest, while comic strokes shoot out: at its bottom corners, or all round for a rare trick.
import {prefersReducedMotion} from '../../../shared/ui/looks';
import {Trick} from '../../session/models/session.model';
import {Touchdown} from './flight';
import {CORAL, GREY, OUTLINE, Rarity, rarityOf, sparkle, YELLOW} from './tricks';

/** How far the card presses in, skids on and turns on. `rest`: until it lies still. `after`: what it does on top of that. */
type Feel = { press: number; skid: number; twist: number; rest: number; after?: (ms: number) => string };
const FEEL: Record<Rarity, Feel> = {
  common: {press: 0.055, skid: 4, twist: 2.5, rest: 440},
  rare: {press: 0.07, skid: 6, twist: 3.5, rest: 440},
  legendary: {press: 0.085, skid: 7, twist: 4, rest: 440},
};
const OWN_FEEL: Partial<Record<Trick, Partial<Feel>>> = {
  FLOAT: {press: 0.035},
  SLAM: {press: 0.11, skid: 7},
  DROP: {press: 0.17, skid: 0},
  WARP: {skid: 15},
  // Quivers like an arrow
  SLINGSHOT: {rest: 560, after: ms => `rotate(${(5.5 * Math.exp(-0.0075 * ms) * Math.sin(0.06 * ms)).toFixed(2)}deg)`},
  // Wobbles until it lies flat
  COIN: {
    rest: 660,
    after: ms => {
      const tilt = 19 * Math.min(1, ms / 70) * Math.exp(-0.0058 * ms);
      const round = 0.021 * ms + 0.000016 * ms * ms;
      return `perspective(600px) rotateX(${(tilt * Math.cos(round)).toFixed(2)}deg) rotateY(${(tilt * Math.sin(round)).toFixed(2)}deg)`;
    },
  },
};
const STROKES: Record<Rarity, number> = {common: 360, rare: 440, legendary: 520};

/** Plays on the card's place in the seats. `delay`: how long until it touches the table, negative when it already has. Returns everything it set in motion. */
export function land(seat: HTMLElement, trick: Trick, hit: Touchdown, delay: number, mine: boolean): Animation[] {
  if (prefersReducedMotion()) return [];
  const rarity = rarityOf(trick);
  const touch = Math.max(0, delay);
  return [
    // Above its neighbours from take-off until the last stroke is gone
    seat.animate([{zIndex: 20}, {zIndex: 20}], {duration: touch + STROKES[rarity] + 40}),
    settle(seat, {...FEEL[rarity], ...OWN_FEEL[trick]}, hit, delay),
    ...(rarity === 'common' ? thump(seat, touch, mine) : burst(seat, trick, touch, mine)),
    ...(trick === 'DROP' ? shake(seat, touch, mine ? 1 : 0.6) : []),
  ];
}

/** A damped spring knocked out of rest: 0 at contact, 1 at its furthest about 50 ms later, a small swing back, then still. */
function knock(ms: number, damping: number) {
  const swing = 0.0235;
  const peak = Math.atan(swing / damping) / swing;
  const at = (t: number) => Math.exp(-damping * t) * Math.sin(swing * t);
  return at(ms) / at(peak);
}

/** Carries the flight's momentum on: down into the table, a skid along, a last bit of turn. */
function settle(seat: HTMLElement, {press, skid, twist, rest, after}: Feel, hit: Touchdown, delay: number) {
  const steps = rest / 10;
  const frames = Array.from({length: steps + 1}, (_, i) => {
    const fade = 1 - (i / steps) ** 3;
    const down = knock(i * 10, 0.0085) * fade;
    const along = knock(i * 10, 0.014) * fade;
    const rests = after && i < steps ? after(i * 10) : '';
    return {transform: `translate(${(hit.x * skid * along).toFixed(2)}px, ${(hit.y * skid * along).toFixed(2)}px) rotate(${(hit.spin * twist * along).toFixed(2)}deg) scale(${(1 - press * down).toFixed(4)}) ${rests}`};
  });
  const animation = seat.animate(frames, {duration: rest, delay: Math.max(0, delay), composite: 'add'});
  // Already touching: start as far in as the card is late, instead of holding still until the next frame
  if (delay <= 0) animation.startTime = Number(document.timeline.currentTime) + delay;
  return animation;
}

/** A little group of strokes at each bottom corner, smaller for someone else's card. */
function thump(seat: HTMLElement, touch: number, mine: boolean) {
  const size = mine ? 1 : 0.6;
  const left = [Math.PI * 0.96, Math.PI * 1.1, Math.PI * 1.26];
  const right = left.map(angle => Math.PI - angle);
  return ([[-1, left], [1, right]] as const).flatMap(([side, angles]) => angles.map((angle, i) =>
    stroke(seat, {
      from: {x: side * seat.offsetWidth / 2 + Math.cos(angle) * 5, y: seat.offsetHeight / 2 * 0.78 + Math.sin(angle) * 5},
      angle,
      length: (i === 1 ? 22 : 16) * size + 3,
      thick: mine ? 5 : 4,
      colour: GREY,
      duration: STROKES.common,
      delay: touch + i * 12,
    })));
}

/** Strokes all round the card, and sparkles at its top corners for a legendary trick. */
function burst(seat: HTMLElement, trick: Trick, touch: number, mine: boolean) {
  const legendary = rarityOf(trick) === 'legendary';
  const size = mine ? 1 : 0.6;
  const half = {x: seat.offsetWidth / 2, y: seat.offsetHeight / 2};
  const count = legendary ? 14 : 10;
  const strokes = Array.from({length: count}, (_, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2 + (legendary ? Math.PI / count : 0);
    const long = i % 2 === 0;
    // Just off the card's edge
    const edge = Math.min(half.x / Math.abs(Math.cos(angle)), half.y / Math.abs(Math.sin(angle))) + 5;
    return stroke(seat, {
      from: {x: Math.cos(angle) * edge, y: Math.sin(angle) * edge},
      angle,
      length: ((legendary ? 24 : 18) + (long ? 8 : 0)) * size * (trick === 'DROP' ? 1.5 : 1) + 3,
      thick: (mine ? 5 : 4) + (legendary ? 0.5 : 0),
      colour: legendary && long ? YELLOW : CORAL,
      duration: STROKES[legendary ? 'legendary' : 'rare'],
      delay: touch + (long ? 0 : 16),
    });
  });
  if (!legendary) return strokes;
  return [
    ...strokes,
    twinkle(seat, {x: -half.x - 14 * size, y: -half.y - 6 * size}, mine ? 15 : 11, touch + 50),
    twinkle(seat, {x: half.x + 14 * size, y: -half.y + 10 * size}, mine ? 12 : 9, touch + 110),
  ];
}

/** Everything else on the table jumps up a little as the shock reaches it. */
function shake(seat: HTMLElement, touch: number, size: number) {
  const box = seat.getBoundingClientRect();
  const others = [...seat.closest('ul')?.querySelectorAll<HTMLElement>('.seat') ?? []].filter(other => other !== seat);
  return others.map((other, i) => {
    const at = other.getBoundingClientRect();
    const far = Math.hypot(at.left - box.left, at.top - box.top);
    return other.animate([
      {transform: 'translate(0, 0) rotate(0deg)', easing: 'cubic-bezier(.2,.7,.4,1)'},
      {transform: `translate(0, ${-11 * size}px) rotate(${(i % 2 ? 2 : -2) * size}deg)`, offset: 0.36, easing: 'cubic-bezier(.6,0,.9,.6)'},
      {transform: 'translate(0, 0) rotate(0deg)', offset: 0.72, easing: 'ease-out'},
      {transform: `translate(0, ${-2 * size}px) rotate(0deg)`, offset: 0.85, easing: 'ease-in'},
      {transform: 'translate(0, 0) rotate(0deg)'},
    ], {duration: 380, delay: touch + 20 + Math.min(180, far * 0.16), composite: 'add'});
  });
}

type Stroke = { from: { x: number; y: number }; angle: number; length: number; thick: number; colour: string; duration: number; delay: number };

/** Round at its base and tapering to a point. It shoots out from the card and shrinks towards its tip. */
function stroke(seat: HTMLElement, {from, angle, length, thick, colour, duration, delay}: Stroke) {
  const r = thick / 2;
  const outline = colour === YELLOW ? `;stroke:${OUTLINE};stroke-width:1;stroke-linejoin:round` : '';
  const at = (out: number, scale: number) =>
    `translate(${(from.x + Math.cos(angle) * out).toFixed(1)}px, ${(from.y + Math.sin(angle) * out).toFixed(1)}px) rotate(${angle}rad) scaleX(${scale})`;
  return pop(
    seat,
    `width:${length}px;height:${thick}px;margin-top:${-r}px;transform-origin:0 50%`,
    `<svg width="${length}" height="${thick}" style="display:block;overflow:visible"><path d="M${r} 0L${length} ${r}L${r} ${thick}A${r} ${r} 0 0 1 ${r} 0Z" style="fill:${colour}${outline}"/></svg>`,
    [
      {transform: at(0, 0.35), opacity: 1},
      {transform: at(length * 0.3, 1), opacity: 1, offset: 0.26, easing: 'cubic-bezier(.25,.4,.5,1)'},
      {transform: at(length * 1.9, 0), opacity: 1},
    ],
    {duration, delay, easing: 'cubic-bezier(.2,.9,.3,1)'}
  );
}

function twinkle(seat: HTMLElement, {x, y}: { x: number; y: number }, size: number, delay: number) {
  const at = (scale: number, turn: number) => ({transform: `translate(${x}px, ${y}px) scale(${scale}) rotate(${turn}deg)`, opacity: 1});
  return pop(
    seat,
    `width:${size}px;height:${size}px;margin:${-size / 2}px`,
    sparkle(size),
    [at(0, -30), {...at(1.15, 10), offset: 0.35, easing: 'cubic-bezier(.3,0,.3,1)'}, {...at(1, 20), offset: 0.6}, at(0, 45)],
    {duration: 520, delay, easing: 'cubic-bezier(.2,.8,.3,1)'}
  );
}

/** From the middle of the card; out of sight before and after. */
function pop(seat: HTMLElement, css: string, drawing: string, frames: Keyframe[], options: KeyframeAnimationOptions) {
  const element = document.createElement('span');
  element.style.cssText = `position:absolute;pointer-events:none;opacity:0;left:50%;top:50%;z-index:6;${css}`;
  element.innerHTML = drawing;
  seat.appendChild(element);
  const remove = () => element.remove();
  const animation = element.animate(frames, options);
  animation.finished.then(remove, remove);
  return animation;
}
