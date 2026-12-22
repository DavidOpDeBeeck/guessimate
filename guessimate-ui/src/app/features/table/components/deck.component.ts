import {Component, computed, effect, inject} from '@angular/core';
import {CardBackDirective} from '../../../shared/ui/card-back.directive';
import {SessionStore} from '../../session/services/session.store';
import {TableStore} from '../table.store';
import {ReplayDirective} from '../../../shared/ui/replay.directive';

const MOST = 8;
const TILTS = [-6, 5, -2, 8, -7, 3, 6, -4];
const SHIFTS = [-4, 3, -1, 5, -5, 2, 4, -3];
/** From here on the clock's number is on red. */
const HURRY = 5;
/** Two taps on what looks like one button: the second would end what the first began. */
const DOUBLE_TAP = 500;

/** How much of the pile has gone after this much of the round, both from 0 to 1. It holds back a bit and hurries in the last seconds, so there's still a strip of it when the last one starts, however long the round. */
const gone = (time: number, seconds: number) => .7 * time + .3 * time ** (seconds * .6);
/** That same course from here to the end of the round, for the animation. */
const paceFrom = (time: number, seconds: number) => {
  const from = gone(time, seconds);
  const steps = Array.from({length: 61}, (_, i) => (gone(time + (1 - time) * i / 60, seconds) - from) / (1 - from));
  return `linear(${steps.map(step => step.toFixed(4)).join()})`;
};

