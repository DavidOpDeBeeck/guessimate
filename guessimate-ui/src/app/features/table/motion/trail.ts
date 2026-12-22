// The trail behind a flying card: short comic strokes streaming off its back, along its path, in the colours of how rare its trick is.
import {prefersReducedMotion} from '../../../shared/ui/looks';
import {Trick} from '../../session/models/session.model';
import {CORAL, GREY, OUTLINE, Rarity, rarityOf, sparkle, YELLOW} from './tricks';

/** How many side by side, a new one every so many ms, how thick, and how long it stays. */
const LOOKS: Record<Rarity, { colours: string[]; abreast: number; every: number; thick: number; length: number; stays: number }> = {
  common: {colours: [GREY], abreast: 3, every: 40, thick: 4, length: 1, stays: 330},
  rare: {colours: [CORAL], abreast: 4, every: 30, thick: 4.5, length: 1.15, stays: 370},
  legendary: {colours: [YELLOW, CORAL], abreast: 5, every: 23, thick: 5, length: 1.3, stays: 410},
};

const between = (low: number, high: number) => low + Math.random() * (high - low);

/** Follows the card frame by frame and leaves its strokes in `layer`. Call what it returns once the card lands. */
export function trail(card: HTMLElement, layer: HTMLElement, duration: number, trick: Trick): () => void {
  if (prefersReducedMotion()) return () => undefined;
  const rarity = rarityOf(trick);
  const {colours, abreast, every, thick, length, stays} = LOOKS[rarity];
  // The last ones are gone before it lands, or they'd lie on the card
  const until = performance.now() + duration - 100;
  let last: { x: number; y: number; t: number } | undefined;
  let due = 0;
  let count = 0;
  let frame = requestAnimationFrame(function follow(t) {
    if (t > until) return;
    const box = card.getBoundingClientRect();
    const now = {x: box.left + box.width / 2, y: box.top + box.height / 2, t};
    if (last) {
      const elapsed = Math.max(1, t - last.t);
      const far = Math.hypot(now.x - last.x, now.y - last.y);
      const speed = far / elapsed;
      due -= elapsed;
      // A card that goes out on one side and comes in at the other didn't fly the way between
      if (due <= 0 && speed >= 0.25 && speed <= 10) {
        due = every;
        const way = {x: (now.x - last.x) / far, y: (now.y - last.y) / far};
        const width = Math.min(card.offsetWidth, card.offsetHeight);
        // Side by side, one after the other
        const place = ++count % abreast;
        const across = (place / (abreast - 1) - 0.5) * width * 0.95 + between(-4, 4);
        const x = now.x - way.x * width * 0.45 - way.y * across;
        const y = now.y - way.y * width * 0.45 + way.x * across;
        stroke(layer, {x, y}, way, Math.min(88, 24 + speed * 18) * between(0.8, 1.15) * length, thick, colours[place % colours.length]!, stays);
        if (rarity === 'legendary' && count % 7 === 0) twinkle(layer, {x, y});
      }
    }
    last = now;
    frame = requestAnimationFrame(follow);
  });
  return () => cancelAnimationFrame(frame);
}

type Point = { x: number; y: number };

function stroke(layer: HTMLElement, {x, y}: Point, way: Point, length: number, thick: number, colour: string, duration: number) {
  const outline = colour === YELLOW ? `;filter:drop-shadow(0 0 .6px ${OUTLINE}) drop-shadow(0 0 .6px ${OUTLINE})` : '';
  const turn = (Math.atan2(way.y, way.x) * 180) / Math.PI + 180;
  const at = (back: number, scale: number) => `translate(${x - way.x * back}px, ${y - way.y * back}px) rotate(${turn}deg) scaleX(${scale})`;
  leave(layer, `width:${length}px;height:${thick}px;margin-top:${-thick / 2}px;border-radius:999px;background:${colour};transform-origin:0 50%${outline}`, [
    {transform: at(0, 0.2), opacity: 1},
    {transform: at(0, 1), opacity: 1, offset: 0.35},
    {transform: at(length, 0), opacity: 0.6},
  ], {duration, easing: 'cubic-bezier(.2,.7,.3,1)'});
}

function twinkle(layer: HTMLElement, {x, y}: Point) {
  const size = between(10, 14);
  const at = (scale: number, turn: number) => ({transform: `translate(${x}px, ${y}px) scale(${scale}) rotate(${turn}deg)`});
  leave(layer, `width:${size}px;height:${size}px;margin:${-size / 2}px`, [at(0, 0), {...at(1, 25), offset: 0.35}, at(0, 60)], {duration: 440}).innerHTML = sparkle(size);
}

/** Under the cards that fly. */
function leave(layer: HTMLElement, css: string, frames: Keyframe[], options: KeyframeAnimationOptions) {
  const element = document.createElement('span');
  element.style.cssText = `position:absolute;left:0;top:0;${css}`;
  layer.prepend(element);
  const remove = () => element.remove();
  element.animate(frames, {...options, fill: 'both'}).finished.then(remove, remove);
  return element;
}
