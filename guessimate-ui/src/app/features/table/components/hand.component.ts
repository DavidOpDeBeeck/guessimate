import {ApplicationRef, Component, DestroyRef, effect, ElementRef, inject, input, signal, untracked} from '@angular/core';
import {prefersReducedMotion} from '../../../shared/ui/looks';
import {airShadow, airTransform, bend, clamp, glide, Pose, touchdown} from '../motion/flight';
import {land} from '../motion/landing';
import {trail} from '../motion/trail';
import {TableStore} from '../table.store';

type Sample = { x: number; y: number; t: number };
type Pressed = { card: string; button: HTMLElement; x: number; y: number };
/** The card between your fingers. `grip`: where on the card they hold it. */
type Held = {
  card: string;
  element: HTMLElement;
  grip: { x: number; y: number };
  x: number;
  y: number;
  tilt: number;
  scale: number;
  samples: Sample[];
  moved: boolean;
  frame: number;
};

/** How far you move before a press is a drag, and how long before it lifts the card anyway. */
const DRAG = 6;
const LONG_PRESS = 300;

const outCubic = (t: number) => 1 - (1 - t) ** 3;
const outQuad = (t: number) => 1 - (1 - t) ** 2;
/** Overshoots a little and settles: a card snapping back into the hand. */
const outBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

/** Your cards. Tap one or throw it at your seat; it lands there face up. Your vote is sent when you let go, and a card that turns out not to count comes back. */
@Component({
  selector: 'app-hand',
  host: {class: 'relative flex h-full items-end justify-center', '[class.away]': 'away()', '[inert]': 'away()'},
  styles: `
    .card { transform: translateY(var(--y)) rotate(var(--r)); transform-origin: 50% 130%; touch-action: none; transition: transform .3s cubic-bezier(.3,1.6,.5,1), opacity .15s, filter .2s; }
    .card:not(:disabled):hover { transform: translateY(calc(var(--y) - 12px)) rotate(var(--r)); }
    .card:not(:disabled):active { transform: translateY(calc(var(--y) - 16px)) rotate(var(--r)) scale(1.04); }
    /* Off the bottom of the table and back, one after the other: down quickly, up with a little bounce */
    .place { transition: transform .45s cubic-bezier(.2,1.25,.4,1), opacity .2s; transition-delay: calc(280ms + var(--i) * 25ms); }
    :host(.away) .place { transform: translateY(calc(var(--hand) * 2.4)); opacity: 0; transition: transform .32s cubic-bezier(.5,0,.75,0), opacity .25s .1s; transition-delay: calc(var(--i) * 22ms); }
    @media (prefers-reduced-motion: reduce) { .card, .place, :host(.away) .place { transition: none; } }
  `,
  template: `
    <div [class]="'flex items-end justify-center pb-[calc(var(--hand)*.32)] transition ' + (table.canPlay() ? '' : 'opacity-45 grayscale')">
      @for (card of table.deck(); track card; let i = $index) {
        @let down = isDown(card);
        <span class="place block shrink-0" [style.--i]="i">
          <button type="button" [disabled]="!table.canPlay()" [attr.data-card]="card"
                  (pointerdown)="press($event, card)" (click)="tap($event, card)" (contextmenu)="$event.preventDefault()"
                  [class]="'card relative mx-[calc(var(--hand)*-.04)] grid aspect-[5/7] w-(--hand) shrink-0 cursor-grab place-items-center rounded-[calc(var(--hand)*.14)] font-bricolage text-[calc(var(--hand)*.42)] font-semibold select-none disabled:cursor-default ' +
                           (down
                             ? 'border-2 border-dashed border-stone-300 bg-transparent text-stone-300 dark:border-stone-700 dark:text-stone-600 '
                             : 'border border-stone-200 bg-white shadow-[0_6px_14px_-8px_rgba(0,0,0,.5)] hover:z-10 dark:border-stone-300 dark:bg-paper-dark dark:text-stone-900 ') +
                           (out().has(card) ? 'opacity-0' : '')"
                  [style.--y]="'calc(var(--hand) * ' + sink(i) + ' + ' + (holding() ? 6 : 0) + 'px)'"
                  [style.--r]="lean(i) * (holding() ? .45 : 1) + 'deg'"
                  [attr.aria-pressed]="down" [attr.aria-label]="(down ? 'Take back ' : 'Throw ') + card"
                  [title]="down ? 'On the table: tap to take it back' : 'Tap it or throw it'">
            <span class="absolute top-[6%] left-[9%] text-[max(9px,calc(var(--hand)*.15))] leading-none" [class.text-stone-400]="!down">{{ card }}</span>
            {{ card }}
          </button>
        </span>
      }
    </div>
  `
})
export class HandComponent {
  /** Your place among the seats, where a thrown card lands. */
  seat = input.required<() => HTMLElement | null>();
  /** What a card out of your hand is drawn in, over the whole table. */
  air = input.required<HTMLElement>();
  away = input(false);

