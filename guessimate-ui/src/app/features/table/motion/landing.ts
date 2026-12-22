// How a card lands. From the frame of contact it presses into the table, skids on a little the way it was going and springs to rest, while comic strokes shoot out at its bottom corners.
import {prefersReducedMotion} from '../../../shared/ui/looks';
import {Touchdown} from './flight';

export const STROKE = '#a8a29e';

const SETTLE = 440;
const STROKES = 360;
const PRESS = 0.055;
const SKID = 4;
const TWIST = 2.5;

/** Plays on the card's place in the seats. `delay`: how long until it touches the table, negative when it already has. */
export function land(seat: HTMLElement, hit: Touchdown, delay: number, mine: boolean) {
  if (prefersReducedMotion()) return;
  const touch = Math.max(0, delay);
  // Above its neighbours from take-off until the last stroke is gone
  seat.animate([{zIndex: 20}, {zIndex: 20}], {duration: touch + STROKES + 40});
  settle(seat, hit, delay);
  thump(seat, touch, mine);
}

/** A damped spring knocked out of rest: 0 at contact, 1 at its furthest about 50 ms later, a small swing back, then still. */
function knock(ms: number, damping: number) {
  const swing = 0.0235;
  const peak = Math.atan(swing / damping) / swing;
  const at = (t: number) => Math.exp(-damping * t) * Math.sin(swing * t);
  return at(ms) / at(peak);
}

/** Carries the flight's momentum on: down into the table, a skid along, a last bit of turn. */
function settle(seat: HTMLElement, hit: Touchdown, delay: number) {
  const steps = SETTLE / 10;
  const frames = Array.from({length: steps + 1}, (_, i) => {
    const fade = 1 - (i / steps) ** 3;
    const down = knock(i * 10, 0.0085) * fade;
    const along = knock(i * 10, 0.014) * fade;
    return {transform: `translate(${(hit.x * SKID * along).toFixed(2)}px, ${(hit.y * SKID * along).toFixed(2)}px) rotate(${(hit.spin * TWIST * along).toFixed(2)}deg) scale(${(1 - PRESS * down).toFixed(4)})`};
  });
  const animation = seat.animate(frames, {duration: SETTLE, delay: Math.max(0, delay), composite: 'add'});
  // Already touching: start as far in as the card is late, instead of holding still until the next frame
  if (delay <= 0) animation.startTime = Number(document.timeline.currentTime) + delay;
}

/** A little group of strokes at each bottom corner, smaller for someone else's card. */
function thump(seat: HTMLElement, touch: number, mine: boolean) {
  const size = mine ? 1 : 0.6;
  const thick = mine ? 5 : 4;
  const left = [Math.PI * 0.96, Math.PI * 1.1, Math.PI * 1.26];
  const right = left.map(angle => Math.PI - angle);
  for (const [side, angles] of [[-1, left], [1, right]] as const) {
    angles.forEach((angle, i) => {
      const length = (i === 1 ? 22 : 16) * size + 3;
      const at = (from: number, scale: number) => {
        const x = side * seat.offsetWidth / 2 + Math.cos(angle) * from;
        const y = seat.offsetHeight / 2 * 0.78 + Math.sin(angle) * from;
        return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${angle}rad) scaleX(${scale})`;
      };
      stroke(seat, length, thick, [
        {transform: at(5, 0.35), opacity: 1},
        {transform: at(5 + length * 0.3, 1), opacity: 1, offset: 0.26, easing: 'cubic-bezier(.25,.4,.5,1)'},
        {transform: at(5 + length * 1.9, 0), opacity: 1},
      ], touch + i * 12);
    });
  }
}

/** Round at its base and tapering to a point; out of sight before and after. */
function stroke(seat: HTMLElement, length: number, thick: number, frames: Keyframe[], delay: number) {
  const element = document.createElement('span');
  element.style.cssText = `position:absolute;pointer-events:none;opacity:0;left:50%;top:50%;width:${length}px;height:${thick}px;margin-top:${-thick / 2}px;transform-origin:0 50%;z-index:6;background:${STROKE};border-radius:${thick / 2}px 0 0 ${thick / 2}px;clip-path:polygon(0 0, ${thick / 2}px 0, 100% 50%, ${thick / 2}px 100%, 0 100%)`;
  seat.appendChild(element);
  const remove = () => element.remove();
  element.animate(frames, {duration: STROKES, delay, easing: 'cubic-bezier(.2,.9,.3,1)'}).finished.then(remove, remove);
}
