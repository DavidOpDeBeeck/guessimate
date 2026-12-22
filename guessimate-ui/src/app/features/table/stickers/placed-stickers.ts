import {afterNextRender, computed, DestroyRef, effect, ElementRef, inject, Injector, linkedSignal, Signal, signal, untracked} from '@angular/core';
import {prefersReducedMotion} from '../../../shared/ui/looks';
import {Emoji} from '../../session/models/session.model';
import {TableStore} from '../table.store';
import {act} from './acts';
import {Board, Dropped, StickerDrag} from './drag';
import {fly, Launch, peel, Point, replay, toss} from './flights';
import {Fan, findSpot, nearSpot, Spot, stickerSize} from './spots';
import {StickersStore} from './stickers.store';
import {showTag} from './tag';

export type Placed = Spot & { by: string; self: boolean; type: Emoji; tilt: number; n: number };

const TILTS = [-14, 9, -5, 16, -10, 4];
/** Until the cards lie still in their piles: they set off this far apart. */
const GATHER = 620;
const GATHER_EVERY = 45;
/** Faster than this (px/ms) it's thrown, slower it's let go of. Over the card it takes a bit more. */
const FLICK = 0.2;
const SLIDE = 0.6;
/** How long a thrown sticker would go on. */
const REACH = 220;
/** Just beside the card still counts. */
const NEAR = 20;
/** How straight at the card a throw has to go that would miss it: within some 45 degrees. */
const TOWARDS = 0.68;

/** The stickers on the piles: each on its owner's card, or on the winning pile when they have none. Once it's down it stays there. Create it with the piles it's for. */
export class PlacedStickers implements Board {
  private readonly table = inject(TableStore);
  private readonly stickers = inject(StickersStore);
  private readonly drag = inject(StickerDrag);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly gathered = signal(false);
  /** Also while they're turned off, so everyone's is where it was when they're back on. */
  private readonly all: Signal<Placed[]>;
  private readonly shown = computed(() => this.gathered() && this.stickers.enabled() ? this.all() : []);

  private before: { me?: string; on: boolean; shown: Placed[] } = {on: false, shown: []};
  /** What flies now, by whose it is and which. */
  private readonly airborne = new Map<string, HTMLElement>();
  /** Yours, on its way out of your hand. */
  private launch: Launch | null = null;
  private readonly layer = document.createElement('div');

  /** Yours is on top of its pile, also when the server knows you as someone new since you were cut off. */
  private readonly myCard = computed(() => this.fans().find(fan => fan.mine)?.cards.at(-1));
  /** The card yours goes on, or the front one of the pile. */
  readonly target = computed(() => this.myCard() ?? this.fans()[0]?.cards.at(-1));

  constructor(private readonly fans: Signal<Fan[]>) {
    this.all = linkedSignal<{ out: ReturnType<StickersStore['out']>; fans: Fan[] }, Placed[]>({
      source: () => ({out: this.stickers.out(), fans: fans()}),
      computation: ({out, fans}, previous) => {
        const placed = (previous?.value ?? []).flatMap(sticker => {
          const now = out.find(each => each.by === sticker.by);
          return now && fans.some(fan => fan.cards.includes(sticker.on)) ? [{...sticker, type: now.type}] : [];
        });
        // Where you put yourself, it stays
        const chosen = this.stickers.place();
        const place = chosen && fans.some(fan => fan.cards.includes(chosen.on)) ? chosen : null;
        for (const sticker of out) {
          if (!fans.length || placed.some(each => each.by === sticker.by)) continue;
          const card = sticker.self ? this.myCard() : sticker.by;
          const own = fans.find(fan => fan.cards.includes(card ?? ''));
          const fan = own ?? fans[0]!;
          const turn = hash(sticker.by);
          placed.push({...sticker, ...findSpot(fan, own ? [card!] : [...fan.cards].reverse(), placed, turn), tilt: TILTS[turn % TILTS.length]!, n: 0});
        }
        return place ? placed.map(sticker => sticker.self ? {...sticker, ...place} : sticker) : placed;
      },
    });

    // The cards only travel to their piles when you were there for the reveal
    const travelling = untracked(() => this.table.sawReveal()) && !prefersReducedMotion();
    const wait = travelling ? GATHER + GATHER_EVERY * untracked(() => this.table.votes()) : 0;
    const gathering = window.setTimeout(() => this.gathered.set(true), wait);
    if (!wait) this.gathered.set(true);

    this.layer.className = 'absolute inset-0';
    this.drag.board = this;
    inject(DestroyRef).onDestroy(() => {
      if (this.drag.board === this) this.drag.board = null;
      clearTimeout(gathering);
      this.layer.remove();
    });

    // Runs before the change is drawn
    effect(() => {
      if (!fans().length) return;
      const now = {me: this.table.me()?.userId, on: this.stickers.enabled(), shown: this.shown()};
      untracked(() => this.follow(now, travelling));
    });
  }

