import {afterNextRender, computed, DestroyRef, effect, ElementRef, inject, Injector, linkedSignal, Signal, signal, untracked} from '@angular/core';
import {prefersReducedMotion} from '../../../shared/ui/motion';
import {Emoji} from '../../session/models/session.model';
import {TableSounds} from '../../sounds/services/table-sounds';
import {playIdle, stickerFor} from '../../stickers/stickers';
import {gatheredAfter} from '../motion/reveal';
import {TableStore} from '../table.store';
import {Board, Dropped, StickerDrag} from './drag';
import {fly, Launch, peel, Point, toss} from './flights';
import {Fan, findSpot, nearSpot, Spot, stickerSize} from './spots';
import {StickersStore} from './stickers.store';

export type Placed = Spot & { by: string; self: boolean; type: Emoji; tilt: number; n: number };

const TILTS = [-14, 9, -5, 16, -10, 4];
const FLICK = 0.2;
const SLIDE = 0.6;
const REACH = 220;
const NEAR = 20;
const TOWARDS = 0.68;
const LANDS = 40;

export class PlacedStickers implements Board {
  private readonly table = inject(TableStore);
  private readonly stickers = inject(StickersStore);
  private readonly drag = inject(StickerDrag);
  private readonly sounds = inject(TableSounds);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly gathered = signal(false);
  private readonly all: Signal<Placed[]>;
  private readonly shown = computed(() => this.gathered() && this.stickers.enabled() ? this.all() : []);

  private before: { me?: string; on: boolean; shown: Placed[] } = {on: false, shown: []};
  private readonly airborne = new Map<string, HTMLElement>();
  private launch: Launch | null = null;
  private readonly layer = document.createElement('div');

  private readonly myCard = computed(() => this.fans().find(fan => fan.mine)?.cards.at(-1));
  readonly target = computed(() => this.myCard() ?? this.fans()[0]?.cards.at(-1));

