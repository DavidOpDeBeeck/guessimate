import {afterNextRender, Component, computed, DestroyRef, effect, ElementRef, inject, Injector, output, signal, untracked} from '@angular/core';
import {CardBackDirective, cardBackLook} from '../../../shared/ui/card-back.directive';
import {prefersReducedMotion} from '../../../shared/ui/looks';
import {Trick, Vote} from '../../session/models/session.model';
import {isVoteFor, voteOf} from '../../session/models/votes';
import {PlacematComponent} from '../../tabletops/components/placemat.component';
import {TabletopStore} from '../../tabletops/services/tabletop.store';
import {BARE, fitSeats, pilesWidth, SEAT, Size, WITH_PLACEMATS} from '../fit';
import {airFrames, flightOf, Pose, RUSH, touchdown} from '../motion/flight';
import {land} from '../motion/landing';
import {Leave, leaveOf} from '../motion/leave';
import {trail} from '../motion/trail';
import {hasVoted, Player, TableStore} from '../table.store';
import {PilesComponent} from './piles.component';
import {ThinkingComponent} from './thinking.component';

type Phase = 'seats' | 'flipping' | 'piles';

/** Between one card turning over and the next. */
const FLIP_EVERY = 110;
/** From the last one turning until they gather. */
const LOOK = 900;

/** The middle of the table: a seat per estimator, and after the reveal the cards gathered into piles. Its size decides the cards'. */
@Component({
  selector: 'app-field',
  imports: [CardBackDirective, PilesComponent, PlacematComponent, ThinkingComponent],
  host: {class: 'relative block min-h-0 min-w-0 flex-1', role: 'region', 'aria-label': 'Table'},
  styles: `
    .seat { perspective: 800px; }
    .light-text { --on-table-turn: #ffc2b2; --on-table-runner: var(--color-stone-100); }
    .card { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .6s cubic-bezier(.3,1.3,.5,1); }
    .face-up .card { transform: rotateY(180deg); }
    .face { position: absolute; inset: 0; backface-visibility: hidden; border-radius: calc(var(--card) * .14); }
    .front { transform: rotateY(180deg); }
    /* The card that lay here has left, and the next is on its way */
    .vacant [data-card] { visibility: hidden; }
    .vacant::before { content: ''; position: absolute; inset: 0; border: 2px dashed var(--on-table-line); border-radius: calc(var(--card) * .14); }
    .deal { animation: deal .45s cubic-bezier(.2,1.4,.4,1); }
    @keyframes deal { from { transform: translateY(-18px) rotate(-8deg) scale(.8); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) {
      .card { transition: none; }
      .deal { animation: none; }
    }
  `,
  template: `
    @if (phase() === 'piles') {
      <app-piles [field]="size()"/>
    } @else {
      <ul class="absolute inset-0 m-auto flex flex-wrap content-center justify-center pt-(--around)" [style]="fit()">
        @for (player of table.players(); track player.userId) {
          @let vote = player.vote;
          @let canTakeBack = player.self && vote.type === 'VOTED' && table.canPlay();
          @let faceUp = vote.type === 'VOTED' && (player.self || phase() === 'flipping');
          <li [attr.data-seat]="player.userId" class="relative flex w-[calc(var(--card)+var(--pad))] flex-col items-center gap-[calc(var(--around)+4px)]">
            <!-- Stays where it is when the card on it moves -->
            <app-placemat [gone]="phase() === 'flipping'" [style.transform]="'rotate(' + tilt(player) + 'deg)'"/>
            <div [class]="'seat relative h-[calc(var(--card)*1.4)] w-(--card) ' + (canTakeBack ? 'cursor-pointer' : '')"
                 [class.face-up]="faceUp"
                 [class.light-text]="placemat()?.lightText && !table.revealed()"
                 [attr.data-my-slot]="player.self ? '' : null"
                 [attr.title]="canTakeBack ? 'Take it back' : null"
                 (click)="player.self && takenBack.emit()"
                 [style.transform]="'rotate(' + tilt(player) + 'deg)'">
              @if (vote.type === 'VOTED') {
                <div [class]="player.self ? 'card' : 'card deal'" data-card [style.transition-delay]="flipDelay(player) + 'ms'">
                  <div class="face" [appCardBack]="player.cardBack"></div>
                  <!-- Nobody can look up a card that lies face down: it isn't in the page -->
                  @if (faceUp) {
                    <div class="face front grid place-items-center border border-stone-200 bg-white font-bricolage text-[calc(var(--card)*.42)] font-semibold dark:border-stone-300 dark:bg-paper-dark dark:text-stone-900">
                      <span class="absolute top-[6%] left-[9%] text-[max(9px,calc(var(--card)*.15))] leading-none text-stone-400">{{ vote.estimate }}</span>
                      {{ vote.estimate }}
                    </div>
                  }
                </div>
              } @else if (!table.revealed() && !player.self) {
                <app-thinking/>
              } @else {
                <div [class]="'grid size-full place-items-center rounded-[calc(var(--card)*.14)] border-2 border-dashed ' + (placemat() && !table.revealed() ? 'border-transparent' : player.self ? 'border-on-table-turn/60 bg-coral/5' : 'border-on-table-line')">
                  @if (table.revealed()) {
                    <span class="text-lg text-on-table-faint">–</span>
                  } @else {
                    <span class="text-center text-[max(10px,calc(var(--card)*.14))] leading-tight font-semibold text-on-table-turn">Your<br>turn</span>
                  }
                </div>
              }
            </div>
            <span [class]="'h-5 w-full truncate text-center text-xs leading-5 @xl:text-sm @xl:leading-5 ' + (player.self ? 'font-semibold text-on-table-coral' : 'text-on-table-name')" [title]="player.username">
              {{ player.self ? 'You' : player.username }}
            </span>
          </li>
        }
      </ul>
    }
  `
})
export class FieldComponent {
  /** You tapped your card on the table. */
  takenBack = output<void>();

