import {Component, computed, input} from '@angular/core';
import {BadgeDirective} from '../../../shared/ui/badge.directive';
import {ConfettiComponent} from '../../../shared/ui/confetti.component';
import {milestoneOf} from '../models/milestone';
import {count} from '../models/numbers';
import {NumberCardComponent} from './number-card.component';

const TILTS = [-2.5, 1.5, -1, 2, -1.5, 1, -2, 2.5];
const EMPTY = ['', '', '', ''];

@Component({
  selector: 'guess-total',
  imports: [BadgeDirective, ConfettiComponent, NumberCardComponent],
  host: {class: '@container block w-full'},
  styles: `
    .digits { --gap: clamp(4px, 1cqw, 12px); --card: min(9.5rem, 22dvh, (100cqw - 16px - (var(--n) + 1) * var(--gap)) / var(--n)); gap: var(--gap); }
    .milestone { right: max(0px, (100cqw - var(--n) * (var(--card) + var(--gap))) / 2 - 1.5rem); animation: pop .5s .9s cubic-bezier(.2,1.6,.4,1) backwards; }
    @keyframes pop { from { opacity: 0; scale: .3; } }
    @media (prefers-reduced-motion: reduce) { .milestone { animation: none; } }
  `,
  template: `
    <div class="digits relative flex justify-center" [style.--n]="digits().length">
      <span class="sr-only">{{ spoken() }}</span>
      @for (digit of digits(); track digit.place; let i = $index) {
        <div [class]="'h-[calc(var(--card)*1.4)] w-(--card) motion-safe:animate-deal ' + (digit.startsGroup ? 'ml-[calc(var(--gap)*1.6)]' : '')" [style.animation-delay.ms]="i * 70" aria-hidden="true">
          @if (digit.value) {
            <guess-number-card class="size-full text-[calc(var(--card)*.62)]" [style.rotate.deg]="TILTS[digit.place % TILTS.length]" [value]="digit.value" [dealt]="200 + i * 90"/>
          } @else {
            <div class="size-full rounded-[14%/10%] border-2 border-dashed border-on-table-line"></div>
          }
        </div>
      }
      @if (milestone(); as milestone) {
        <span guessBadge class="milestone absolute -top-4 rotate-3 text-sm! @2xl:px-3 @2xl:text-lg!">{{ milestone.label }}</span>
        @if (milestone.reached) {
          <guess-confetti class="top-[45%]" size="LARGE"/>
        }
      }
    </div>
  `
})
export class TotalComponent {
  total = input.required<number | null>();

  protected readonly TILTS = TILTS;

  protected readonly spoken = computed(() => {
    const total = this.total();
    return total === null ? '' : count(total);
  });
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