  on(card: string) {
    return this.shown().filter(sticker => sticker.on === card);
  }

  /** Says whose it is and does its thing again. */
  play(sticker: Placed) {
    const element = this.elementOf(sticker);
    if (!element) return;
    showTag(element);
    if (prefersReducedMotion()) return;
    replay(element, 0);
    this.answer(sticker);
  }

  // Out of your hand

  /** How large a sticker is on the card it goes on. */
  size() {
    return stickerSize(this.reach()[0]?.offsetWidth ?? 0);
  }

  isOver(at: { x: number; y: number }) {
    return this.reach().some(card => this.beside(card, at) < NEAR);
  }

  /** Someone can be quicker than the sticker on its way. */
  grab(type: Emoji) {
    this.catchUp(this.mineOf(type));
  }

  /** You let go of it: it goes on the card, or back to the sheet. */
  drop({type, fromCard, to, ...launch}: Dropped) {
    const spot = this.gathered() ? this.aim(to, launch.velocity, fromCard) : null;
    if (!spot && !fromCard) return this.goHome(type, launch.from, launch.turn);
    this.launch = launch;
    if (spot) this.stickers.put(type, spot);
    else this.stickers.tap(type);
  }

  /** You didn't mean to: it's where it was. */
  giveBack({type, fromCard, from, turn}: Dropped) {
    const spot = this.all().find(sticker => sticker.self);
    if (!fromCard || !spot) return this.goHome(type, from, turn);
    this.launch = {from, turn, velocity: {x: 0, y: 0}};
    this.stickers.put(type, {on: spot.on, x: spot.x, y: spot.y});
  }

  /** Only a tap that took long. */
  tap({type, from, turn}: Dropped) {
    this.launch = {from, turn, velocity: {x: 0, y: 0}};
    this.stickers.tap(type);
  }

  /** Where it comes down, or nothing when that's not on your card. */
  private aim(at: { x: number; y: number }, velocity: { x: number; y: number }, fromCard: boolean): Spot | null {
    const cards = this.reach();
    if (!cards.length) return null;
    const speed = Math.hypot(velocity.x, velocity.y);
    const over = cards.find(card => this.beside(card, at) <= 0) ?? cards.find(card => this.beside(card, at) < NEAR);
    if (over && speed < SLIDE) return this.settle(over, at, true);
    if (speed < FLICK) return null;

    // On along its way: on the card as near as it gets to how far it would go, or else where it passes closest
    let hit: { card: HTMLElement; point: { x: number; y: number }; off: number } | null = null;
    let miss = {point: at, off: Infinity};
    for (let far = 0; far < 2400; far += 8) {
      const point = {x: at.x + velocity.x / speed * far, y: at.y + velocity.y / speed * far};
      const card = cards.find(each => this.beside(each, point) <= 0);
      const off = Math.abs(far - speed * REACH);
      if (card && (!hit || off < hit.off)) hit = {card, point, off};
      const beside = this.beside(cards[0]!, point);
      if (beside < miss.off) miss = {point, off: beside};
    }
    // Yours, thrown off your card
    if (fromCard && over && (!hit || hit.off > NEAR * 2)) return null;
    if (hit) return this.settle(hit.card, hit.point, false);
    if (over) return this.settle(over, at, false);
    const {middle} = this.poseOf(cards[0]!);
    const towards = ((middle.x - at.x) * velocity.x + (middle.y - at.y) * velocity.y) / (Math.hypot(middle.x - at.x, middle.y - at.y) * speed);
    return towards > TOWARDS ? this.settle(cards[0]!, miss.point, false) : null;
  }

  private settle(card: HTMLElement, point: { x: number; y: number }, dropped: boolean): Spot {
    const on = card.dataset['pileCard']!;
    const {x, y} = this.onCard(card, point);
    const wish = {on, x: x / card.offsetWidth + 0.5, y: y / card.offsetHeight + 0.5};
    return nearSpot(this.fans().find(fan => fan.cards.includes(on))!, wish, this.all().filter(sticker => !sticker.self), dropped);
  }

  /** The cards yours can go on, the front one first. */
  private reach() {
    const mine = this.myCard();
    const ids = mine ? [mine] : [...this.fans()[0]?.cards ?? []].reverse();
    return ids.map(id => this.cardOf(id)).filter(card => card !== undefined);
  }

