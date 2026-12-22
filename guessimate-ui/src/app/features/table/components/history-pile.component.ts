import {Component, computed, inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {outcome} from '../../../shared/estimation/outcome';
import {TableStore} from '../table.store';

const LEAN = [-9, 6, -2];

/** The rounds played, on a pile across from the deck: the way to History. */
@Component({
  selector: 'app-history-pile',
  imports: [RouterLink],
  host: {class: 'block w-fit'},
  styles: `
    .played { transform: rotate(var(--lean)); transition: transform .3s cubic-bezier(.3,1.5,.5,1); animation: played .5s cubic-bezier(.2,1.3,.4,1); }
    a:hover .played { transform: translateX(calc(var(--shift) * 1px)) rotate(calc(var(--lean) * 1.8)); }
    @keyframes played { from { opacity: 0; transform: translate(60px, -120px) rotate(40deg) scale(1.5); } }
    @media (prefers-reduced-motion: reduce) { .played { animation: none; transition: none; } }
  `,
  template: `
    <a routerLink="history" data-opens="history" title="History" class="flex cursor-pointer flex-col items-center gap-1 @4xl:gap-3">
      <span class="relative block h-14 w-10 @4xl:h-24 @4xl:w-[4.3rem]">
        @for (round of rounds(); track round.id; let i = $index) {
          <span data-played [style.--lean]="LEAN[i] + 'deg'" [style.--shift]="LEAN[i]"
                [class]="'played absolute inset-0 grid place-items-center rounded-lg border border-stone-200 bg-white font-bricolage font-semibold text-stone-900 shadow-[0_3px_8px_-5px_rgba(0,0,0,.5)] @4xl:rounded-xl dark:border-stone-300 dark:bg-paper-dark ' +
                         (round.label.length > 2 ? 'text-sm @4xl:text-2xl' : 'text-xl @4xl:text-4xl')">{{ round.label }}</span>
        } @empty {
          <span class="absolute inset-0 rounded-lg border-2 border-dashed border-on-table-line @4xl:rounded-xl"></span>
        }
      </span>
      <span class="font-bricolage text-sm font-semibold">History</span>
    </a>
  `
})
export class HistoryPileComponent {
  private readonly table = inject(TableStore);

  protected readonly LEAN = LEAN;
  /** The newest last, on top. */
  protected rounds = computed(() => this.table.history().slice(0, 3).reverse()
    .map(estimation => ({id: estimation.estimationId, label: outcome(estimation).label})));
}
