import {afterNextRender, Component, computed, DestroyRef, effect, ElementRef, inject, Injector, output, signal, untracked} from '@angular/core';
import {CardBackDirective, cardBackLook} from '../../../shared/ui/card-back.directive';
import {prefersReducedMotion} from '../../../shared/ui/motion';
import {Trick, Vote} from '../../session/models/session.model';
import {isVoteFor} from '../../session/models/votes';
import {TableSounds} from '../../sounds/services/table-sounds';
import {PlacematComponent} from '../../tabletops/components/placemat.component';
import {TabletopStore} from '../../tabletops/services/tabletop.store';
import {BARE, fitSeats, pileShapes, pilesWidth, SEAT, Size, WITH_PLACEMATS} from '../fit';
import {airFrames, flightOf, Pose, RUSH, touchdown} from '../motion/flight';
import {land} from '../motion/landing';
import {Leave, leaveOf} from '../motion/leave';
import {LIFT, openAfter, Side, stackedAfter, turnsAfter, turnToPile} from '../motion/reveal';
import {trail} from '../motion/trail';
import {hasVoted, Player, TableStore} from '../table.store';
import {PilesComponent} from './piles.component';
import {ThinkingComponent} from './thinking.component';

type Phase = 'seats' | 'piles';
type Start = { place: Pose; width: number; side: Side };

@Component({
  selector: 'guess-field',
  imports: [CardBackDirective, PilesComponent, PlacematComponent, ThinkingComponent],
  host: {class: 'relative block min-h-0 min-w-0 flex-1', role: 'region', 'aria-label': 'Table'},
  styles: `
    .light-text { --on-table-turn: #ffc2b2; --on-table-runner: var(--color-stone-100); }
    [data-card] { transition: translate var(--lift) ease-in-out, scale var(--lift) ease-in-out; }
    .name { transition: opacity .25s; }
    .lifted [data-card] { translate: 0 -8px; scale: 1.07; }
    .lifted .name { opacity: 0; }
    .vacant [data-card] { visibility: hidden; }
    .vacant::before { content: ''; position: absolute; inset: 0; border: 2px dashed var(--on-table-line); border-radius: calc(var(--card) * .14); }
    .deal { animation: deal .45s cubic-bezier(.2,1.4,.4,1); }
    @keyframes deal { from { transform: translateY(-18px) rotate(-8deg) scale(.8); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) {
      [data-card], .name { transition: none; }
      .deal { animation: none; }
    }
  `,
  template: `
    @if (phase() === 'piles') {
      <guess-piles [field]="size()"/>
    } @else {
      <ul class="absolute inset-0 m-auto flex flex-wrap content-center justify-center pt-(--around)" [class.lifted]="lifted()" [style]="fit()" [style.--lift.ms]="LIFT">
        @for (player of table.players(); track player.userId) {
          @let vote = player.vote;
          @let mat = placemat();
          @let canTakeBack = player.self && vote.type === 'VOTED' && table.canPlay();
          <li [attr.data-seat]="player.userId" class="relative flex w-[calc(var(--card)+var(--pad))] flex-col items-center gap-[calc(var(--around)+4px)]">
            <guess-placemat [gone]="lifted()" [style.transform]="'rotate(' + tilt(player) + 'deg)'"/>
            <div [class]="'seat relative h-[calc(var(--card)*1.4)] w-(--card) ' + (canTakeBack ? 'cursor-pointer' : '')"
                 [class.light-text]="mat.type === 'LAID' && mat.lightText && !table.revealed()"
                 [attr.data-my-slot]="player.self ? '' : null"
                 [attr.title]="canTakeBack ? 'Take it back' : null"
                 (click)="player.self && takenBack.emit()"
                 [style.transform]="'rotate(' + tilt(player) + 'deg)'">
              @if (vote.type === 'VOTED') {
                <div data-card [class]="'relative size-full ' + (player.self ? '' : 'deal')">
                  @if (player.self) {
                    <div class="absolute inset-0 grid place-items-center rounded-[calc(var(--card)*.14)] border border-stone-200 bg-white font-bricolage text-[calc(var(--card)*.42)] font-semibold dark:border-stone-300 dark:bg-paper-dark dark:text-stone-900">
                      <span class="absolute top-[6%] left-[9%] text-[max(9px,calc(var(--card)*.15))] leading-none text-stone-400">{{ vote.estimate }}</span>
                      {{ vote.estimate }}
                    </div>
                  } @else {
                    <div class="absolute inset-0" [guessCardBack]="player.cardBack"></div>
                  }
                </div>
              } @else if (!table.revealed() && !player.self) {
                <guess-thinking/>
              } @else {
                <div [class]="'grid size-full place-items-center rounded-[calc(var(--card)*.14)] border-2 border-dashed ' + (onPlacemat() && !table.revealed() ? 'border-transparent' : player.self ? 'border-on-table-turn/60 bg-coral/5' : 'border-on-table-line')">
                  @if (table.revealed()) {
                    <span class="text-lg text-on-table-faint">–</span>
                  } @else {
                    <span class="text-center text-[max(10px,calc(var(--card)*.14))] leading-tight font-semibold text-on-table-turn">Your<br>turn</span>
                  }
                </div>
              }
            </div>
            <span [class]="'name h-5 w-full truncate text-center text-xs leading-5 @xl:text-sm @xl:leading-5 ' + (player.self ? 'font-semibold text-on-table-coral' : 'text-on-table-name')" [title]="player.username">
              {{ player.self ? 'You' : player.username }}
            </span>
          </li>
        }
      </ul>
    }
  `
})
export class FieldComponent {
  takenBack = output<void>();

