import {afterNextRender, computed, DestroyRef, effect, ElementRef, inject, Injector, linkedSignal, Signal, signal, untracked} from '@angular/core';
import {prefersReducedMotion} from '../../../shared/ui/looks';
import {Emoji} from '../../session/models/session.model';
import {TableStore} from '../table.store';
import {act} from './acts';
import {fly, peel, Point, replay} from './flights';
import {Fan, findSpot, Spot, stickerSize} from './spots';
import {StickersStore} from './stickers.store';
import {showTag} from './tag';

export type Placed = Spot & { by: string; self: boolean; type: Emoji; tilt: number };

const TILTS = [-14, 9, -5, 16, -10, 4];
/** Until the cards lie still in their piles: they set off this far apart. */
const GATHER = 620;
const GATHER_EVERY = 45;

/** The stickers on the piles: each on its owner's card, or on the winning pile when they have none. Once it's down it stays there. Create it with the piles it's for. */
export class PlacedStickers {
  private readonly table = inject(TableStore);
  private readonly stickers = inject(StickersStore);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly gathered = signal(false);
  /** Also while they're turned off, so everyone's is where it was when they're back on. */
  private readonly all: Signal<Placed[]>;
  private readonly shown = computed(() => this.gathered() && this.stickers.enabled() ? this.all() : []);

  private before: { me?: string; on: boolean; shown: Placed[] } = {on: false, shown: []};
  /** What flies now, by whose it is and which. */
  private readonly airborne = new Map<string, HTMLElement>();
  private readonly layer = document.createElement('div');

  constructor(fans: Signal<Fan[]>) {
    this.all = linkedSignal<{ out: ReturnType<StickersStore['out']>; fans: Fan[] }, Placed[]>({
      source: () => ({out: this.stickers.out(), fans: fans()}),
      computation: ({out, fans}, previous) => {
        const placed = (previous?.value ?? []).flatMap(sticker => {
          const now = out.find(each => each.by === sticker.by);
          return now && fans.some(fan => fan.cards.includes(sticker.on)) ? [{...sticker, type: now.type}] : [];
        });
        for (const sticker of out) {
          if (!fans.length || placed.some(each => each.by === sticker.by)) continue;
          // Yours is on top of its pile, also when the server knows you as someone new since you were cut off
          const card = sticker.self ? fans.find(fan => fan.mine)?.cards.at(-1) : sticker.by;
          const own = fans.find(fan => fan.cards.includes(card ?? ''));
          const fan = own ?? fans[0]!;
          const turn = hash(sticker.by);
          placed.push({...sticker, ...findSpot(fan, own ? [card!] : [...fan.cards].reverse(), placed, turn), tilt: TILTS[turn % TILTS.length]!});
        }
        return placed;
      },
    });

    // The cards only travel to their piles when you were there for the reveal
    const travelling = untracked(() => this.table.sawReveal()) && !prefersReducedMotion();
    const wait = travelling ? GATHER + GATHER_EVERY * untracked(() => this.table.votes()) : 0;
    const gathering = window.setTimeout(() => this.gathered.set(true), wait);
    if (!wait) this.gathered.set(true);

    this.layer.className = 'absolute inset-0';
    inject(DestroyRef).onDestroy(() => {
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

  private follow(now: PlacedStickers['before'], travelled: boolean) {
    const before = this.before;
    this.before = now;
    // What was there when you came in, came back or turned them on, is just there
    const cameIn = before.me !== now.me && !(before.me === undefined && travelled);
    if (cameIn || (now.on && !before.on && before.me !== undefined)) return;
    const missing = (from: Placed[], other: Placed[]) => from.filter(sticker => !other.some(each => each.by === sticker.by && each.type === sticker.type));
    const left = missing(before.shown, now.shown).map(sticker => ({sticker, from: this.takeOff(sticker)}));
    const came = missing(now.shown, before.shown);
    if (!left.length && !came.length) return;
    const calm = prefersReducedMotion() || document.hidden;
    afterNextRender(() => {
      if (!calm) left.forEach(({sticker, from}) => from && this.leave(sticker, from, now.on));
      came.forEach(sticker => this.arrive(sticker, calm));
    }, {injector: this.injector});
  }

  /** Where it is now, in the air or on its card. */
  private takeOff(sticker: Placed): Point | null {
    return this.catchUp(sticker) ?? this.placeOn(sticker);
  }

  private leave(sticker: Placed, from: Point, home: boolean) {
    const place = sticker.self && home ? this.placeOnSheet(sticker.type) : null;
    const to = pointOf(place, this.origin());
    if (!place || !to) {
      peel(this.air(), sticker.type, from, sticker.tilt);
      return;
    }
    const {duration} = this.send(sticker, from, to, 1, 0);
    place.animate([{opacity: 0}, {opacity: 0}], {duration});
    place.animate([{transform: 'scale(1)'}, {transform: 'scale(1.16)'}, {transform: 'scale(1)'}], {duration: 220, delay: duration, easing: 'ease-out'});
  }

  /** Yours comes from the sheet, someone's who's watching from their name. It's pressed on, and the card answers. */
  private arrive(sticker: Placed, calm: boolean) {
    const element = this.elementOf(sticker);
    const to = this.placeOn(sticker);
    if (!element || !to) return;
    if (!sticker.self) showTag(element);
    if (calm) return;
    const from = this.catchUp(sticker) ?? (sticker.self ? pointOf(this.placeOnSheet(sticker.type), this.origin()) : this.nameOf(sticker));
    const travel = from ? this.send(sticker, from, to, 1.5, sticker.tilt).duration : 0;
    const contact = travel + 110;
    element.querySelector('app-emote')!.animate([
      {transform: 'scale(1.5)', opacity: from ? 1 : 0, easing: 'ease-in'},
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

  private send(sticker: Placed, from: Point, to: Point, end: number, tilt: number) {
    const flight = fly(this.air(), sticker.type, from, to, end, tilt);
    this.airborne.set(keyOf(sticker), flight.element);
    return flight;
  }

  /** Takes it out of the air, if it's there. */
  private catchUp(sticker: Placed): Point | null {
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
    const card = [...this.host.querySelectorAll<HTMLElement>('[data-pile-card]')].find(each => each.dataset['pileCard'] === on);
    if (!card) return null;
    const origin = this.origin();
    const box = card.getBoundingClientRect();
    const {a, b} = new DOMMatrixReadOnly(getComputedStyle(card).transform);
    const angle = Math.atan2(b, a);
    const dx = (x - 0.5) * card.offsetWidth;
    const dy = (y - 0.5) * card.offsetHeight;
    return {
      x: box.left + box.width / 2 - origin.x + dx * Math.cos(angle) - dy * Math.sin(angle),
      y: box.top + box.height / 2 - origin.y + dx * Math.sin(angle) + dy * Math.cos(angle),
      size: stickerSize(card.offsetWidth),
    };
  }
}

const keyOf = ({by, type}: Placed) => `${by} ${type}`;

const hash = (text: string) => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);

function pointOf(element: HTMLElement | null, origin: { x: number; y: number }): Point | null {
  if (!element) return null;
  const box = element.getBoundingClientRect();
  return {x: box.left + box.width / 2 - origin.x, y: box.top + box.height / 2 - origin.y, size: element.offsetWidth};
}
