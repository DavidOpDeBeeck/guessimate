import {afterNextRender, DestroyRef, effect, EnvironmentInjector, inject, Injectable, signal, untracked} from '@angular/core';
import {prefersReducedMotion} from '../../../shared/ui/motion';
import {Emoji} from '../../session/models/session.model';
import {stickerDrawing} from '../../stickers/drawing';
import {clamp} from '../motion/flight';
import {DRAG, LONG_PRESS, Sample, velocityOf} from '../motion/gesture';
import {Launch} from './flights';
import {StickersStore} from './stickers.store';

export type Dropped = Launch & { type: Emoji; fromCard: boolean; to: { x: number; y: number } };
export type Board = {
  size(): number;
  isOver(at: { x: number; y: number }): boolean;
  grab(type: Emoji): void;
  drop(dropped: Dropped): void;
  tap(dropped: Dropped): void;
  giveBack(dropped: Dropped): void;
};

type Where = 'sheet' | 'gap' | 'card';
type Pressed = { type: Emoji; where: Where; source: HTMLElement; touch: boolean; far: boolean } & Sample;
type Held = {
  element: HTMLElement;
  art: HTMLElement;
  size: number;
  x: number;
  y: number;
  turn: number;
  scale: number;
  to: { x: number; y: number };
  samples: Sample[];
  frame: number;
};

const ABOVE = 46;

@Injectable()
export class StickerDrag {
  private readonly stickers = inject(StickersStore);
  private readonly injector = inject(EnvironmentInjector);

  board: Board | null = null;
  readonly held = signal<{ type: Emoji; fromCard: boolean } | null>(null);
  readonly over = signal(false);

  private pressed?: Pressed;
  private longPress = 0;
  private hand?: Held;
  private handled = false;

  constructor() {
    effect(() => {
      const held = this.held();
      if (held && (!this.stickers.canReact() || (held.fromCard && !this.stickers.isMine(held.type)))) untracked(() => this.letGo());
    });
    inject(DestroyRef).onDestroy(() => this.letGo());
  }

  press(event: PointerEvent, type: Emoji, where: Where) {
    if (!this.stickers.canReact() || event.button || !event.isPrimary || this.hand) return;
    this.handled = false;
    const source = event.currentTarget as HTMLElement;
    this.pressed = {type, where, source, touch: event.pointerType !== 'mouse', far: false, x: event.clientX, y: event.clientY, t: event.timeStamp};
    source.setPointerCapture(event.pointerId);
    if (where === 'sheet') this.longPress = window.setTimeout(() => this.pressed && !this.hand && this.pickUp(this.pressed), LONG_PRESS);
    window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.release);
    window.addEventListener('pointercancel', this.cancel);
  }

  isTap(event: MouseEvent) {
    return !this.handled || event.detail === 0;
  }

  private readonly move = (event: PointerEvent) => {
    if (!this.pressed || !event.isPrimary) return;
    this.pressed.far ||= Math.hypot(event.clientX - this.pressed.x, event.clientY - this.pressed.y) >= DRAG;
    if (this.pressed.where === 'gap' || (!this.hand && !this.pressed.far)) return;
    const hand = this.hand ?? this.pickUp(this.pressed);
    if (!hand) return;
    this.follow(hand, event);
  };

  private follow(hand: Held, event: PointerEvent) {
    hand.to = this.placeOf(hand, event);
    hand.samples.push({x: event.clientX, y: event.clientY, t: event.timeStamp});
    if (hand.samples.length > 8) hand.samples.shift();
  }

  private placeOf({element}: Held, {clientX, clientY}: { clientX: number; clientY: number }) {
    const {left, top} = element.parentElement!.getBoundingClientRect();
    return {x: clientX - left, y: clientY - top - (this.pressed!.touch ? ABOVE : 0)};
  }

  private pickUp({type, where, source, x, y, t}: Pressed): Held | null {
    clearTimeout(this.longPress);
    const air = source.closest('guess-table')?.querySelector('[data-air]');
    const art = source.querySelector<HTMLElement>('guess-emote');
    const drawing = stickerDrawing(type);
    if (!air || !art || !drawing) return null;
    this.board?.grab(type);
    const size = art.offsetWidth;
    const box = art.getBoundingClientRect();
    const around = air.getBoundingClientRect();
    const element = document.createElement('span');
    element.style.cssText = `position:absolute;left:${-size / 2}px;top:${-size / 2}px;width:${size}px;height:${size}px;will-change:transform`;
    const held = document.createElement('span');
    held.style.cssText = 'display:block;width:100%;height:100%';
    held.append(drawing);
    element.append(held);
    air.appendChild(element);
    const hand: Held = {
      element, size, art: held,
      x: box.left + box.width / 2 - around.left, y: box.top + box.height / 2 - around.top,
      turn: -7, scale: 1, to: {x: 0, y: 0}, samples: [{x, y, t}], frame: 0,
    };
    hand.to = this.placeOf(hand, {clientX: x, clientY: y});
    this.hand = hand;
    this.held.set({type, fromCard: where === 'card'});
    let last = performance.now();
    const step = (now: number) => {
      this.draw(hand, Math.min(50, now - last));
      last = now;
      hand.frame = requestAnimationFrame(step);
    };
    step(last);
    return hand;
  }

  private draw(hand: Held, ms: number) {
    const calm = prefersReducedMotion();
    const near = (rate: number) => (calm ? 1 : 1 - Math.exp(-ms / rate));
    const dx = (hand.to.x - hand.x) * near(28);
    const dy = (hand.to.y - hand.y) * near(28);
    hand.x += dx;
    hand.y += dy;
    this.over.set(!!this.board?.isOver(hand.to));
    hand.turn += ((calm ? 0 : clamp(dx * 1.6, -24, 24)) - 7 - hand.turn) * near(70);
    hand.scale += ((this.over() ? this.board!.size() / hand.size * 1.18 : 1.25) - hand.scale) * near(60);
    hand.element.style.transform = `translate(${hand.x.toFixed(1)}px, ${hand.y.toFixed(1)}px)`;
    hand.art.style.transform = `rotate(${hand.turn.toFixed(1)}deg) scale(${hand.scale.toFixed(3)})`;
  }

  private readonly release = (event: PointerEvent) => {
    if (!event.isPrimary) return;
    if (this.hand) this.follow(this.hand, event);
    const pressed = this.pressed;
    const dropped = this.letGo();
    if (dropped && pressed?.far) this.board?.drop(dropped);
    else if (dropped) this.board?.tap(dropped);
    else if (pressed?.touch && !pressed.far) pressed.source.click();
    else return;
    this.handled = true;
    setTimeout(() => this.handled = false, 50);
  };

  private readonly cancel = (event: PointerEvent) => {
    if (!event.isPrimary) return;
    const dropped = this.letGo();
    if (dropped) this.board?.giveBack(dropped);
  };

  private letGo(): Dropped | null {
    clearTimeout(this.longPress);
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.release);
    window.removeEventListener('pointercancel', this.cancel);
    const hand = this.hand;
    const held = this.held();
    this.pressed = undefined;
    this.hand = undefined;
    this.held.set(null);
    this.over.set(false);
    if (!hand || !held) return null;
    cancelAnimationFrame(hand.frame);
    afterNextRender(() => hand.element.remove(), {injector: this.injector});
    return {...held, from: {x: hand.x, y: hand.y, size: hand.size * hand.scale}, to: hand.to, turn: hand.turn, velocity: velocityOf(hand.samples)};
  }
}