  protected readonly table = inject(TableStore);
  private readonly app = inject(ApplicationRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Cards out of the hand right now: held, flying, or on their way back. */
  protected readonly out = signal<ReadonlySet<string>>(new Set());
  protected readonly holding = signal(false);
  private pressed?: Pressed;
  private longPress = 0;
  private held?: Held;
  /** The click after a drag isn't a tap. */
  private dragged = false;
  private readonly flying = new Set<HTMLElement>();
  private readonly frames = new Set<number>();

  constructor() {
    // The round ended before your vote got there, after the card already lay on the table
    effect(() => {
      const refused = this.table.refused();
      if (!refused) return;
      untracked(() => {
        if (refused.card && !this.out().has(refused.card)) this.flyHome(refused.card);
        this.table.settle();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.stopListening();
      this.frames.forEach(frame => cancelAnimationFrame(frame));
      this.flying.forEach(element => element.remove());
    });
  }

  /** Your card comes back from the table, and so does your vote. */
  takeBack() {
    const card = this.table.myCard();
    if (!card || !this.table.canPlay() || this.out().has(card)) return;
    this.flyHome(card);
    this.table.takeBack();
  }

  protected isDown(card: string) {
    return this.table.canPlay() && this.table.myCard() === card;
  }

  protected lean(i: number) {
    return this.fromMiddle(i) * 4;
  }

  /** How far the outer cards sink, as a share of a card's width. */
  protected sink(i: number) {
    return this.fromMiddle(i) ** 2 * 0.0216;
  }

  private fromMiddle(i: number) {
    return i - (this.table.deck().length - 1) / 2;
  }

  // Pressing and dragging

  protected press(event: PointerEvent, card: string) {
    if (!this.table.canPlay() || event.button || !event.isPrimary || this.isDown(card) || this.out().has(card)) return;
    this.dragged = false;
    this.pressed = {card, button: event.currentTarget as HTMLElement, x: event.clientX, y: event.clientY};
    this.longPress = window.setTimeout(() => this.pressed && !this.held && this.pickUp(this.pressed, event), LONG_PRESS);
    window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.release);
    window.addEventListener('pointercancel', this.cancel);
  }

  private readonly move = (event: PointerEvent) => {
    if (!this.pressed || !event.isPrimary) return;
    const far = Math.hypot(event.clientX - this.pressed.x, event.clientY - this.pressed.y) >= DRAG;
    if (!this.held && !far) return;
    const held = this.held ?? this.pickUp(this.pressed, event);
    held.moved ||= far;
    held.x = event.clientX;
    held.y = event.clientY;
    held.samples.push({x: event.clientX, y: event.clientY, t: event.timeStamp});
    if (held.samples.length > 8) held.samples.shift();
  };

  private pickUp({card, button}: Pressed, at: { clientX: number; clientY: number }): Held {
    clearTimeout(this.longPress);
    const middle = middleOf(button);
    const element = this.cardLike(card, button);
    const grip = {x: at.clientX - middle.x + button.offsetWidth / 2, y: at.clientY - middle.y + button.offsetHeight / 2};
    element.style.transformOrigin = `${grip.x}px ${grip.y}px`;
    const held: Held = {card, element, grip, x: at.clientX, y: at.clientY, tilt: rotationOf(button), scale: 1, samples: [], moved: false, frame: 0};
    this.held = held;
    this.dragged = true;
    this.takeOut(card);
    this.holding.set(true);
    const follow = () => {
      // Held near one corner, a card swings against the way it moves
      held.tilt += (clamp(velocityOf(held.samples).x * 16, -28, 28) - held.tilt) * 0.22;
      held.scale += (1.08 - held.scale) * 0.4;
      element.style.transform = `translate(${held.x - grip.x}px, ${held.y - grip.y}px) rotate(${held.tilt}deg) scale(${held.scale})`;
      held.frame = this.nextFrame(follow);
    };
    follow();
    return held;
  }

  private readonly release = (event: PointerEvent) => {
    if (!event.isPrimary) return;
    const held = this.letGo();
    if (!held) return;
    held.samples.push({x: event.clientX, y: event.clientY, t: event.timeStamp});
    const from = {...middleOf(held.element), rotation: held.tilt, scale: held.scale};
    const seat = this.seat()();
    // Only held for a while, then let go: a long tap
    const thrown = seat && (!held.moved || this.isAimed(event, velocityOf(held.samples), seat));
    if (thrown && this.table.canPlay() && this.table.deck().includes(held.card)) {
      this.throwTo(seat, held.card, held.element, from);
    } else {
      this.springBack(held.card, held.element, from);
    }
  };

  private readonly cancel = (event: PointerEvent) => {
    if (!event.isPrimary) return;
    const held = this.letGo();
    if (held) this.springBack(held.card, held.element, {...middleOf(held.element), rotation: held.tilt, scale: held.scale});
  };

  private letGo() {
    this.stopListening();
    const held = this.held;
    this.pressed = undefined;
    this.held = undefined;
    this.holding.set(false);
    if (held) cancelAnimationFrame(held.frame);
    return held;
  }

  private stopListening() {
    clearTimeout(this.longPress);
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.release);
    window.removeEventListener('pointercancel', this.cancel);
  }

  /** Dropped on your place, or flung up towards it. */
  private isAimed(event: PointerEvent, velocity: { x: number; y: number }, seat: HTMLElement) {
    const rect = seat.getBoundingClientRect();
    const beside = {x: Math.max(rect.left - event.clientX, event.clientX - rect.right), y: Math.max(rect.top - event.clientY, event.clientY - rect.bottom)};
    if (beside.x < 24 && beside.y < 24) return true;
    const speed = Math.hypot(velocity.x, velocity.y);
    if (speed < 0.3) return false;
    // A gentle push up, let go well above the hand
    if (velocity.y < -0.25 && event.clientY < this.host.getBoundingClientRect().top - 40) return true;
    // A flick straight up, wherever your seat is
    if (velocity.y < -0.6 && -velocity.y > Math.abs(velocity.x)) return true;
    const to = {x: rect.left + rect.width / 2 - event.clientX, y: rect.top + rect.height / 2 - event.clientY};
    const towards = (to.x * velocity.x + to.y * velocity.y) / (Math.hypot(to.x, to.y) * speed);
    return towards > 0.72 || (velocity.y < -0.8 && towards > 0.4);
  }

  // Tapping

  protected tap(event: MouseEvent, card: string) {
    if (this.dragged && event.detail > 0) {
      this.dragged = false;
      return;
    }
    if (!this.table.canPlay() || this.out().has(card)) return;
    if (this.isDown(card)) return this.takeBack();
    const seat = this.seat()();
    const button = this.placeOf(card);
    if (!seat || !button) return;
    const element = this.cardLike(card, button);
    const from = {...middleOf(button), rotation: rotationOf(button), scale: 1};
    this.takeOut(card);
    this.throwTo(seat, card, element, {...from, y: from.y - 14, scale: 1.06});
  }

  // Flying

  private throwTo(seat: HTMLElement, card: string, element: HTMLElement, from: Pose) {
    if (prefersReducedMotion()) {
      this.remove(element);
      this.putBack(card);
      this.table.vote(card);
      return;
    }
    const onSeat = this.table.myCard();
    this.table.takeOff();
    this.table.vote(card);
    const flight = glide(from, this.poseOnSeat(seat, element));
    const endTrail = trail(element, this.air(), flight.duration);
    const start = performance.now();
    element.style.transformOrigin = '50% 50%';
    const step = (now: number) => {
      const t = clamp((now - start) / flight.duration, 0, 1);
      const air = flight.at(t);
      if (!this.table.isMyVote(card)) {
        // The round ended first, or you've thrown another
        endTrail();
        this.table.turnedBack();
        this.springBack(card, element, air);
        return;
      }
      if (t < 1) {
        element.style.transform = `translate(${air.x - element.offsetWidth / 2}px, ${air.y - element.offsetHeight / 2}px) ${airTransform(air)}`;
        element.style.filter = airShadow(air.up);
        this.nextFrame(step);
        return;
      }
      // Contact: in this one frame the flying card gives way to the card on your seat, which carries its momentum on
      endTrail();
      if (onSeat && onSeat !== card) this.flyHome(onSeat);
      this.putBack(card);
      this.table.landed(card);
      this.app.tick();
      this.remove(element);
      land(seat, touchdown(flight), start + flight.duration - now, true);
    };
    this.nextFrame(step);
  }

  /** From your seat, face up, into its gap in the hand. */
  private flyHome(card: string) {
    const seat = this.seat()();
    const button = this.placeOf(card);
    if (!seat || !button || prefersReducedMotion()) return;
    const element = this.cardLike(card, button);
    this.takeOut(card);
    this.flyToHand(card, element, this.poseOnSeat(seat, element), button, {duration: 480, bow: {x: 30, y: 40}, easing: outQuad, lift: 0.14});
  }

  private springBack(card: string, element: HTMLElement, from: Pose) {
    const button = this.placeOf(card);
    if (button && !prefersReducedMotion()) {
      this.flyToHand(card, element, from, button, {duration: 420, bow: {x: 0, y: 0}, easing: outBack, lift: 0});
      return;
    }
    this.putBack(card);
    if (button) return this.remove(element);
    // It's not in the deck any more
    const remove = () => this.remove(element);
    element.animate([{opacity: 1}, {opacity: 0}], {duration: 200, fill: 'forwards'}).finished.then(remove, remove);
  }

  private flyToHand(card: string, element: HTMLElement, from: Pose, button: HTMLElement, way: { duration: number; bow: { x: number; y: number }; easing: (t: number) => number; lift: number }) {
    const to = {...middleOf(button), rotation: rotationOf(button)};
    const bow = {x: (from.x + to.x) / 2 + way.bow.x, y: Math.min(from.y, to.y) - way.bow.y};
    const start = performance.now();
    element.style.transformOrigin = '50% 50%';
    const step = (now: number) => {
      const t = clamp((now - start) / way.duration, 0, 1);
      const e = way.easing(t);
      const up = Math.sin(Math.PI * t);
      const x = bend(e, from.x, bow.x, to.x) - element.offsetWidth / 2;
      const y = bend(e, from.y, bow.y, to.y) - element.offsetHeight / 2;
      const rotation = from.rotation + (to.rotation - from.rotation) * outCubic(t);
      const scale = (from.scale + (1 - from.scale) * e) * (1 + way.lift * up);
      element.style.transform = `translate(${x}px, ${y}px) rotate(${rotation}deg) scale(${scale})`;
      element.style.filter = `drop-shadow(0 ${6 + 16 * up}px ${8 + 12 * up}px rgba(0,0,0,${0.18 + 0.12 * up}))`;
      if (t < 1) {
        this.nextFrame(step);
        return;
      }
      this.putBack(card);
      // It stays until the card it becomes is drawn, so there's never a gap
      this.nextFrame(() => this.nextFrame(() => this.remove(element)));
    };
    step(start);
  }

  private takeOut(card: string) {
    this.out.update(out => new Set(out).add(card));
  }

  private putBack(card: string) {
    this.out.update(out => new Set([...out].filter(each => each !== card)));
  }

  /** A card that can fly, as large as the one in your hand. */
  private cardLike(card: string, {offsetWidth: width, offsetHeight: height}: HTMLElement) {
    const element = document.createElement('div');
    element.className = 'absolute top-0 left-0 z-[1] grid place-items-center border border-stone-200 bg-white font-bricolage font-semibold text-stone-900 will-change-transform dark:border-stone-300 dark:bg-paper-dark';
    element.style.cssText = `width:${width}px;height:${height}px;font-size:${width * 0.42}px;border-radius:${width * 0.14}px;filter:drop-shadow(0 10px 12px rgba(0,0,0,.25))`;
    const corner = document.createElement('span');
    corner.className = 'absolute top-[6%] left-[9%] leading-none text-stone-400';
    corner.style.fontSize = `${Math.max(9, width * 0.15)}px`;
    corner.textContent = card;
    element.append(corner, card);
    this.air().appendChild(element);
    this.flying.add(element);
    return element;
  }

  private remove(element: HTMLElement) {
    element.remove();
    this.flying.delete(element);
  }

  private poseOnSeat(seat: HTMLElement, element: HTMLElement): Pose {
    return {...middleOf(seat), rotation: rotationOf(seat), scale: seat.offsetWidth / element.offsetWidth};
  }

  private placeOf(card: string) {
    return [...this.host.querySelectorAll<HTMLElement>('[data-card]')].find(button => button.dataset['card'] === card);
  }

  private nextFrame(run: (now: number) => void) {
    const id = requestAnimationFrame(now => {
      this.frames.delete(id);
      run(now);
    });
    this.frames.add(id);
    return id;
  }
}

function middleOf(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
}

function rotationOf(element: HTMLElement) {
  const {a, b} = new DOMMatrix(getComputedStyle(element).transform);
  return (Math.atan2(b, a) * 180) / Math.PI;
}

/** In px/ms, over the last moments. */
function velocityOf(samples: Sample[]) {
  const last = samples.at(-1);
  const first = samples.find(sample => last && last.t - sample.t < 90);
  if (!last || !first || last.t === first.t) return {x: 0, y: 0};
  return {x: (last.x - first.x) / (last.t - first.t), y: (last.y - first.y) / (last.t - first.t)};
}
