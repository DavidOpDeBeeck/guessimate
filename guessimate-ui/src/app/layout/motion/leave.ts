import {copyOf, from, Place, placeOf} from '../../shared/ui/copy';
import {prefersReducedMotion} from '../../shared/ui/looks';

// From a session to Home: the cards of your hand become the fan there.

/** The session as you left it, until Home is there. */
let left: HTMLElement | undefined;

/** You tap the logo, or go back in the browser. */
export function leaveSession(session: HTMLElement): void {
  if (prefersReducedMotion()) return;
  left?.remove();
  left = copyOf(session, document.body);
}

/** Home is there. If you came straight from the table its things go, and your cards come along. */
export function arriveHome(home: HTMLElement): void {
  const session = left;
  left = undefined;
  if (!session) return;
  const table = session.querySelector<HTMLElement>('app-table');
  // Something else covers it, such as the join screen
  const covered = !table || table.inert;
  session.animate({opacity: [1, 0]}, {duration: covered ? 200 : 240, delay: covered ? 0 : 90, easing: 'ease-in-out', fill: 'both'}).finished.finally(() => session.remove());
  if (!covered) takeCards(table, home);
}

function takeCards(table: HTMLElement, home: HTMLElement): void {
  const hand = new Map([...table.querySelectorAll<HTMLElement>('app-hand:not(.away) [data-card]')].map(card => [card.dataset['card']!, card]));
  const deck = placeOf(table.querySelector('app-deck')!);

  home.querySelectorAll<HTMLElement>('[data-fan]').forEach((card, i) => {
    const own = hand.get(card.dataset['fan']!);
    hand.delete(card.dataset['fan']!);
    const lean = own ? parseFloat(own.style.getPropertyValue('--r')) || 0 : 0;
    // Without that card, or a hand, it comes from the deck
    comeIn(card, own ? placeOf(own) : deck, own ? own.offsetWidth / card.offsetWidth : .8, lean, !own, 40 + i * 30);
    if (own) own.style.visibility = 'hidden';
  });
  home.querySelectorAll('h1, p, button').forEach((part, i) =>
    part.animate({opacity: [0, 1], translate: ['0 12px', '0 0']}, {duration: 280, delay: 260 + i * 40, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards'}));

  const go = (which: string | HTMLElement, transform: string, duration: number) =>
    (typeof which === 'string' ? table.querySelector(which) : which)
      ?.animate([{}, {transform, opacity: 0}], {duration, easing: 'cubic-bezier(.45,0,.7,.6)', fill: 'forwards'});
  go('header', 'translateY(-110%)', 260);
  go('app-field', 'scale(.9)', 220);
  go('app-history-pile', 'translateY(60px)', 200);
  go('app-sticker-sheet', 'translateY(60px)', 200);
  go('app-deck', 'none', 80);
  hand.forEach(card => go(card.parentElement!, 'translateY(120%)', 240));
}

/** Over the table that's still going, so it's a copy that flies. */
function comeIn(card: HTMLElement, there: Place, size: number, lean: number, appears: boolean, delay: number): void {
  card.style.animation = 'none';
  const here = placeOf(card);
  const [width, height] = [card.offsetWidth, card.offsetHeight];
  const own = parseFloat(card.style.getPropertyValue('--lean')) || 0;
  const flying = copyOf(card, document.body);
  flying.style.cssText += `;z-index:56;margin:0;left:${here.x - width / 2}px;top:${here.y - height / 2}px;width:${width}px;height:${height}px;transform:rotate(${own}deg)`;
  card.style.visibility = 'hidden';
  flying.animate(
    {translate: [from(there, here), '0 0'], rotate: [`${lean - own}deg`, '0deg'], scale: [`${size}`, '1'], opacity: appears ? [0, 1, 1] : [1, 1]},
    {duration: 460, delay, easing: 'cubic-bezier(.2,1.12,.4,1)', fill: 'backwards'}
  ).finished.finally(() => {
    flying.remove();
    card.style.visibility = '';
  });
}
