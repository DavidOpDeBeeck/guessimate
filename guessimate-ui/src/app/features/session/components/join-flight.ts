import {prefersReducedMotion} from '../../../shared/ui/looks';
import {UserRole} from '../models/session.model';

/** Marked by the table: your seat, and your name at the top right. */
const SEAT = '[data-my-slot]';
const NAME = '[data-my-name]';

/** The table is laid out while the card is already on its way out: this many frames at most until its place holds still. */
const FRAMES = 30;

/** You're in: your card goes to your seat, or to your name when you watch. Without a place to go to it fades, as the screen does. */
export async function flyToTable(card: HTMLElement, page: HTMLElement, role: UserRole): Promise<void> {
  if (prefersReducedMotion()) return;
  const flying = lift(card, page);
  const place = await settled(() => (role === 'ESTIMATOR' && page.querySelector(SEAT)) || page.querySelector(NAME));
  await (place ? fly(flying, place) : fade(flying)).finally(() => flying.remove());
}

function fly(flying: HTMLElement, to: DOMRect): Promise<unknown> {
  const from = flying.getBoundingClientRect();
  const x = to.left + to.width / 2 - (from.left + from.width / 2);
  const y = to.top + to.height / 2 - (from.top + from.height / 2);
  const size = Math.min(to.width / from.width, to.height / from.height);
  const there = `translate(${x}px, ${y}px) scale(${size})`;
  // The label is wider than the card, and a seat can be right at the edge
  flying.querySelector('[data-label]')?.animate([{scale: 1}, {scale: 0.62}], {duration: 460, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards'});
  return flying.animate(
    [{transform: 'none', opacity: 1}, {transform: there, opacity: 1, offset: 0.75}, {transform: there, opacity: 0}],
    {duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards'}
  ).finished;
}

const fade = (flying: HTMLElement): Promise<unknown> =>
  flying.animate({opacity: 0}, {duration: 300, easing: 'ease-in', fill: 'forwards'}).finished;

/** Where it is once it no longer moves. */
async function settled(find: () => Element | null | false): Promise<DOMRect | null> {
  let last: DOMRect | null = null;
  for (let frame = 0; frame < FRAMES; frame++) {
    await new Promise(requestAnimationFrame);
    const now = find() ? (find() as Element).getBoundingClientRect() : null;
    if (!now && frame > 2) return null;
    if (now?.width && last && Math.hypot(now.x - last.x, now.y - last.y, now.width - last.width) < 0.5) return now;
    last = now;
  }
  return last;
}

/** A copy of it, exactly where it is, that can go on after the screen it was on has gone. */
function lift(card: HTMLElement, page: HTMLElement): HTMLElement {
  const at = card.getBoundingClientRect();
  const around = page.getBoundingClientRect();
  const [width, height] = [card.offsetWidth, card.offsetHeight];
  const flying = document.createElement('div');
  flying.inert = true;
  flying.style.cssText = `position:absolute;z-index:60;pointer-events:none;width:${width}px;height:${height}px;left:${at.left + at.width / 2 - width / 2 - around.left}px;top:${at.top + at.height / 2 - height / 2 - around.top}px`;
  flying.append(card.cloneNode(true));
  card.style.visibility = 'hidden';
  page.append(flying);
  return flying;
}