  /** How far a place is from a card, negative on it. */
  private beside(card: HTMLElement, point: { x: number; y: number }) {
    const {x, y} = this.onCard(card, point);
    return Math.max(Math.abs(x) - card.offsetWidth / 2, Math.abs(y) - card.offsetHeight / 2);
  }

  /** From the middle of the card, along its sides. */
  private onCard(card: HTMLElement, point: { x: number; y: number }) {
    const {middle, angle} = this.poseOf(card);
    const dx = point.x - middle.x;
    const dy = point.y - middle.y;
    return {x: dx * Math.cos(angle) + dy * Math.sin(angle), y: dy * Math.cos(angle) - dx * Math.sin(angle)};
  }

  // On the cards and off

  private follow(now: PlacedStickers['before'], travelled: boolean) {
    const before = this.before;
    this.before = now;
    // What was there when you came in, came back or turned them on, is just there
    const cameIn = before.me !== now.me && !(before.me === undefined && travelled);
    if (cameIn || (now.on && !before.on && before.me !== undefined)) return;
    const missing = (from: Placed[], other: Placed[]) => from.filter(sticker => !other.some(each => each.by === sticker.by && each.type === sticker.type && each.n === sticker.n));
    const came = missing(now.shown, before.shown);
    // Moved, it hasn't left
    const gone = missing(before.shown, now.shown).filter(sticker => !came.some(each => each.by === sticker.by && each.type === sticker.type));
    if (!gone.length && !came.length) return;
    const launch = this.launch;
    this.launch = null;
    // Either the one that comes is out of your hand, or the one that goes
    const comes = came.some(sticker => sticker.self);
    const left = gone.map(sticker => ({sticker, from: (sticker.self && !comes && launch?.from) || this.takeOff(sticker)}));
    const calm = prefersReducedMotion() || document.hidden;
    afterNextRender(() => {
      if (!calm) left.forEach(({sticker, from}) => from && this.leave(sticker, from, now.on));
      came.forEach(sticker => this.arrive(sticker, calm, sticker.self ? launch : null));
    }, {injector: this.injector});
  }

  /** Where it is now, in the air or on its card. */
  private takeOff(sticker: Placed): Point | null {
    return this.catchUp(sticker) ?? this.placeOn(sticker);
  }

  private leave(sticker: Placed, from: Point, home: boolean) {
    if (sticker.self && home) this.flyHome(sticker, from);
    else peel(this.air(), sticker.type, from, sticker.tilt);
  }

  private goHome(type: Emoji, from: Point, turn: number) {
    if (prefersReducedMotion()) return;
    afterNextRender(() => this.flyHome(this.mineOf(type), from, turn), {injector: this.injector});
  }

  private flyHome(sticker: Which, from: Point, turn?: number) {
    const place = this.placeOnSheet(sticker.type);
    const to = pointOf(place, this.origin());
    if (!place || !to) return;
    const {duration} = this.send(sticker, fly(this.air(), sticker.type, from, to, 1, 0, turn));
    place.animate([{opacity: 0}, {opacity: 0}], {duration});
    place.animate([{transform: 'scale(1)'}, {transform: 'scale(1.16)'}, {transform: 'scale(1)'}], {duration: 220, delay: duration, easing: 'ease-out'});
  }

  /** Yours comes out of your hand or from the sheet, someone's who's watching from their name. It's pressed on, and the card answers. */
  private arrive(sticker: Placed, calm: boolean, launch: Launch | null) {
    const element = this.elementOf(sticker);
    const to = this.placeOn(sticker);
    if (!element || !to) return;
    if (!sticker.self) showTag(element);
    if (calm) return;
    const from = launch?.from ?? this.catchUp(sticker) ?? (sticker.self ? pointOf(this.placeOnSheet(sticker.type), this.origin()) : this.nameOf(sticker));
    // Let go of right there it's only pressed on
    const there = !!from && Math.hypot(from.x - to.x, from.y - to.y) < 3;
    const travel = !from || there ? 0 : this.send(sticker, launch && Math.hypot(launch.velocity.x, launch.velocity.y) >= FLICK
      ? toss(this.air(), sticker.type, launch, to, 1.35, sticker.tilt)
      : fly(this.air(), sticker.type, from, to, launch ? 1.3 : 1.5, sticker.tilt, launch?.turn)).duration;
    const contact = travel + 110;
    element.querySelector('app-emote')!.animate([
      {transform: `scale(${there ? from.size / to.size : launch ? 1.35 : 1.5})`, opacity: from ? 1 : 0, easing: 'ease-in'},
      {transform: 'scale(.84)', opacity: 1, offset: 0.3},
      {transform: 'scale(1.1)', offset: 0.62},
      {transform: 'none'},
    ], {duration: 370, delay: travel, easing: 'ease-out'});
    // Out of sight while its double is still on the way
    if (travel) element.animate([{opacity: 0}, {opacity: 0}], {duration: travel});
    // Its own move comes right after it's pressed on
    replay(element, contact + 190);
    // Unless it's gone again by then
    setTimeout(() => element.isConnected && this.answer(sticker), contact);
  }