  protected readonly table = inject(TableStore);
  private readonly tabletop = inject(TabletopStore);
  private readonly sounds = inject(TableSounds);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  readonly phase = signal<Phase>('seats');
  protected readonly lifted = computed(() => this.phase() === 'seats' && !prefersReducedMotion() &&
    (this.table.revealed() || (this.table.reveal().type === 'RUNNING' && !this.table.moving())));
  private liftedAt = 0;
  private gathering = 0;
  private opening = 0;
  private readonly rushes = new Set<() => void>();
  private readonly waiting = new Map<string, { element: HTMLElement; leaves: number }>();

  protected readonly LIFT = LIFT;
  protected readonly placemat = this.tabletop.placemat;
  protected readonly onPlacemat = computed(() => this.placemat().type === 'LAID');
  protected readonly size = signal<Size>({width: 0, height: 0});
  private readonly seats = computed(() => {
    const spacing = this.onPlacemat() ? WITH_PLACEMATS : BARE;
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
  readonly taken = computed(() => this.phase() === 'piles' ? pilesWidth(pileShapes(this.table.piles()), this.size()) : this.seats().withPlacemats);

  constructor() {
    const measure = () => this.size.set({width: this.host.clientWidth, height: this.host.clientHeight});
    const observer = new ResizeObserver(measure);
    afterNextRender(() => {
      measure();
      observer.observe(this.host);
    });
    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      this.stopReveal();
    });

    let before = new Map<string, Vote>();
    effect(() => {
      const players = this.table.inRound();
      untracked(() => {
        for (const {userId, self, vote} of players) {
          const last = before.get(userId);
          if (self || !last || vote.type === 'NOT_VOTED' || isVoteFor(last, vote.estimate)) continue;
          this.flyIn(userId, vote.trick ?? 'GLIDE', last.type === 'VOTED');
        }
        before = new Map(players.map(({userId, vote}) => [userId, vote]));
      });
    });

    effect(() => {
      if (this.table.cutShort()) untracked(() => this.rushes.forEach(rush => rush()));
    });

    const seated = computed(() => this.table.players().map(player => player.userId).join());
    effect(() => {
      seated();
      untracked(() => this.moveOver());
    });

    effect(() => {
      if (this.lifted()) this.liftedAt = performance.now();
    });

    let first = true;
    effect(() => {
      const revealed = this.table.revealed();
      untracked(() => {
        if (!revealed) this.toSeats();
        else if (first || !this.table.sawReveal()) this.toPiles();
        else if (prefersReducedMotion()) {
          this.toPiles();
          this.sounds.cardsTurnOver([0]);
          this.celebrate();
        } else if (this.phase() === 'seats') this.gathering = window.setTimeout(() => this.gather(), Math.max(0, this.liftedAt + LIFT - performance.now()));
        first = false;
      });
    });
  }

