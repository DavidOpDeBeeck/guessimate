import {Component, computed, input} from '@angular/core';
import {STICKER} from '../../../shared/ui/looks';
import {milestoneOf} from '../models/milestone';
import {count} from '../models/numbers';
import {NumberCardComponent} from './number-card.component';

const TILTS = [-2.5, 1.5, -1, 2, -1.5, 1, -2, 2.5];
/** Where the cards will lie. */
const EMPTY = ['', '', '', ''];

const CONFETTI = Array.from({length: 24}, (_, i) => {
  const angle = (i / 24) * Math.PI * 2;
  const reach = 130 + (i % 3) * 50;
  const color = ['bg-coral', 'bg-sunny', 'bg-stone-900 dark:bg-stone-100', 'bg-coral', 'bg-sunny', 'bg-stone-400'][i % 6];
  const style = `--x:${Math.round(Math.cos(angle) * reach * 1.5)}px;--y:${Math.round(Math.sin(angle) * reach - 30)}px;--turn:${(i % 2 ? 1 : -1) * (180 + i * 20)}deg;--delay:${700 + (i % 4) * 40}ms`;
  return {color, style};
});

/** A big number with a card for each digit. Only the digits that change turn over. */
@Component({
  selector: 'app-total',
  imports: [NumberCardComponent],
  host: {class: '@container block w-full'},
  styles: `
    .digits { --gap: clamp(4px, 1cqw, 12px); --card: min(9.5rem, 22dvh, (100cqw - 16px - (var(--n) + 1) * var(--gap)) / var(--n)); gap: var(--gap); }
    .digit { width: var(--card); height: calc(var(--card) * 1.4); animation: deal .45s cubic-bezier(.2,1.4,.4,1) backwards; animation-delay: calc(var(--i) * 70ms); }
    @keyframes deal { from { transform: translateY(-18px) rotate(-8deg) scale(.8); opacity: 0; } }
    .sticker { right: max(0px, (100cqw - var(--n) * (var(--card) + var(--gap))) / 2 - 1.5rem); animation: pop .5s .9s cubic-bezier(.2,1.6,.4,1) backwards; }
    @keyframes pop { from { opacity: 0; scale: .3; } }
    .confetti { position: absolute; left: 50%; top: 45%; width: 8px; height: 12px; border-radius: 2px; opacity: 0; animation: burst 1.3s cubic-bezier(.15,.7,.3,1) forwards; animation-delay: var(--delay); }
    @keyframes burst {
      0% { opacity: 1; transform: translate(-50%, -50%); }
      100% { opacity: 0; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) rotate(var(--turn)); }
    }
    @media (prefers-reduced-motion: reduce) {
      .digit, .sticker { animation: none; }
      .confetti { display: none; }
    }
  `,
  template: `
    <div class="digits relative flex justify-center" [style.--n]="digits().length">
      <span class="sr-only">{{ spoken() }}</span>
      <!-- Counted from the right, so each keeps its card when there's one more -->
      @for (digit of digits(); track digit.place; let i = $index) {
        <div [class]="'digit ' + (digit.startsGroup ? 'ml-[calc(var(--gap)*1.6)]' : '')" [style.--i]="i" aria-hidden="true">
          @if (digit.value) {
            <app-number-card class="size-full text-[calc(var(--card)*.62)]" [style.rotate.deg]="TILTS[digit.place % TILTS.length]" [value]="digit.value" [dealt]="200 + i * 90"/>
          } @else {
            <div class="size-full rounded-[14%/10%] border-2 border-dashed border-on-table-line"></div>
          }
        </div>
      }
      @if (milestone(); as milestone) {
        <span [class]="STICKER + ' sticker absolute -top-4 rotate-3 text-sm! @2xl:px-3 @2xl:text-lg!'">{{ milestone.label }}</span>
        @if (milestone.reached) {
          @for (piece of CONFETTI; track $index) {
            <span [class]="'confetti ' + piece.color" [style]="piece.style" aria-hidden="true"></span>
          }
        }
      }
    </div>
  `
})
export class TotalComponent {
  /** Null as long as it isn't known. */
  total = input.required<number | null>();

  protected readonly TILTS = TILTS;
  protected readonly STICKER = STICKER;
  protected readonly CONFETTI = CONFETTI;

  protected readonly spoken = computed(() => count(this.total() ?? 0));
  protected readonly milestone = computed(() => milestoneOf(this.total() ?? 0), {equal: (a, b) => a?.label === b?.label});
  protected readonly digits = computed(() => {
    const total = this.total();
    const digits = total === null ? EMPTY : [...String(total)];
    return digits.map((value, i) => {
      const place = digits.length - 1 - i;
      return {value, place, startsGroup: i > 0 && place % 3 === 2};
    });
  });
}
