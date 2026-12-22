import {Component, computed, input} from '@angular/core';
import {compact, count, plural} from '../models/numbers';
import {NumberCardComponent} from './number-card.component';

/** Where the piles will lie. */
const EMPTY = Array<number>(8).fill(0);
/** The most cards in a pile, or you can't tell them apart. */
const MOST = 12;
/** A few cards aren't spread out as if they were many, in pixels. */
const APART = 9;
/** How big a number is written, by how long the longest one is. */
const WRITTEN = [.5, .5, .5, .42, .35];

/** A pile of cards for each week, as thick as its number, which is on the top card. The last one still grows. */
@Component({
  selector: 'app-weeks',
  imports: [NumberCardComponent],
  host: {class: '@container block'},
  styles: `
    ol { --thick: 4rem; --gap: clamp(3px, .9cqw, 14px); --card: min(3.9rem, (100cqw - 7 * var(--gap)) / 8); column-gap: var(--gap); min-height: calc(var(--card) * 1.4 + var(--thick) + 1.5rem); }
    @container (min-width: 32rem) { ol { --thick: 4.8rem; } }
    .card { position: absolute; bottom: 0; width: var(--card); height: calc(var(--card) * 1.4); transition: translate .6s cubic-bezier(.3,1.2,.5,1); animation: grow .7s cubic-bezier(.2,.9,.3,1) backwards; animation-delay: calc(var(--i) * 45ms); }
    @keyframes grow { from { translate: 0 0; opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .card { animation: none; transition: none; } }
  `,
  template: `
    <ol class="flex items-end justify-center">
      @for (pile of piles(); track $index; let i = $index) {
        <li class="flex w-(--card) flex-col items-center" [style.--i]="i" [title]="weeks() ? pile.name : ''">
          <span class="sr-only">{{ weeks() ? pile.name : '' }}</span>
          <div class="relative w-(--card)" [style.height]="'calc(var(--card) * 1.4 + ' + pile.top + ')'" aria-hidden="true">
            @if (pile.count) {
              @for (height of pile.under; track $index) {
                <span class="card rounded-[14%/10%] border border-stone-300/80 bg-white dark:border-stone-400 dark:bg-paper-dark" [style.translate]="lean(i, $index) + 'px calc(' + height + ' * -1)'"></span>
              }
              <app-number-card class="card" [marked]="$last" [value]="pile.written" [style.translate]="'0 calc(' + pile.top + ' * -1)'" [style.font-size]="'calc(var(--card) * ' + size() + ')'"/>
            } @else {
              <span class="absolute inset-0 rounded-[14%/10%] border-2 border-dashed border-on-table-line"></span>
            }
          </div>
          <span [class]="'mt-2 h-4 text-xs leading-4 whitespace-nowrap text-on-table-soft @lg:text-sm ' + ($first ? 'self-start' : '')" aria-hidden="true">{{ !weeks() ? '' : $first ? pile.when : $last ? 'Now' : '' }}</span>
        </li>
      }
    </ol>
  `
})
export class WeeksComponent {
  /** How many new tables, the last seven days at the end. Null as long as they aren't known. */
  weeks = input.required<number[] | null>();

  protected readonly piles = computed(() => {
    const weeks = this.weeks() ?? EMPTY;
    const highest = Math.max(1, ...weeks);
    const most = Math.min(highest, MOST);
    const heightOf = (cards: number) => `min(${APART * cards}px, var(--thick) * ${cards / most})`;
    return weeks.map((tables, i) => {
      const ago = weeks.length - 1 - i;
      const when = ago ? `${ago} ${plural(ago, 'week', 'weeks')} ago` : 'The last 7 days';
      const under = highest > MOST ? Math.round(tables / highest * MOST) : Math.max(0, tables - 1);
      return {
        count: tables, when,
        name: `${when}: ${count(tables)} new ${plural(tables, 'table', 'tables')}`,
        written: compact(tables),
        under: Array.from({length: under}, (_, card) => heightOf(card)),
        top: under ? heightOf(under) : '0px',
      };
    });
  });
  protected readonly size = computed(() => WRITTEN[Math.max(...this.piles().map(pile => pile.written.length))]);

  /** Nobody stacks them quite straight. */
  protected lean(pile: number, card: number) {
    return ((pile * 7 + card * 5) % 5 - 2) * .6;
  }
}