  protected readonly table = inject(TableStore);
  private readonly tabletop = inject(TabletopStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  readonly phase = signal<Phase>('seats');
  private gathering = 0;
  /** How to get each card that's in the air down soon. */
  private readonly rushes = new Set<() => void>();
  /** Someone else's card that has yet to make way for the one in the air. */
  private readonly waiting = new Map<string, { element: HTMLElement; leaves: number }>();

  protected readonly placemat = computed(() => this.tabletop.look()?.placemat);
  protected readonly size = signal<Size>({width: 0, height: 0});
  private readonly seats = computed(() => {
    const spacing = this.placemat() ? WITH_PLACEMATS : BARE;
    const {card, columns} = fitSeats(Math.max(1, this.table.players().length), this.size(), spacing);
    const above = card * spacing.above;
    const gap = spacing.gapX + card * spacing.beside;
    const width = columns * (card + SEAT.pad) + (columns - 1) * gap;
    return {card, above, gap, width, withPlacemats: width + card * spacing.beside};
  });
  protected readonly fit = computed(() => {
    const {card, above, gap, width} = this.seats();
    return `--card:${card}px;--pad:${SEAT.pad}px;--around:${above}px;max-width:${width + 1}px;column-gap:${gap}px;row-gap:${SEAT.gapY + above}px`;
  });
  /** How much of the table's width the cards take, in its middle. */
  readonly taken = computed(() => this.phase() === 'piles' ? pilesWidth(this.table.piles().map(pile => pile.cards.length), this.size()) : this.seats().withPlacemats);

  constructor() {
    const measure = () => this.size.set({width: this.host.clientWidth, height: this.host.clientHeight});
    const observer = new ResizeObserver(measure);
    afterNextRender(() => {
      measure();
      observer.observe(this.host);
    });
    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      clearTimeout(this.gathering);
    });

    // These run before the change is drawn. Someone else's vote comes first, so the reveal knows a card is still on its way.
    let before = new Map<string, Vote>();
    effect(() => {
      const users = this.table.lobby().users;
      untracked(() => {
        for (const user of users) {
          const last = before.get(user.userId);
          const vote = voteOf(user);
          if (user.self || !last || vote.type === 'NOT_VOTED' || isVoteFor(last, vote.estimate)) continue;
          this.flyIn(user.userId, vote.trick ?? 'GLIDE', last.type === 'VOTED');
        }
        before = new Map(users.map(user => [user.userId, voteOf(user)]));
      });
    });

    // Nobody waits for a trick once the round has ended
    effect(() => {
      if (this.table.completed()) untracked(() => this.rushes.forEach(rush => rush()));
    });

    const seated = computed(() => this.table.players().map(player => player.userId).join());
    effect(() => {
      seated();
      untracked(() => this.moveOver());
    });