  constructor(private readonly fans: Signal<Fan[]>) {
    this.all = linkedSignal<{ out: ReturnType<StickersStore['out']>; fans: Fan[] }, Placed[]>({
      source: () => ({out: this.stickers.out(), fans: fans()}),
      computation: ({out, fans}, previous) => {
        const placed = (previous?.value ?? []).flatMap(sticker => {
          const now = out.find(each => each.by === sticker.by);
          return now && fans.some(fan => fan.cards.includes(sticker.on)) ? [{...sticker, type: now.type}] : [];
        });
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

    const travelling = untracked(() => this.table.sawReveal()) && !prefersReducedMotion();
    const wait = travelling ? gatheredAfter(untracked(() => this.table.inRound().length)) : 0;
    const gathering = window.setTimeout(() => this.gathered.set(true), wait);
    if (!wait) this.gathered.set(true);

    this.layer.className = 'absolute inset-0';
    this.drag.board = this;
    inject(DestroyRef).onDestroy(() => {
      if (this.drag.board === this) this.drag.board = null;
      clearTimeout(gathering);
      this.layer.remove();
    });

    effect(() => {
      if (!fans().length) return;
      const now = {me: this.table.me()?.userId, on: this.stickers.enabled(), shown: this.shown()};
      untracked(() => this.follow(now, travelling));
    });
  }

  on(card: string) {
    return this.shown().filter(sticker => sticker.on === card);
  }

  play(sticker: Placed) {
    const element = this.elementOf(sticker);
    if (!element) return;
    if (prefersReducedMotion()) return;
    const svg = element.querySelector('svg');
    if (svg) playIdle(svg, sticker.type, 0);
    this.answer(sticker);
  }

  size() {
    return stickerSize(this.reach()[0]?.offsetWidth ?? 0);
  }

  isOver(at: { x: number; y: number }) {
    return this.reach().some(card => this.beside(card, at) < NEAR);
  }

  grab(type: Emoji) {
    this.catchUp(this.mineOf(type));
  }

  drop({type, fromCard, to, ...launch}: Dropped) {
    const spot = this.gathered() ? this.aim(to, launch.velocity, fromCard) : null;
    if (!spot && !fromCard) return this.goHome(type, launch.from, launch.turn);
    this.launch = launch;
    if (spot) this.stickers.put(type, spot);
    else this.stickers.tap(type);
  }

  giveBack({type, fromCard, from, turn}: Dropped) {
    const spot = this.all().find(sticker => sticker.self);
    if (!fromCard || !spot) return this.goHome(type, from, turn);
    this.launch = {from, turn, velocity: {x: 0, y: 0}};
    this.stickers.put(type, {on: spot.on, x: spot.x, y: spot.y});
  }

  tap({type, from, turn}: Dropped) {
    this.launch = {from, turn, velocity: {x: 0, y: 0}};
    this.stickers.tap(type);
  }

  private aim(at: { x: number; y: number }, velocity: { x: number; y: number }, fromCard: boolean): Spot | null {
    const cards = this.reach();
    if (!cards.length) return null;
    const speed = Math.hypot(velocity.x, velocity.y);
    const over = cards.find(card => this.beside(card, at) <= 0) ?? cards.find(card => this.beside(card, at) < NEAR);
    if (over && speed < SLIDE) return this.settle(over, at, true);
    if (speed < FLICK) return null;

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

  private reach() {
    const mine = this.myCard();
    const ids = mine ? [mine] : [...this.fans()[0]?.cards ?? []].reverse();
    return ids.map(id => this.cardOf(id)).filter(card => card !== undefined);
  }

  private beside(card: HTMLElement, point: { x: number; y: number }) {
    const {x, y} = this.onCard(card, point);
    return Math.max(Math.abs(x) - card.offsetWidth / 2, Math.abs(y) - card.offsetHeight / 2);
  }

  private onCard(card: HTMLElement, point: { x: number; y: number }) {
    const {middle, angle} = this.poseOf(card);
    const dx = point.x - middle.x;
    const dy = point.y - middle.y;
    return {x: dx * Math.cos(angle) + dy * Math.sin(angle), y: dy * Math.cos(angle) - dx * Math.sin(angle)};
  }

  private follow(now: PlacedStickers['before'], travelled: boolean) {
    const before = this.before;
    this.before = now;
    const cameIn = before.me !== now.me && !(before.me === undefined && travelled);
    if (cameIn || (now.on && !before.on && before.me !== undefined)) return;
    const missing = (from: Placed[], other: Placed[]) => from.filter(sticker => !other.some(each => each.by === sticker.by && each.type === sticker.type && each.n === sticker.n));
    const came = missing(now.shown, before.shown);
    const gone = missing(before.shown, now.shown).filter(sticker => !came.some(each => each.by === sticker.by && each.type === sticker.type));
    if (!gone.length && !came.length) return;
    const launch = this.launch;
    this.launch = null;
    const comes = came.some(sticker => sticker.self);
    const left = gone.map(sticker => ({sticker, from: (sticker.self && !comes && launch?.from) || this.takeOff(sticker)}));
    const calm = prefersReducedMotion() || document.hidden;
    afterNextRender(() => {
      if (!calm) left.forEach(({sticker, from}) => from && this.leave(sticker, from, now.on));
      came.forEach(sticker => this.arrive(sticker, calm, sticker.self ? launch : null));
    }, {injector: this.injector});
  }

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

  private arrive(sticker: Placed, calm: boolean, launch: Launch | null) {
    const element = this.elementOf(sticker);
    const to = this.placeOn(sticker);
    if (!element || !to) return;
    if (calm) return this.sounds.stickerLanded(sticker.self);
    const from = launch?.from ?? this.catchUp(sticker) ?? (sticker.self ? pointOf(this.placeOnSheet(sticker.type), this.origin()) : this.nameOf(sticker));
    const there = !!from && Math.hypot(from.x - to.x, from.y - to.y) < 3;
    const travel = !from || there ? 0 : this.send(sticker, launch && Math.hypot(launch.velocity.x, launch.velocity.y) >= FLICK
      ? toss(this.air(), sticker.type, launch, to, 1.35, sticker.tilt)
      : fly(this.air(), sticker.type, from, to, launch ? 1.3 : 1.5, sticker.tilt, launch?.turn)).duration;
    const contact = travel + 110;
    element.querySelector('guess-emote')!.animate([
      {transform: `scale(${there ? from.size / to.size : launch ? 1.35 : 1.5})`, opacity: from ? 1 : 0, easing: 'ease-in'},
      {transform: 'scale(.84)', opacity: 1, offset: 0.3},
      {transform: 'scale(1.1)', offset: 0.62},
      {transform: 'none'},
    ], {duration: 370, delay: travel, easing: 'ease-out'});
    if (travel) element.animate([{opacity: 0}, {opacity: 0}], {duration: travel});
    const svg = element.querySelector('svg');
    if (svg) playIdle(svg, sticker.type, contact + 190);
    setTimeout(() => element.isConnected && this.answer(sticker), contact);
    setTimeout(() => element.isConnected && this.sounds.stickerLanded(sticker.self), travel + LANDS);
  }

  private answer(sticker: Placed) {
    const at = this.placeOn(sticker);
    const parts = [...this.host.querySelectorAll<HTMLElement>('[data-pile-card], [data-stickers-on]')]
      .filter(part => (part.dataset['pileCard'] ?? part.dataset['stickersOn']) === sticker.on);
    const drawing = this.elementOf(sticker)?.querySelector('svg');
    if (at && drawing) stickerFor(sticker.type).animations.landed({layer: this.air(), parts, drawing, ...at});
  }

  private send(sticker: Which, flight: ReturnType<typeof fly>) {
    this.airborne.set(keyOf(sticker), flight.element);
    return flight;
  }

  private catchUp(sticker: Which): Point | null {
    const element = this.airborne.get(keyOf(sticker));
    this.airborne.delete(keyOf(sticker));
    if (!element?.isConnected) return null;
    const point = pointOf(element, this.origin());
    element.remove();
    return point;
  }

  private air() {
    if (!this.layer.isConnected) this.root()?.querySelector('[data-air]')?.append(this.layer);
    return this.layer;
  }

  private origin() {
    const {left, top} = this.air().getBoundingClientRect();
    return {x: left, y: top};
  }

  private root() {
    return this.host.closest<HTMLElement>('guess-table');
  }

  private mineOf(type: Emoji): Which {
    return {by: this.table.me()?.userId ?? '', type};
  }

  private cardOf(id: string) {
    return [...this.host.querySelectorAll<HTMLElement>('[data-pile-card]')].find(card => card.dataset['pileCard'] === id);
  }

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
    return this.root()?.querySelector<HTMLElement>(`[data-react="${type}"] guess-emote`) ?? null;
  }

  private nameOf({by}: Placed): Point | null {
    const names = [...this.root()?.querySelectorAll<HTMLElement>(`[data-watcher="${by}"], [data-more-watchers~="${by}"]`) ?? []];
    const name = names.find(each => each.offsetWidth);
    const point = pointOf(name ?? null, this.origin());
    if (!name || !point) return null;
    const line = name.parentElement!.getBoundingClientRect();
    return {...point, x: Math.min(point.x, line.right - this.origin().x), size: 18};
  }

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

type Which = Pick<Placed, 'by' | 'type'>;

const keyOf = ({by, type}: Which) => `${by} ${type}`;

const hash = (text: string) => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);

function pointOf(element: HTMLElement | null, origin: { x: number; y: number }): Point | null {
  if (!element) return null;
  const box = element.getBoundingClientRect();
  return {x: box.left + box.width / 2 - origin.x, y: box.top + box.height / 2 - origin.y, size: element.offsetWidth};
}