/** The face-down cards stack up as people vote, and the pile runs out along with the round clock. Tap it to reveal, and then for a new round. */
@Component({
  selector: 'app-deck',
  imports: [CardBackDirective, ReplayDirective],
  host: {class: 'block'},
  styles: `
    .card { transform-origin: 50% 120%; transition: transform .35s cubic-bezier(.3,1.5,.5,1); transform: translate(var(--x, 0px), var(--y)) rotate(var(--r)); }
    button:not(:disabled):hover .card { transform: translateY(calc(var(--y) - 6px)) rotate(var(--fan)); }
    .drop { animation: drop .45s cubic-bezier(.3,1.5,.5,1) both; }
    @keyframes drop { from { translate: 0 var(--fall, -40px); opacity: 0; scale: 1.15; } to { translate: 0 0; opacity: 1; scale: 1; } }
    .ready { animation: ready 1.8s ease-in-out infinite; }
    @keyframes ready { 0%, 100% { transform: none; } 10% { transform: translateY(-5px) rotate(-2deg); } 20% { transform: none; } 28% { transform: translateY(-2px) rotate(1deg); } 36% { transform: none; } }
    /* What's left of the time: the top goes first. Safari only redraws what's inside this box, so all cards have to fit in it, also fanned out. */
    /* A card that comes in meanwhile lands on the spot: falling from above, it would be cut off. */
    .left { --fall: 0; animation: left var(--ms) var(--pace) both; }
    /* From the top corners of the pile to its bottom ones, so the cards run out during all of the time */
    @keyframes left { from { clip-path: inset(calc(var(--top) + var(--from) * (100% - var(--bottom) - var(--top))) 0 0); } to { clip-path: inset(calc(100% - var(--bottom)) 0 0); } }
    .faded { animation: faded .3s; }
    @keyframes faded { from { opacity: 0; } }
    .pop { animation: pop .3s cubic-bezier(.3,1.6,.5,1); }
    @keyframes pop { from { scale: 1.3; } }
    .tag { animation: tag .35s cubic-bezier(.3,1.7,.5,1) both; }
    @keyframes tag { from { transform: scale(.4) rotate(8deg); } to { transform: rotate(8deg); } }
    /* Stuck on once the cards lie there */
    .sticker { animation: sticker .35s .3s cubic-bezier(.3,1.7,.5,1) both; }
    @keyframes sticker { from { scale: .4; opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .drop, .ready, .tag, .sticker, .pop, .faded { animation: none; } }
  `,
  template: `
    @if (table.revealed()) {
      <button type="button" (click)="press()" class="group flex cursor-pointer flex-col items-center gap-1 @4xl:gap-3">
        <span class="relative block h-14 w-10 @4xl:h-24 @4xl:w-[4.3rem]">
          @for (tilt of FRESH; track tilt; let i = $index) {
            <span [appCardBack]="cardBack()" class="card drop absolute inset-0" [style.animation-delay]="i * 90 + 'ms'"
                  [style]="'--y:' + -i * 3 + 'px;--r:' + tilt + 'deg;--fan:' + tilt * 4 + 'deg'"></span>
          }
          <span class="absolute inset-0 grid -translate-y-1 place-items-center @4xl:-translate-y-1.5">
            <span class="sticker grid size-8 -rotate-8 place-items-center rounded-full border-2 border-white bg-sunny text-stone-900 shadow-[0_3px_7px_-2px_rgba(0,0,0,.45)] @4xl:size-12 @4xl:border-3">
              <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
                   class="size-[1.45rem] transition-transform duration-500 group-hover:rotate-360 motion-reduce:transition-none @4xl:size-[2.1rem]">
                <path d="M18.6 15.2A7.3 7.3 0 1 1 16.2 6" fill="none" stroke-width="4"/>
                <path d="M20.6 2.6v8.2h-8.2z" stroke-width="2"/>
              </svg>
            </span>
          </span>
        </span>
        <span class="font-bricolage text-sm font-semibold whitespace-nowrap">New round</span>
      </button>
    } @else {
      <button type="button" (click)="press()" [disabled]="!table.canReveal()" [attr.aria-label]="'Reveal, ' + table.votesRemaining() + ' left'"
              class="flex cursor-pointer flex-col items-center gap-1 disabled:cursor-default @4xl:gap-3">
        @let seconds = table.secondsLeft();
        <span [class]="'relative block h-14 w-10 @4xl:h-24 @4xl:w-[4.3rem] ' + (allIn() && seconds === null ? 'ready' : '')">
          @if (!stack().length) {
            <span class="absolute inset-0 rounded-xl border-2 border-dashed border-stone-300 dark:border-stone-700"></span>
          }
          @if (seconds !== null) {
            <!-- Where the pile was, so you still see how many cards there are. Plain shapes, as they are cheap to draw -->
            <span class="absolute inset-0 opacity-15">
              @for (card of stack(); track card.id) {
                <span class="card faded absolute inset-0 rounded-[14%/10%] border-2 border-stone-300 bg-stone-500" [style]="card.place"></span>
              }
            </span>
          }
          <!-- The pile is the round clock: it runs out from the top, on any table and any back -->
          <span [appReplay]="clock()" [class]="'pointer-events-none absolute -inset-x-20 -top-5 -bottom-8 ' + (clock() ? 'left' : '')" [style]="clock()" [style.--top.px]="16 - rise()" [style.--bottom.px]="stack().length ? 29 : 32">
            <span class="absolute inset-x-20 top-5 bottom-8">
              @for (card of stack(); track card.id) {
                <span [appCardBack]="card.back" class="card drop absolute inset-0" [style]="card.place"></span>
              } @empty {
                @if (seconds !== null) {
                  <span class="absolute inset-0 rounded-xl bg-stone-300 dark:bg-stone-600"></span>
                }
              }
            </span>
          </span>
          @if (seconds !== null) {
            <span class="absolute inset-0 grid -translate-y-1 place-items-center @4xl:-translate-y-1.5">
              <span [class]="'pop grid size-7 place-items-center rounded-full border-2 border-white font-bricolage text-base leading-none font-bold tabular-nums shadow-[0_3px_7px_-2px_rgba(0,0,0,.45)] transition-colors duration-300 @4xl:size-12 @4xl:border-3 @4xl:text-[1.65rem] ' +
                             (seconds <= HURRY ? 'bg-coral-text text-white' : 'bg-sunny text-stone-900')">
                <span [appReplay]="seconds" [class]="seconds <= HURRY ? 'pop' : ''">{{ seconds }}</span>
              </span>
            </span>
          }
          @if (table.canReveal()) {
            @let left = revealing() ? 0 : table.votesRemaining();
            <!-- On the corner of the top card, clear of the number on it -->
            <span [appReplay]="left" [style.top.px]="-rise() - 13"
                  [class]="'tag absolute -right-3 z-10 rounded-md px-1.5 py-0.5 font-bricolage text-[11px] font-semibold whitespace-nowrap tabular-nums shadow-[0_2px_6px_-2px_rgba(0,0,0,.3)] @4xl:-right-7 ' +
                           (left ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900' : 'bg-sunny text-stone-900')">{{ left ? left + ' left' : 'All in' }}</span>
          }
        </span>
        <span [class]="'font-bricolage text-sm font-semibold whitespace-nowrap transition ' + (table.canReveal() ? '' : 'text-stone-400 dark:text-stone-600')">
          {{ revealing() ? 'Revealing' : table.canReveal() ? 'Tap to reveal' : 'Cards land here' }}
        </span>
        @if (table.lobby().configuration.autoReveal) {
          <!-- It keeps its room, so nothing moves -->
          <span [class.invisible]="!table.canReveal() || revealing()" class="-mt-1 text-xs whitespace-nowrap text-stone-500 @4xl:-mt-2.5 dark:text-stone-400">or when everyone’s in</span>
        }
      </button>
    }
  `
})
export class DeckComponent {
  protected readonly table = inject(TableStore);

