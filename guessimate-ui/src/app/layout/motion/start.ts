import {cardBackLook} from '../../shared/ui/card-back.directive';
import {copyOf, from, Place, placeOf} from '../../shared/ui/copy';
import {prefersReducedMotion} from '../../shared/ui/looks';

// From Home to the join screen: your card in the fan becomes your card there, and from there it goes to your seat (join-flight.ts).

/** Marked by Home, and by the join screen. */
const FAN = '[data-fan]';
const YOURS = '[data-fan=""]';

const SETTLE = 'cubic-bezier(.2,1.12,.4,1)';
const OUT = 'cubic-bezier(.2,.8,.3,1)';
/** Below this nobody sees it as waiting. */
const PATIENCE = 420;

/** Your card while there's no session yet. Over everything, as the page under it changes meanwhile. */
let waiting: { card: HTMLElement; turning: Animation } | undefined;

/** You start a session, or go forward to one: the card grows where it lies, and the rest goes. */
export function leaveHome(home: HTMLElement): void {
  if (prefersReducedMotion() || waiting) return;
  const yours = placeOf(home.querySelector(YOURS)!);
  const copy = copyOf(home, document.body);
  home.style.visibility = 'hidden';
  const fan = [...copy.querySelectorAll<HTMLElement>(FAN)];
  const middle = (fan.length - 1) / 2;
  fan.forEach((card, i) => {
    if (i === middle) card.style.visibility = 'hidden';
    else card.animate(
      {translate: ['0 0', `${(i - middle) * 46}px 90px`], rotate: ['0deg', `${(i - middle) * 9}deg`], opacity: [1, 0]},
      {duration: 280, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards'}
    );
  });
  copy.querySelectorAll('h1, p, button').forEach(part => part.animate({opacity: [1, 0]}, {duration: 130, easing: 'ease-out', fill: 'forwards'}));
  setTimeout(() => copy.remove(), 300);
  waitWith(yours);
}

/** There's no session after all. */
export function stayHome(home: HTMLElement): void {
  stopWaiting();
  home.style.visibility = '';
}

/** The session is still on its way. Without a card from Home one comes in, unless it's there soon. */
export function waitForSession(): void {
  if (!prefersReducedMotion() && !waiting) waitWith(null);
}

export function stopWaiting(): void {
  waiting?.card.remove();
  waiting = undefined;
}

/** The join screen is there: the card goes to its place, and what belongs to it follows. */
export function arriveAtJoin(join: HTMLElement): void {
  if (prefersReducedMotion()) return;
  const card = join.querySelector<HTMLElement>('[data-card]')!;
  const tilt = getComputedStyle(card).rotate;
  const {card: last, turning} = waiting ?? {};
  const seen = !!last && +getComputedStyle(last).opacity > .05;
  if (seen) {
    const [there, here] = [placeOf(last), placeOf(card)];
    // Halfway over it looks the same from behind
    const angle = 180 * (turning!.effect!.getComputedTiming().progress ?? 0);
    card.animate({
      translate: [from(there, here), '0 0'], rotate: ['0deg', tilt], scale: [`${there.height / card.offsetHeight}`, '1'],
      transform: [`rotateY(${angle > 90 ? angle - 180 : angle}deg)`, 'rotateY(0deg)']
    }, {duration: 420, easing: SETTLE, fill: 'backwards'});
  } else {
    // As the cards on Home are dealt
    card.animate({opacity: [0, 1], translate: ['0 -26px', '0 0'], rotate: ['-9deg', tilt], scale: ['.85', '1']}, {duration: 400, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards'});
  }
  stopWaiting();
  join.querySelector('[data-label]')!.animate({opacity: [0, 1], scale: ['.45 .8', '1 1']}, {duration: 300, delay: seen ? 150 : 120, easing: SETTLE, fill: 'backwards'});
  join.querySelectorAll('[data-follows] button').forEach((part, i) =>
    part.animate({opacity: [0, 1], translate: ['0 14px', '0 0']}, {duration: 280, delay: 160 + i * 12, easing: OUT, fill: 'backwards'}));
}

function waitWith(home: Place | null): void {
  // As big as it is on the join screen
  const [width, height] = innerWidth >= 576 ? [171, 240] : [126, 176];
  const {x, y} = home ?? {x: innerWidth / 2, y: innerHeight * .4};
  const card = document.createElement('div');
  card.inert = true;
  Object.assign(card.style, cardBackLook(localStorage.getItem('cardBack')), {
    position: 'fixed', zIndex: '55', pointerEvents: 'none', width: `${width}px`, height: `${height}px`, left: `${x - width / 2}px`, top: `${y - height / 2}px`
  });
  document.body.append(card);
  if (home) card.animate({scale: [`${home.height / height}`, '1']}, {duration: 360, easing: SETTLE, fill: 'backwards'});
  else card.animate({opacity: [0, 1], scale: ['.8', '1']}, {duration: 260, delay: PATIENCE - 150, easing: OUT, fill: 'backwards'});
  waiting = {
    card,
    turning: card.animate(
      {transform: ['perspective(700px) rotateY(0deg)', 'perspective(700px) rotateY(180deg)']},
      {duration: 700, delay: PATIENCE, iterations: Infinity, easing: 'ease-in-out'}
    )
  };
}
