import {ApplicationRef, Component, DestroyRef, effect, ElementRef, inject, input, signal, untracked} from '@angular/core';
import {cardBackLook} from '../../../shared/ui/card-back.directive';
import {prefersReducedMotion} from '../../../shared/ui/looks';
import {Trick} from '../../session/models/session.model';
import {isVoteFor} from '../../session/models/votes';
import {SessionStore} from '../../session/services/session.store';
import {TableSounds} from '../../sounds/services/table-sounds';
import {TabletopAnimations} from '../../tabletops/services/tabletop-animations';
import {Air, airShadow, airTransform, bend, clamp, flightOf, isTurnedOver, Point, Pose, RUSH, touchdown} from '../motion/flight';
import {DRAG, Gesture, isFree, LONG_PRESS, Sample, trickOf, velocityOf} from '../motion/gesture';
import {land} from '../motion/landing';
import {Leave, leaveOf} from '../motion/leave';
import {trail} from '../motion/trail';
import {TableStore} from '../table.store';

type Pressed = { card: string; button: HTMLElement } & Sample;
type Held = {
  card: string;
  element: HTMLElement;
  grip: { x: number; y: number };
  x: number;
  y: number;
  tilt: number;
  scale: number;
  samples: Sample[];
  path: Sample[];
  still: Sample;
  charged: number;
  charge: number;
  dip: number;
  twin?: HTMLElement;
  moved: boolean;
  frame: number;
};

const CHARGE = 550;
const CHARGED = 450;
const LONGEST_PATH = 600;

const outCubic = (t: number) => 1 - (1 - t) ** 3;
const outQuad = (t: number) => 1 - (1 - t) ** 2;
const outBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