  protected readonly cardBack = inject(SessionStore).cardBack;

  protected readonly HURRY = HURRY;
  protected readonly FRESH = [-4, 2, -1];
  protected readonly allIn = computed(() => this.table.canReveal() && !this.table.votesRemaining());

  /** Everyone's in, and the countdown runs. */
  protected readonly revealing = computed(() => this.table.revealsAt() !== null);

  private readonly size = computed(() => Math.min(MOST, this.table.votes()));
  /** How far each card lies above the one below; closer together in a tall stack, so it never reaches the seats. */
  private readonly step = computed(() => Math.min(3, 12 / Math.max(1, this.size() - 1)));
  /** How far the top card lies above the bottom one. */
  protected readonly rise = computed(() => Math.max(0, this.size() - 1) * this.step());
  protected readonly stack = computed(() => this.table.thrown().slice(-MOST).map(({userId, cardBack}, i) => ({
    id: userId,
    back: cardBack,
    place: `--x:${SHIFTS[i]}px;--y:${-i * this.step()}px;--r:${TILTS[i]}deg;--fan:${(i - (this.size() - 1) / 2) * 11}deg`
  })));

  /** How much of the time has gone and what's left, for the animation to carry on from. Only changes with the clock itself. */
  protected readonly clock = computed(() => {
    const at = this.table.expiresAt();
    const revealsAt = this.table.revealsAt();
    if (at === null && revealsAt === null) return '';
    const seconds = this.table.timerSeconds();
    const total = seconds * 1000;
    const left = at === null ? total : Math.min(total, Math.max(0, at - Date.now()));
    const time = total ? 1 - left / total : 0;
    const from = total ? gone(time, seconds) : 0;
    // The countdown takes over from the round clock, and runs out the rest
    if (revealsAt !== null) return `--from:${from};--ms:${Math.max(0, revealsAt - Date.now())}ms;--pace:linear`;
    if (!left) return '--from:1;--ms:0ms;--pace:linear';
    return `--from:${from};--ms:${left}ms;--pace:${paceFrom(time, seconds)}`;
  });

  private changed = 0;

  constructor() {
    // A round can also end by itself, right under your finger
    effect(() => {
      this.table.revealed();
      this.changed = performance.now();
    });
  }

  protected press() {
    if (performance.now() - this.changed < DOUBLE_TAP) return;
    this.changed = performance.now();
    if (this.table.revealed()) this.table.startRound();
    else this.table.reveal();
  }
}
