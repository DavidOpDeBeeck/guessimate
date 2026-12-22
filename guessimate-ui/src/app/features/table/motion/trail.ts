// The trail behind a flying card: short comic strokes streaming off its back, along its path.
import {prefersReducedMotion} from '../../../shared/ui/looks';
import {STROKE} from './landing';

const EVERY = 40;
const THICK = 4;

const between = (low: number, high: number) => low + Math.random() * (high - low);

/** Follows the card frame by frame and leaves its strokes in `layer`. Call what it returns once the card lands. */
export function trail(card: HTMLElement, layer: HTMLElement, duration: number): () => void {
  if (prefersReducedMotion()) return () => undefined;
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
      if (due <= 0 && speed >= 0.25) {
        due = EVERY;
        const way = {x: (now.x - last.x) / far, y: (now.y - last.y) / far};
        const width = Math.min(card.offsetWidth, card.offsetHeight);
        // Three side by side, one after the other
        const across = (++count % 3 / 2 - 0.5) * width * 0.95 + between(-4, 4);
        const x = now.x - way.x * width * 0.45 - way.y * across;
        const y = now.y - way.y * width * 0.45 + way.x * across;
        stroke(layer, x, y, way, Math.min(88, 24 + speed * 18) * between(0.8, 1.15));
      }
    }
    last = now;
    frame = requestAnimationFrame(follow);
  });
  return () => cancelAnimationFrame(frame);
}

function stroke(layer: HTMLElement, x: number, y: number, way: { x: number; y: number }, length: number) {
  const element = document.createElement('span');
  element.style.cssText = `position:absolute;left:0;top:0;width:${length}px;height:${THICK}px;margin-top:${-THICK / 2}px;border-radius:999px;background:${STROKE};transform-origin:0 50%`;
  layer.prepend(element);
  const turn = (Math.atan2(way.y, way.x) * 180) / Math.PI + 180;
  const at = (back: number, scale: number) => `translate(${x - way.x * back}px, ${y - way.y * back}px) rotate(${turn}deg) scaleX(${scale})`;
  const remove = () => element.remove();
  element.animate([
    {transform: at(0, 0.2), opacity: 1},
    {transform: at(0, 1), opacity: 1, offset: 0.35},
    {transform: at(length, 0), opacity: 0.6},
  ], {duration: 330, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both'}).finished.then(remove, remove);
}