@Component({
  selector: 'app-hand',
  host: {
    class: 'relative flex h-full items-end justify-center',
    '[class.away]': 'away()',
    '[inert]': 'away()',
    '(pointerover)': 'pointAt($event)',
    '(pointermove)': 'pointAt($event)',
    '(pointerup)': 'liftPointer($event)',
    '(pointercancel)': 'pointed.set(null)',
    '(pointerleave)': 'pointed.set(null)',
  },
  styles: `
    .card { transform: translateY(var(--y)) rotate(var(--r)); transform-origin: 50% 130%; touch-action: none; transition: transform .3s cubic-bezier(.3,1.6,.5,1), filter .2s; }
    .pointed { z-index: 10; transform: translateY(calc(var(--y) - 3px)) rotate(var(--r)) scale(1.09); box-shadow: 0 12px 22px -10px rgba(0,0,0,.55); }
    .pointed::after { content: ''; position: absolute; inset: 98% 0 auto; height: 22px; }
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
                  [class.pointed]="isPointed(card)"
                  [class]="'card relative mx-[calc(var(--hand)*-.04)] grid aspect-[5/7] w-(--hand) shrink-0 cursor-grab place-items-center rounded-[calc(var(--hand)*.14)] font-bricolage text-[calc(var(--hand)*.42)] font-semibold disabled:cursor-default ' +
                           (down || homing().has(card)
                             ? 'border-2 border-dashed border-on-table-line bg-transparent text-on-table-faint '
                             : 'border border-stone-200 bg-white shadow-[0_6px_14px_-8px_rgba(0,0,0,.5)] dark:border-stone-300 dark:bg-paper-dark dark:text-stone-900 ') +
                           (out().has(card) && !homing().has(card) ? 'opacity-0' : '')"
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
  seat = input.required<() => HTMLElement | null>();
  air = input.required<HTMLElement>();
  away = input(false);

  protected readonly table = inject(TableStore);
  private readonly session = inject(SessionStore);
  private readonly tabletopAnimations = inject(TabletopAnimations);
  private readonly sounds = inject(TableSounds);
  private readonly app = inject(ApplicationRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly out = signal<ReadonlySet<string>>(new Set());
  protected readonly homing = signal<ReadonlySet<string>>(new Set());
  protected readonly holding = signal(false);
  protected readonly pointed = signal<string | null>(null);
  private pressed?: Pressed;
  private longPress = 0;
  private held?: Held;
  private dragged = false;
  private readonly gone = signal<string | null>(null);
  private inAir = 0;
  private leaving?: { card: string; element: HTMLElement; air: Air; stop: () => void };
  private readonly flying = new Set<HTMLElement>();
  private readonly frames = new Set<number>();

  constructor() {
    effect(() => {
      const refused = this.table.refused();
      if (!refused) return;
      untracked(() => {
        if (refused.type === 'VOTED' && !this.out().has(refused.estimate)) this.flyHome(refused.estimate);
        this.table.settle();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.stopListening();
      this.frames.forEach(frame => cancelAnimationFrame(frame));
      this.flying.forEach(element => element.remove());
    });
  }

  takeBack() {
    const vote = this.table.myVote();
    if (vote.type === 'NOT_VOTED' || !this.table.canPlay()) return;
    const card = vote.estimate;
    if (this.out().has(card) && this.gone() !== card) return;
    if (this.gone() !== card) {
      this.sounds.cardTakenBack();
      this.flyHome(card);
    }
    this.table.takeBack();
  }

  protected isDown(card: string) {
    return this.table.canPlay() && isVoteFor(this.table.myVote(), card) && this.gone() !== card;
  }

  protected pointAt({pointerType, target}: PointerEvent) {
    const button = pointerType === 'touch' ? null : (target as HTMLElement).closest<HTMLElement>('[data-card]');
    this.pointed.set(button?.dataset['card'] ?? null);
  }

  protected liftPointer({pointerType}: PointerEvent) {
    if (pointerType !== 'mouse') this.pointed.set(null);
  }

  protected isPointed(card: string) {
    return this.pointed() === card && this.table.canPlay() && !this.holding() && !this.isDown(card) && !this.out().has(card);
  }

  protected lean(i: number) {
    return this.fromMiddle(i) * 4;
  }

  protected sink(i: number) {
    return this.fromMiddle(i) ** 2 * 0.0216;
  }

  private fromMiddle(i: number) {
    return i - (this.table.deck().length - 1) / 2;
  }

  protected press(event: PointerEvent, card: string) {
    if (event.button || !event.isPrimary) return;
    this.dragged = false;
    if (!this.table.canPlay() || this.isDown(card) || this.out().has(card)) return;
    this.pressed = {card, button: event.currentTarget as HTMLElement, x: event.clientX, y: event.clientY, t: event.timeStamp};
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
    const point = {x: event.clientX, y: event.clientY, t: event.timeStamp};
    if (Math.hypot(point.x - held.still.x, point.y - held.still.y) > 12) {
      if (point.t - held.still.t >= CHARGE) held.charged = point.t;
      held.still = point;
    }
    held.samples.push(point);
    if (held.samples.length > 8) held.samples.shift();
    if (held.path.length < LONGEST_PATH) held.path.push(point);
  };

  private pickUp({card, button, x, y, t}: Pressed, at: { clientX: number; clientY: number }): Held {
    clearTimeout(this.longPress);
    const middle = middleOf(button);
    const element = this.cardLike(card, button);
    const grip = {x: at.clientX - middle.x + button.offsetWidth / 2, y: at.clientY - middle.y + button.offsetHeight / 2};
    element.style.transformOrigin = `${grip.x}px ${grip.y}px`;
    const held: Held = {card, element, grip, x: at.clientX, y: at.clientY, tilt: rotationOf(button), scale: scaleOf(button), samples: [], path: [{x, y, t}], still: {x, y, t}, charged: 0, charge: 0, dip: clamp(button.offsetHeight * 0.4, 26, 44), moved: false, frame: 0};
    this.held = held;
    this.dragged = true;
    this.takeOut(card);
    this.holding.set(true);
    const calm = prefersReducedMotion() || !this.table.trickThrows();
    const follow = () => {
      held.tilt += (clamp(velocityOf(held.samples).x * 16, -28, 28) - held.tilt) * 0.22;
      const now = performance.now();
      const ready = isCharged(held, now) ? 1 : clamp((now - held.still.t - 200) / (CHARGE - 200), 0, 1);
      held.charge += ((calm ? 0 : ready) - held.charge) * 0.3;
      const wentUp = held.path.some(point => held.path[0]!.y - point.y > held.dip);
      const pulled = calm || wentUp ? 0 : clamp((held.y - held.path[0]!.y) / held.dip, 0, 1);
      held.scale += (1.08 + 0.05 * held.charge - held.scale) * 0.4;
      const turn = held.tilt + held.charge * Math.sin(now * 0.075) * 2;
      const pose = `rotate(${turn}deg) scale(${held.scale * (1 - 0.05 * pulled)}, ${held.scale * (1 + 0.1 * pulled)})`;
      element.style.transform = `translate(${held.x - grip.x}px, ${held.y - grip.y}px) ${pose}`;
      if (!calm) this.showTwin(held, pose);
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
    held.path.push(held.samples.at(-1)!);
    const from = {...middleOf(held.element), rotation: held.tilt, scale: held.scale};
    const seat = this.seat()();
    if (seat && this.table.canPlay() && this.table.deck().includes(held.card)) {
      if (!held.moved) return this.throwTo(seat, held.card, held.element, from);
      const gesture = this.gestureOf(event, held, seat);
      const trick = this.table.trickThrows() ? trickOf(gesture) : 'GLIDE';
      if (isFree(trick) || this.isAimed(event, gesture)) return this.throwTo(seat, held.card, held.element, from, trick, gesture);
    }
    this.springBack(held.card, held.element, from);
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
    if (held) {
      cancelAnimationFrame(held.frame);
      this.frames.delete(held.frame);
      held.twin?.remove();
    }
    return held;
  }

  private stopListening() {
    clearTimeout(this.longPress);
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.release);
    window.removeEventListener('pointercancel', this.cancel);
  }

  private showTwin(held: Held, pose: string) {
    const {left, right} = this.air().getBoundingClientRect();
    const width = held.element.offsetWidth;
    const middle = held.x - held.grip.x + width / 2;
    const beyond = middle - width < left ? 1 : middle + width > right ? -1 : 0;
    if (!beyond) {
      held.twin?.remove();
      held.twin = undefined;
      return;
    }
    held.twin ??= this.air().appendChild(held.element.cloneNode(true) as HTMLElement);
    held.twin.style.transform = `translate(${held.x - held.grip.x + beyond * (right - left)}px, ${held.y - held.grip.y}px) ${pose}`;
  }

  private gestureOf(event: PointerEvent, held: Held, seat: HTMLElement): Gesture {
    const {left, right} = this.air().getBoundingClientRect();
    const at = middleOf(seat);
    const toSeat = {x: at.x - event.clientX, y: at.y - event.clientY};
    const rim = clamp(held.element.offsetWidth * 0.35, 28, 40);
    return {
      velocity: velocityOf(held.samples),
      path: held.path,
      toSeat,
      seatSide: Math.abs(toSeat.x) >= 40 ? Math.sign(toSeat.x) : Math.sign(at.x - (left + right) / 2) || 1,
      over: isOver(event, seat),
      edge: event.clientX < left + rim ? -1 : event.clientX > right - rim ? 1 : 0,
      dip: held.dip,
      charged: isCharged(held, performance.now()),
    };
  }

  private isAimed(event: PointerEvent, {velocity, toSeat, over}: Gesture) {
    if (over) return true;
    const speed = Math.hypot(velocity.x, velocity.y);
    if (speed < 0.3) return false;
    if (velocity.y < -0.25 && event.clientY < this.host.getBoundingClientRect().top - 40) return true;
    if (velocity.y < -0.6 && -velocity.y > Math.abs(velocity.x)) return true;
    const towards = (toSeat.x * velocity.x + toSeat.y * velocity.y) / (Math.hypot(toSeat.x, toSeat.y) * speed);
    return towards > 0.72 || (velocity.y < -0.8 && towards > 0.4);
  }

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
    const from = {...middleOf(button), rotation: rotationOf(button), scale: scaleOf(button)};
    this.takeOut(card);
    this.throwTo(seat, card, element, from);
  }

  private throwTo(seat: HTMLElement, card: string, element: HTMLElement, from: Pose, trick: Trick = 'GLIDE', gesture?: Gesture) {
    if (prefersReducedMotion()) {
      this.remove(element);
      this.putBack(card);
      this.table.vote(card, trick);
      this.sounds.myCardLanded(seat, trick);
      return;
    }
    const mine = this.table.myVote();
    const onSeat = mine.type === 'NOT_VOTED' || mine.estimate === card || mine.estimate === this.gone() ? undefined : mine.estimate;
    this.inAir++;
    this.table.takeOff();
    this.table.vote(card, trick);
    const {offsetWidth: width, offsetHeight: height} = element;
    const onTable = this.poseOnSeat(seat, element);
    const flight = flightOf({
      trick,
      from,
      to: onTable,
      width,
      height,
      side: ((trick === 'WARP' ? gesture?.edge : gesture?.velocity.x) ?? 1) < 0 ? -1 : 1,
      launch: gesture ? directionOf(gesture.velocity) : {x: 0, y: -1},
      walls: this.air().getBoundingClientRect(),
    });
    const place = onSeat ? this.placeOf(onSeat) : undefined;
    const leave = place && leaveOf({from: onTable, to: this.poseInHand(place), thrownFrom: from, height: seat.offsetHeight});
    let left = false;
    const makeWay = () => {
      if (left || !onSeat || !place || !leave || !this.table.isMyVote(card)) return;
      left = true;
      this.sendHome(onSeat, seat, place, leave);
    };
    drawAs(element, seat);
    const size = width / element.offsetWidth;
    const twin = flight.twin && this.air().appendChild(element.cloneNode(true) as HTMLElement);
    if (twin) this.flying.add(twin);
    element.style.transformOrigin = '50% 50%';
    if (trick === 'DROP') element.style.willChange = 'auto';
    const back = element.querySelector<HTMLElement>('[data-back]')!;
    const show = (it: HTMLElement, air: Air) => it.style.transform = airOf(it, air, size);
    show(element, flight.at(0));
    const endTrail = trail(element, this.air(), flight.duration, trick, width);
    const endSound = this.sounds.myCardFlies(from.x, seat, flight.duration);

    let course = {from: 0, since: performance.now(), duration: flight.duration};
    const step = (now: number) => {
      const reached = () => course.from + (1 - course.from) * clamp((now - course.since) / course.duration, 0, 1);
      if (this.table.cutShort() && course.since + course.duration - now > RUSH) {
        course = {from: reached(), since: now, duration: RUSH};
        endTrail();
      }
      const t = reached();
      const air = flight.at(t);
      if (leave && course.since + course.duration - now <= leave.before) makeWay();
      if (!this.table.isMyVote(card)) {
        endTrail();
        endSound();
        if (twin) this.remove(twin);
        this.inAir--;
        this.comeBack(seat);
        this.table.turnedBack();
        this.springBack(card, element, air, outCubic);
        return;
      }
      if (t < 1) {
        show(element, air);
        if (twin) {
          twin.style.transformOrigin = '50% 50%';
          show(twin, flight.twin!(t));
        }
        element.style.filter = airShadow(air.up);
        back.style.opacity = isTurnedOver(air) ? '1' : '0';
        this.nextFrame(step);
        return;
      }
      endTrail();
      endSound();
      this.inAir--;
      makeWay();
      this.putBack(card);
      this.table.landed(card);
      this.sounds.myCardLanded(seat, trick);
      this.showSeat(seat);
      this.app.tick();
      this.remove(element);
      if (twin) this.remove(twin);
      land(seat, trick, touchdown(flight), course.since + course.duration - now, true);
      this.tabletopAnimations.cardLanded(seat);
    };
    this.nextFrame(step);
  }

  private sendHome(card: string, seat: HTMLElement, button: HTMLElement, leave: Leave) {
    const felt = this.host.closest<HTMLElement>('[data-felt]')!;
    const element = this.cardLike(card, seat, felt);
    const size = button.offsetWidth / seat.offsetWidth;
    element.style.zIndex = '19';
    element.style.filter = 'none';
    element.style.boxShadow = '0 6px 14px -4px rgba(40,20,10,.4)';
    element.style.transformOrigin = '50% 50%';
    this.takeOut(card, true);
    this.gone.set(card);
    seat.classList.add('vacant');
    const start = performance.now();
    let stopped = false;
    const leaving = this.leaving = {card, element, air: leave.at(0, this.poseInHand(button)), stop: () => { stopped = true; this.remove(element); }};
    const step = (now: number) => {
      if (stopped) return;
      const t = clamp((now - start) / leave.duration, 0, 1);
      const {left, top} = felt.getBoundingClientRect();
      const air = leaving.air = leave.at(t, this.poseInHand(button));
      element.style.transform = airOf(element, {...air, x: air.x - left, y: air.y - top}, size);
      if (t < 1) return void this.nextFrame(step);
      if (this.leaving === leaving) this.leaving = undefined;
      this.putBack(card);
      this.nextFrame(() => this.nextFrame(() => this.remove(element)));
    };
    step(start);
  }

  private comeBack(seat: HTMLElement) {
    const card = this.gone();
    if (!card || this.inAir) return;
    const button = this.placeOf(card);
    if (!this.table.isMyVote(card) || !button) return this.showSeat(seat);
    const leaving = this.leaving?.card === card ? this.leaving : undefined;
    const from: Pose = leaving?.air ?? this.poseInHand(button);
    leaving?.stop();
    const element = this.cardLike(card, seat);
    element.style.transformOrigin = '50% 50%';
    const size = button.offsetWidth / seat.offsetWidth;
    const to = this.poseOnSeat(seat, button);
    this.takeOut(card);
    this.table.arriving()(RUSH);
    const start = performance.now();
    const step = (now: number) => {
      const e = outCubic(clamp((now - start) / RUSH, 0, 1));
      const mix = (a: number, b: number) => a + (b - a) * e;
      element.style.transform = airOf(element, {x: mix(from.x, to.x), y: mix(from.y, to.y), rotation: mix(from.rotation, to.rotation), scale: mix(from.scale, to.scale), up: 0}, size);
      if (e < 1) return void this.nextFrame(step);
      this.putBack(card);
      this.showSeat(seat);
      this.remove(element);
    };
    step(start);
  }

  private showSeat(seat: HTMLElement) {
    this.gone.set(null);
    seat.classList.remove('vacant');
  }

  private flyHome(card: string) {
    const seat = this.seat()();
    const button = this.placeOf(card);
    if (!seat || !button || prefersReducedMotion()) return;
    const element = this.cardLike(card, seat);
    this.takeOut(card, true);
    this.flyToHand(card, element, this.poseOnSeat(seat, button), button, {duration: 480, bow: {x: 30, y: 40}, easing: outQuad, lift: 0.14});
  }

  private springBack(card: string, element: HTMLElement, from: Pose & Partial<Air>, easing = outBack) {
    const button = this.placeOf(card);
    if (button && !prefersReducedMotion()) {
      this.flyToHand(card, element, from, button, {duration: 420, bow: {x: 0, y: 0}, easing, lift: 0});
      return;
    }
    this.putBack(card);
    if (button) return this.remove(element);
    const remove = () => this.remove(element);
    element.animate([{opacity: 1}, {opacity: 0}], {duration: 200, fill: 'forwards'}).finished.then(remove, remove);
  }

  private flyToHand(card: string, element: HTMLElement, from: Pose & Partial<Air>, button: HTMLElement, way: { duration: number; bow: { x: number; y: number }; easing: (t: number) => number; lift: number }) {
    const back = element.querySelector<HTMLElement>('[data-back]')!;
    const rotation = nearest(from.rotation, rotationOf(button));
    const rx = nearest(from.rx ?? 0, 0);
    const ry = nearest(from.ry ?? 0, 0);
    const size = button.offsetWidth / element.offsetWidth;
    const start = performance.now();
    element.style.transformOrigin = '50% 50%';
    const step = (now: number) => {
      const t = clamp((now - start) / way.duration, 0, 1);
      const e = way.easing(t);
      const up = Math.sin(Math.PI * t);
      const to = middleOf(button);
      const straight = outCubic(t);
      const turn = (from: number, to: number) => from + (to - from) * straight;
      const air: Air = {
        x: bend(e, from.x, (from.x + to.x) / 2 + way.bow.x, to.x),
        y: bend(e, from.y, Math.min(from.y, to.y) - way.bow.y, to.y),
        rotation: turn(rotation, rotationOf(button)),
        scale: (from.scale + (1 - from.scale) * e) * (1 + way.lift * up),
        rx: turn(rx, 0),
        ry: turn(ry, 0),
        sx: turn(from.sx ?? 1, 1),
        sy: turn(from.sy ?? 1, 1),
        up,
      };
      element.style.transform = airOf(element, air, size);
      back.style.opacity = isTurnedOver(air) ? '1' : '0';
      element.style.filter = `drop-shadow(0 ${6 + 16 * up}px ${8 + 12 * up}px rgba(0,0,0,${0.18 + 0.12 * up}))`;
      if (t < 1) {
        this.nextFrame(step);
        return;
      }
      this.putBack(card);
      this.nextFrame(() => this.nextFrame(() => this.remove(element)));
    };
    step(start);
  }

  private takeOut(card: string, fromSeat = false) {
    if (fromSeat) this.homing.update(homing => new Set(homing).add(card));
    this.out.update(out => new Set(out).add(card));
  }

  private putBack(card: string) {
    if (this.homing().has(card)) this.homing.update(homing => new Set([...homing].filter(each => each !== card)));
    this.out.update(out => new Set([...out].filter(each => each !== card)));
  }

  private cardLike(card: string, like: HTMLElement, layer = this.air()) {
    const element = document.createElement('div');
    element.className = 'absolute top-0 left-0 z-[1] grid place-items-center border border-stone-200 bg-white font-bricolage font-semibold text-stone-900 will-change-transform dark:border-stone-300 dark:bg-paper-dark';
    element.style.filter = 'drop-shadow(0 10px 12px rgba(0,0,0,.25))';
    const corner = document.createElement('span');
    corner.className = 'absolute top-[6%] left-[9%] leading-none text-stone-400';
    corner.dataset['corner'] = '';
    corner.textContent = card;
    const back = document.createElement('div');
    back.dataset['back'] = '';
    Object.assign(back.style, {...cardBackLook(this.session.cardBack()), position: 'absolute', inset: '-1px', opacity: '0'});
    element.append(corner, card, back);
    drawAs(element, like);
    layer.appendChild(element);
    this.flying.add(element);
    return element;
  }

  private remove(element: HTMLElement) {
    element.remove();
    this.flying.delete(element);
  }

  private poseOnSeat(seat: HTMLElement, inHand: HTMLElement): Pose {
    return {...middleOf(seat), rotation: rotationOf(seat), scale: seat.offsetWidth / inHand.offsetWidth};
  }

  private poseInHand(button: HTMLElement): Pose {
    return {...middleOf(button), rotation: rotationOf(button), scale: 1};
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

function drawAs(element: HTMLElement, {offsetWidth: width, offsetHeight: height}: HTMLElement) {
  Object.assign(element.style, {width: `${width}px`, height: `${height}px`, fontSize: `${width * 0.42}px`, borderRadius: `${width * 0.14}px`});
  element.querySelector<HTMLElement>('[data-corner]')!.style.fontSize = `${Math.max(9, width * 0.15)}px`;
}

const airOf = ({offsetWidth: width, offsetHeight: height}: HTMLElement, air: Air, size: number) =>
  `translate(${air.x - width / 2}px, ${air.y - height / 2}px) ${airTransform({...air, scale: air.scale * size})}`;

function middleOf(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
}

const nearest = (degrees: number, to: number) => degrees - 360 * Math.round((degrees - to) / 360);

function scaleOf(element: HTMLElement) {
  const {a, b} = new DOMMatrix(getComputedStyle(element).transform);
  return Math.hypot(a, b);
}

function rotationOf(element: HTMLElement) {
  const {a, b} = new DOMMatrix(getComputedStyle(element).transform);
  return (Math.atan2(b, a) * 180) / Math.PI;
}

function isOver({clientX: x, clientY: y}: PointerEvent, element: HTMLElement) {
  const {left, right, top, bottom} = element.getBoundingClientRect();
  return Math.max(left - x, x - right) < 24 && Math.max(top - y, y - bottom) < 24;
}

const isCharged = ({charged}: Held, now: number) => charged > 0 && now - charged < CHARGED;

function directionOf({x, y}: Point): Point {
  const far = Math.hypot(x, y) || 1;
  return {x: x / far, y: y / far};
}