  readonly mySeat = () => this.host.querySelector<HTMLElement>('[data-my-slot]');

  private seatOf(userId: string) {
    return this.host.querySelector<HTMLElement>(`[data-seat="${userId}"] .seat`);
  }

  private toSeats() {
    this.stopReveal();
    this.phase.set('seats');
  }

  private toPiles() {
    this.stopReveal();
    this.phase.set('piles');
    this.sounds.cardsGathered();
    this.table.openCards();
  }

  private stopReveal() {
    clearTimeout(this.gathering);
    clearTimeout(this.opening);
  }

  private gather() {
    const starts = this.starts();
    this.phase.set('piles');
    afterNextRender(() => {
      this.sounds.cardsGathered();
      const cards = [...this.host.querySelectorAll<HTMLElement>('[data-pile-card]')];
      const places = cards.map(card => poseOf(card, card));
      cards.forEach((card, i) => {
        const start = starts.get(card.dataset['pileCard']!);
        if (start) turnToPile(card, {...start.place, scale: start.width / card.offsetWidth}, places[i]!, start.side, i, cards.length);
      });
      this.sounds.cardsTurnOver(cards.flatMap((card, i) => card.dataset['estimate'] ? [turnsAfter(i, cards.length)] : []));
      this.celebrate();
      this.opening = window.setTimeout(() => this.table.openCards(), openAfter(cards.length));
    }, {injector: this.injector});
  }

  private celebrate() {
    const [agreed, ...others] = this.table.votePiles();
    if (agreed && agreed.cards.length > 1 && !others.length) this.sounds.everyoneAgrees(stackedAfter(agreed.cards.length - 1, this.table.inRound().length));
  }

  private starts() {
    const starts = new Map<string, Start>();
    for (const {userId, self, vote, cardBack} of this.table.players()) {
      const seat = this.seatOf(userId);
      if (!seat) continue;
      const card = seat.querySelector<HTMLElement>('[data-card]');
      const lift = card ? Number.parseFloat(getComputedStyle(card).scale) || 1 : 1;
      starts.set(userId, {
        place: poseOf(card ?? seat, seat),
        width: seat.offsetWidth * lift,
        side: vote.type === 'VOTED' && !self ? {type: 'FACE_DOWN', cardBack} : {type: 'FACE_UP'},
      });
    }
    return starts;
  }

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

  private places() {
    const places = new Map<string, DOMRect>();
    this.host.querySelectorAll<HTMLElement>('[data-seat]').forEach(seat => {
      places.set(seat.dataset['seat']!, seat.getBoundingClientRect());
    });
    return places;
  }