  /** What the card does. */
  private answer(sticker: Placed) {
    const at = this.placeOn(sticker);
    const parts = [...this.host.querySelectorAll<HTMLElement>('[data-pile-card], [data-stickers-on]')]
      .filter(part => (part.dataset['pileCard'] ?? part.dataset['stickersOn']) === sticker.on);
    if (at) act(sticker.type, {layer: this.air(), parts, ...at});
  }

  private send(sticker: Which, flight: ReturnType<typeof fly>) {
    this.airborne.set(keyOf(sticker), flight.element);
    return flight;
  }

  /** Takes it out of the air, if it's there. */
  private catchUp(sticker: Which): Point | null {
    const element = this.airborne.get(keyOf(sticker));
    this.airborne.delete(keyOf(sticker));
    if (!element?.isConnected) return null;
    const point = pointOf(element, this.origin());
    element.remove();
    return point;
  }

  // Finding things

  /** Over everything on the table, cut off at its edge. */
  private air() {
    if (!this.layer.isConnected) this.root()?.querySelector('[data-air]')?.append(this.layer);
    return this.layer;
  }

  private origin() {
    const {left, top} = this.air().getBoundingClientRect();
    return {x: left, y: top};
  }

  private root() {
    return this.host.closest<HTMLElement>('app-table');
  }

  private mineOf(type: Emoji): Which {
    return {by: this.table.me()?.userId ?? '', type};
  }

  private cardOf(id: string) {
    return [...this.host.querySelectorAll<HTMLElement>('[data-pile-card]')].find(card => card.dataset['pileCard'] === id);
  }

  /** Its middle and its angle. */
  private poseOf(card: HTMLElement) {
    const origin = this.origin();
    const box = card.getBoundingClientRect();
    const {a, b} = new DOMMatrixReadOnly(getComputedStyle(card).transform);
    return {middle: {x: box.left + box.width / 2 - origin.x, y: box.top + box.height / 2 - origin.y}, angle: Math.atan2(b, a)};
  }

  private elementOf({by}: Placed) {
    return this.host.querySelector<HTMLElement>(`[data-sticker="${by}"]`);
  }

  private placeOnSheet(type: Emoji) {
    return this.root()?.querySelector<HTMLElement>(`[data-react="${type}"] app-emote`) ?? null;
  }

  /** Someone who's watching has their name at the top, or is one of the few that didn't fit there. */
  private nameOf({by}: Placed): Point | null {
    const names = [...this.root()?.querySelectorAll<HTMLElement>(`[data-watcher="${by}"], [data-more-watchers~="${by}"]`) ?? []];
    const name = names.find(each => each.offsetWidth);
    const point = pointOf(name ?? null, this.origin());
    if (!name || !point) return null;
    const line = name.parentElement!.getBoundingClientRect();
    return {...point, x: Math.min(point.x, line.right - this.origin().x), size: 18};
  }

  /** Its place on the card, whether it's there now or not. */
  private placeOn({on, x, y}: Spot): Point | null {
    const card = this.cardOf(on);
    if (!card) return null;
    const {middle, angle} = this.poseOf(card);
    const dx = (x - 0.5) * card.offsetWidth;
    const dy = (y - 0.5) * card.offsetHeight;
    return {
      x: middle.x + dx * Math.cos(angle) - dy * Math.sin(angle),
      y: middle.y + dx * Math.sin(angle) + dy * Math.cos(angle),
      size: stickerSize(card.offsetWidth),
    };
  }
}

/** Whose it is, and which. */
type Which = Pick<Placed, 'by' | 'type'>;

const keyOf = ({by, type}: Which) => `${by} ${type}`;

const hash = (text: string) => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);

function pointOf(element: HTMLElement | null, origin: { x: number; y: number }): Point | null {
  if (!element) return null;
  const box = element.getBoundingClientRect();
  return {x: box.left + box.width / 2 - origin.x, y: box.top + box.height / 2 - origin.y, size: element.offsetWidth};
}