    let first = true;
    effect(() => {
      const revealed = this.table.revealed();
      untracked(() => {
        if (!revealed) this.show('seats');
        else if (first || !this.table.sawReveal()) this.show('piles');
        else if (this.phase() === 'seats') this.turnOver();
        first = false;
      });
    });
  }

  /** Your place among the seats, if you have one. */
  readonly mySeat = () => this.host.querySelector<HTMLElement>('[data-my-slot]');

  private show(phase: Phase) {
    clearTimeout(this.gathering);
    this.phase.set(phase);
  }

  private turnOver() {
    if (prefersReducedMotion()) return this.show('piles');
    this.show('flipping');
    this.gathering = window.setTimeout(() => this.gather(), this.table.votes() * FLIP_EVERY + LOOK);
  }

  /** Each card travels from its seat to its place in a pile. */
  private gather() {
    const before = this.places('[data-card]');
    this.show('piles');
    afterNextRender(() => {
      this.host.querySelectorAll<HTMLElement>('[data-pile-card]').forEach((card, i) => {
        const from = before.get(card.dataset['pileCard']!);
        if (!from) return;
        const to = card.getBoundingClientRect();
        const x = from.left + from.width / 2 - to.left - to.width / 2;
        const y = from.top + from.height / 2 - to.top - to.height / 2;
        card.animate(
          [{transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})`}, {transform: getComputedStyle(card).transform}],
          {duration: 620, delay: i * 45, easing: 'cubic-bezier(.25,1.25,.4,1)', fill: 'backwards'}
        );
      });
    }, {injector: this.injector});
  }

  /** Someone sits down or gets up, and the others make room. */
  private moveOver() {
    const before = this.places();
    if (!before.size || prefersReducedMotion()) return;
    afterNextRender(() => {
      this.host.querySelectorAll<HTMLElement>('[data-seat]').forEach(seat => {
        const from = before.get(seat.dataset['seat']!);
        if (!from) {
          seat.animate([{opacity: 0, scale: 0.7}, {opacity: 1, scale: 1}], {duration: 320, delay: 120, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards'});
          return;
        }
        const to = seat.getBoundingClientRect();
        const x = from.left + from.width / 2 - to.left - to.width / 2;
        const y = from.top + from.height / 2 - to.top - to.height / 2;
        if (Math.abs(x) + Math.abs(y) < 1 && Math.abs(from.width - to.width) < 1) return;
        seat.animate([{translate: `${x}px ${y}px`, scale: from.width / to.width}, {translate: 'none', scale: 1}], {duration: 420, easing: 'cubic-bezier(.3,1.15,.4,1)'});
      });
    }, {injector: this.injector});
  }

  /** Where every seat is now, or something in it. */
  private places(inside?: string) {
    const places = new Map<string, DOMRect>();
    this.host.querySelectorAll<HTMLElement>('[data-seat]').forEach(seat => {
      const element = inside ? seat.querySelector(inside) : seat;
      if (element) places.set(seat.dataset['seat']!, element.getBoundingClientRect());
    });
    return places;
  }

  /** Someone else's card comes from below, face down, does its trick and lands on their seat. */
  private flyIn(userId: string, thrown: Trick, again: boolean) {
    if (prefersReducedMotion() || document.hidden) return;
    const arrives = this.table.arriving();
    afterNextRender(() => {
      const seat = this.host.querySelector<HTMLElement>(`[data-seat="${userId}"] .seat`);
      const card = seat?.querySelector<HTMLElement>('[data-card]');
      const table = this.host.closest<HTMLElement>('app-table');
      const felt = this.host.closest<HTMLElement>('[data-felt]');
      if (!seat || !card || !table || !felt) return arrives(0);
      const caught = again ? this.catchUp(seat) : null;
      // It flies in, so it doesn't also drop in; thrown again before it lay still, it starts afresh
      [card, seat].forEach(element => element.getAnimations().forEach(animation => animation.cancel()));
      const box = seat.getBoundingClientRect();
      const around = felt.getBoundingClientRect();
      const at = {x: box.left + box.width / 2, y: box.top + box.height / 2};
      const from = {x: around.left + around.width / 2 + (hash(userId) % 5 - 2) * 40, y: table.getBoundingClientRect().bottom + box.height / 2, rotation: 0, scale: 1.1};
      const side = from.x > at.x ? -1 : 1;
      const {offsetWidth: width, offsetHeight: height} = seat;
      // The round may have ended right after it was thrown
      const trick = this.table.completed() ? 'GLIDE' : thrown;
      const flight = flightOf({
        trick,
        from,
        to: {...at, rotation: tiltOf(userId), scale: 1},
        width,
        height,
        // Out through the side away from the seat, so it's in sight for most of the way
        side: trick === 'WARP' ? -side : side,
        launch: {x: side * 0.6, y: -0.8},
        walls: around,
      });
      const {duration, twin} = flight;
      const cardBack = this.table.players().find(player => player.userId === userId)?.cardBack ?? null;
      // The flight and the landing are both laid out now, so nothing has to catch up at the moment of contact
      const endTrail = trail(seat, table.querySelector<HTMLElement>('[data-air]')!, duration, trick);
      const inAir = seat.animate(airFrames(duration, flight.at, at), {duration, id: 'flight'});
      const endTwin = twin && this.showTwin(seat, felt, cardBack);
      const landing = land(seat, trick, touchdown(flight), duration, false);
      const leaves: Animation[] = [];
      if (again) {
        const out = {x: 2 * (around.left + around.width / 2) - from.x, y: from.y + 20, rotation: 0, scale: 1};
        const send = (pose: Pose, contact: number) => {
          const leave = leaveOf({from: pose, to: out, thrownFrom: from, height});
          return this.flyOut(felt, leave, out, Math.max(0, contact - leave.before), {width, height}, cardBack);
        };
        const waits = this.waiting.get(userId);
        const lies = waits?.element.isConnected && performance.now() < waits.leaves;
        // Thrown again before the last one landed: that one turns back, and the one on the table keeps waiting
        if (caught) send(caught, 0);
        if (lies) waits.element.remove();
        if (!caught || lies) {
          const {element, animation, wait} = send({...at, rotation: tiltOf(userId), scale: 1}, duration);
          this.waiting.set(userId, {element, leaves: performance.now() + wait});
          leaves.push(animation);
        }
      }
      arrives(duration);

      const rush = () => {
        const left = duration - Number(inAir.currentTime ?? 0);
        if (left <= RUSH) return;
        endTrail();
        inAir.updatePlaybackRate(left / RUSH);
        [...landing, ...leaves].forEach(animation => animation.currentTime = Number(animation.currentTime ?? 0) + left - RUSH);
        arrives(RUSH);
      };
      this.rushes.add(rush);
      const landed = () => {
        endTrail();
        endTwin?.();
        this.rushes.delete(rush);
      };
      inAir.finished.then(landed, landed);
    }, {injector: this.injector});
  }

  /** Where the card is that's still flying to this seat, if there is one. */
  private catchUp(seat: HTMLElement): Pose | null {
    const flying = seat.getAnimations().some(animation => animation.id === 'flight' && animation.playState === 'running');
    if (!flying) return null;
    const box = seat.getBoundingClientRect();
    const {a, b} = new DOMMatrix(getComputedStyle(seat).transform);
    return {x: box.left + box.width / 2, y: box.top + box.height / 2, rotation: (Math.atan2(b, a) * 180) / Math.PI, scale: 1};
  }

  /** The card that lay there, face down, goes back to whoever threw it: out at the bottom. Until then it lies still. */
  private flyOut(felt: HTMLElement, {at, duration}: Leave, to: Pose, wait: number, {width, height}: Size, cardBack: string | null) {
    const around = felt.getBoundingClientRect();
    const element = document.createElement('div');
    Object.assign(element.style, {...cardBackLook(cardBack), position: 'absolute', left: '0', top: '0', zIndex: '18', width: `${width}px`, height: `${height}px`, pointerEvents: 'none'});
    felt.appendChild(element);
    const animation = element.animate(
      // Its shadow stays the same: two that change at once make Safari drop frames
      airFrames(duration, t => at(t, to), {x: around.left + width / 2, y: around.top + height / 2}).map(({transform, easing}) => ({transform, easing}) as Keyframe),
      {duration, delay: wait, fill: 'both'}
    );
    const remove = () => element.remove();
    animation.finished.then(remove, remove);
    return {element, animation, wait};
  }

  /** What sticks out on one side of the table already shows on the other: a second card that goes by where the seat really is in every frame, also while people make room. Call what it returns once the card lands. */
  private showTwin(seat: HTMLElement, felt: HTMLElement, cardBack: string | null) {
    const {offsetWidth: width, offsetHeight: height} = seat;
    const twin = document.createElement('div');
    // With a layer of its own, or Safari can leave a strip of it behind when it changes sides
    Object.assign(twin.style, {...cardBackLook(cardBack), position: 'absolute', left: '0', top: '0', zIndex: '19', width: `${width}px`, height: `${height}px`, pointerEvents: 'none', willChange: 'transform'});
    felt.appendChild(twin);
    let frame = 0;
    const follow = () => {
      const around = felt.getBoundingClientRect();
      const box = seat.getBoundingClientRect();
      const x = box.left + box.width / 2 - around.left;
      const y = box.top + box.height / 2 - around.top;
      const {transform, filter} = getComputedStyle(seat);
      const {a, b, c, d} = new DOMMatrix(transform);
      const grown = box.width / (width * Math.abs(a) + height * Math.abs(c));
      const beyond = x > around.width / 2 ? -around.width : around.width;
      twin.style.transform = `translate(${x + beyond - width / 2}px, ${y - height / 2}px) scale(${grown}) matrix(${a}, ${b}, ${c}, ${d}, 0, 0)`;
      twin.style.filter = filter;
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => {
      cancelAnimationFrame(frame);
      twin.remove();
    };
  }

  protected flipDelay(player: Player) {
    return this.phase() === 'flipping' ? this.table.players().filter(hasVoted).indexOf(player) * FLIP_EVERY : 0;
  }

  protected tilt(player: Player) {
    return tiltOf(player.userId);
  }
}

const hash = (text: string) => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 360, 7);

/** Nobody puts their cards down straight, but everyone always at the same angle. */
const tiltOf = (userId: string) => hash(userId) % 7 - 3;