  private flyIn(userId: string, thrown: Trick, again: boolean) {
    if (prefersReducedMotion()) {
      this.sounds.cardComes(userId);
      return queueMicrotask(() => this.sounds.cardLanded(userId, this.seatOf(userId), thrown));
    }
    if (document.hidden) return;
    const arrives = this.table.arriving();
    afterNextRender(() => {
      const seat = this.seatOf(userId);
      const card = seat?.querySelector<HTMLElement>('[data-card]');
      const table = this.host.closest<HTMLElement>('guess-table');
      const felt = this.host.closest<HTMLElement>('[data-felt]');
      if (!seat || !card || !table || !felt) return arrives(0);
      const caught = again ? this.catchUp(seat) : null;
      [card, seat].forEach(element => element.getAnimations().forEach(animation => animation.cancel()));
      const box = seat.getBoundingClientRect();
      const around = felt.getBoundingClientRect();
      const at = {x: box.left + box.width / 2, y: box.top + box.height / 2};
      const from = {x: around.left + around.width / 2 + (hash(userId) % 5 - 2) * 40, y: table.getBoundingClientRect().bottom + box.height / 2, rotation: 0, scale: 1.1};
      const side = from.x > at.x ? -1 : 1;
      const {offsetWidth: width, offsetHeight: height} = seat;
      const trick = this.table.cutShort() ? 'GLIDE' : thrown;
      const flight = flightOf({
        trick,
        from,
        to: {...at, rotation: tiltOf(userId), scale: 1},
        width,
        height,
        side: trick === 'WARP' ? -side : side,
        launch: {x: side * 0.6, y: -0.8},
        walls: around,
      });
      const {duration, twin} = flight;
      const cardBack = this.table.players().find(player => player.userId === userId)?.cardBack ?? null;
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
        if (caught) send(caught, 0);
        if (lies) waits.element.remove();
        if (!caught || lies) {
          const {element, animation, wait} = send({...at, rotation: tiltOf(userId), scale: 1}, duration);
          this.waiting.set(userId, {element, leaves: performance.now() + wait});
          leaves.push(animation);
        }
      }
      arrives(duration);
      this.sounds.cardComes(userId);

      const rush = () => {
        const left = duration - Number(inAir.currentTime ?? 0);
        if (left <= RUSH) return;
        endTrail();
        inAir.updatePlaybackRate(left / RUSH);
        [...landing, ...leaves].forEach(animation => animation.currentTime = Number(animation.currentTime ?? 0) + left - RUSH);
        arrives(RUSH);
      };
      this.rushes.add(rush);
      if (this.table.cutShort()) rush();
      const landed = () => {
        endTrail();
        endTwin?.();
        this.rushes.delete(rush);
      };
      inAir.finished.then(() => {
        landed();
        this.sounds.cardLanded(userId, seat, trick);
      }, () => {
        landed();
        arrives(0);
      });
    }, {injector: this.injector});
  }

  private catchUp(seat: HTMLElement): Pose | null {
    const flying = seat.getAnimations().some(animation => animation.id === 'flight' && animation.playState === 'running');
    if (!flying) return null;
    return poseOf(seat, seat);
  }

  private flyOut(felt: HTMLElement, {at, duration}: Leave, to: Pose, wait: number, {width, height}: Size, cardBack: string | null) {
    const around = felt.getBoundingClientRect();
    const element = document.createElement('div');
    Object.assign(element.style, {...cardBackLook(cardBack), position: 'absolute', left: '0', top: '0', zIndex: '18', width: `${width}px`, height: `${height}px`, pointerEvents: 'none'});
    felt.appendChild(element);
    const animation = element.animate(
      airFrames(duration, t => at(t, to), {x: around.left + width / 2, y: around.top + height / 2}).map(({transform, easing}) => ({transform, easing}) as Keyframe),
      {duration, delay: wait, fill: 'both'}
    );
    const remove = () => element.remove();
    animation.finished.then(remove, remove);
    return {element, animation, wait};
  }

  private showTwin(seat: HTMLElement, felt: HTMLElement, cardBack: string | null) {
    const {offsetWidth: width, offsetHeight: height} = seat;
    const twin = document.createElement('div');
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

  protected tilt(player: Player) {
    return tiltOf(player.userId);
  }
}

function poseOf(element: HTMLElement, tilted: HTMLElement): Pose {
  const {left, top, width, height} = element.getBoundingClientRect();
  const {a, b} = new DOMMatrix(getComputedStyle(tilted).transform);
  return {x: left + width / 2, y: top + height / 2, rotation: (Math.atan2(b, a) * 180) / Math.PI, scale: 1};
}

const hash = (text: string) => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 360, 7);

const tiltOf = (userId: string) => hash(userId) % 7 - 3;
