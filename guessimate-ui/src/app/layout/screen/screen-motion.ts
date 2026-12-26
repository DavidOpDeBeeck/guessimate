import {copyOf, from, Place, placeOf} from '../../shared/ui/copy';
import {prefersReducedMotion} from '../../shared/ui/motion';

const opener = (path: string) => document.querySelector<HTMLElement>(`guess-table [data-opens="${path}"]`);
const pile = () => [...document.querySelectorAll<HTMLElement>('guess-table [data-played]')];
const RESULT = '[data-result]';

const SETTLE = 'cubic-bezier(.2,1.12,.4,1)';
const OUT = 'cubic-bezier(.2,.8,.3,1)';
const SMALL = 'scale(.12)';

const outOfSight = () => prefersReducedMotion() || !!document.querySelector('guess-join');

export function cover(screen: HTMLElement): void {
  if (outOfSight()) return;
  screen.animate({opacity: [0, 1]}, {duration: 200, easing: 'ease-out', fill: 'backwards'});
}

export function open(screen: HTMLElement, path: string): void {
  if (outOfSight()) return;
  if (path === 'history' && pile().length) {
    dealOut(screen);
  } else {
    const content = contentOf(screen);
    content.style.transformOrigin = originIn(content, path);
    content.animate({transform: [SMALL, 'none']}, {duration: 340, easing: SETTLE, fill: 'backwards'});
  }
}

export function swap(screen: HTMLElement): void {
  if (prefersReducedMotion()) return;
  fadeAway(copyOf(screen, screen.parentElement!), 130);
}

export function comeIn(screen: HTMLElement): void {
  if (prefersReducedMotion()) return;
  [...contentOf(screen).children].slice(0, -1).forEach(part =>
    part.animate({opacity: [0, 1], translate: ['0 10px', '0 0']}, {duration: 280, easing: OUT, fill: 'backwards'}));
}

export function close(screen: HTMLElement, path: string): void {
  pile().forEach(played => played.style.opacity = '');
  if (prefersReducedMotion()) return;
  const copy = copyOf(screen, screen.parentElement!);
  if (path === 'history' && pile().length) {
    gather(copy);
    fadeAway(copy, 200);
    return;
  }
  const content = contentOf(copy);
  content.style.transformOrigin = originIn(content, path);
  content.animate({transform: ['none', SMALL]}, {duration: 220, easing: 'cubic-bezier(.5,0,.75,.6)', fill: 'forwards'});
  opener(path)?.querySelector('guess-icon')?.animate({scale: [1, 1.22, 1]}, {duration: 300, delay: 170, easing: 'ease-out'});
  fadeAway(copy, 150, 70);
}

const contentOf = (screen: HTMLElement) => screen.firstElementChild as HTMLElement;

function originIn(content: HTMLElement, path: string): string {
  const tapped = opener(path) ?? opener('preferences');
  const {x, y} = placeOf(tapped?.querySelector('guess-icon') ?? tapped ?? content);
  const {left, top} = content.getBoundingClientRect();
  return `${x - left}px ${y - top}px`;
}

const fadeAway = (copy: HTMLElement, duration: number, delay = 0) =>
  void copy.animate({opacity: [1, 0]}, {duration, delay, easing: 'ease-in', fill: 'forwards'}).finished.finally(() => copy.remove());

function pairs(screen: HTMLElement) {
  const results = screen.querySelectorAll<HTMLElement>(RESULT);
  return pile().reverse().flatMap((played, i) => results[i] ? [{played, result: results[i]!}] : []);
}

function onPile(played: HTMLElement, at: Place, width: number) {
  const stands = opener('history')!;
  const size = stands.getBoundingClientRect().width / stands.offsetWidth;
  return {
    translate: from(placeOf(played), at),
    scale: `${played.offsetWidth * size / width}`,
    rotate: `${parseFloat(played.style.getPropertyValue('--lean')) || 0}deg`
  };
}

function dealOut(screen: HTMLElement): void {
  pairs(screen).forEach(({played, result}, i) => {
    const there = onPile(played, placeOf(result), result.offsetWidth);
    const card = copyOf(result, screen.parentElement!);
    upright(card, result);
    card.style.zIndex = `${60 - i}`;
    result.style.visibility = 'hidden';
    played.style.opacity = '0';
    card.animate(
      {translate: [there.translate, '0 0'], scale: [there.scale, '1'], rotate: [there.rotate, card.style.rotate]},
      {duration: 380, delay: i * 45, easing: SETTLE, fill: 'backwards'}
    ).finished.finally(() => {
      card.remove();
      result.style.visibility = '';
    });
  });
  screen.querySelectorAll(RESULT).forEach((result, i) => [...result.parentElement!.children].forEach(part => {
    if (part === result && i < pile().length) return;
    part.animate({opacity: [0, 1], transform: ['translateX(-14px)', 'none']}, {duration: 260, delay: 90 + Math.min(i, 8) * 45, easing: OUT, fill: 'backwards'});
  }));
}

function gather(copy: HTMLElement): void {
  const {top, bottom} = contentOf(copy).getBoundingClientRect();
  pairs(copy).reverse().forEach(({played, result}, i) => {
    const at = placeOf(result);
    if (at.y < top || at.y > bottom) return;
    const card = copyOf(result, copy.parentElement!);
    upright(card, result);
    card.style.zIndex = `${58 + i}`;
    result.style.visibility = 'hidden';
    played.style.opacity = '0';
    const there = onPile(played, at, result.offsetWidth);
    card.animate(
      {translate: ['0 0', there.translate], scale: ['1', there.scale], rotate: [card.style.rotate, there.rotate]},
      {duration: 300, delay: i * 35, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both'}
    ).finished.finally(() => {
      card.remove();
      played.style.opacity = '';
    });
  });
}

function upright(card: HTMLElement, original: HTMLElement): void {
  const {width, height} = original.getBoundingClientRect();
  card.style.left = `${parseFloat(card.style.left) + (width - original.offsetWidth) / 2}px`;
  card.style.top = `${parseFloat(card.style.top) + (height - original.offsetHeight) / 2}px`;
  card.style.width = `${original.offsetWidth}px`;
  card.style.height = `${original.offsetHeight}px`;
}
