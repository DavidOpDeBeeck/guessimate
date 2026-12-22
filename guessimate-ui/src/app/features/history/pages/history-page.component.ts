import {Component, computed, inject, signal} from '@angular/core';
import {interval} from 'rxjs';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {SessionStore} from '../../session/services/session.store';
import {CardBackDirective} from '../../../shared/ui/card-back.directive';
import {topInsights} from '../../../shared/estimation/insights';
import {InsightsComponent} from '../../../shared/estimation/insights.component';
import {outcome} from '../../../shared/estimation/outcome';

const CARD_TILTS = [-2.5, 1.5, -1, 2, -1.5, 1, -2, 2.5];
const STICKER_TILTS = ['-rotate-6', 'rotate-3', '-rotate-2'];
const stickerTilt = (i: number) => STICKER_TILTS[i % STICKER_TILTS.length]!;

/** Past rounds: each as its result card and a small hand with counts. */
@Component({
  selector: 'app-history-page',
  imports: [CardBackDirective, InsightsComponent],
  host: {class: 'my-auto block motion-safe:animate-page'},
  template: `
    @if (rounds().length) {
      <ol class="flex flex-col">
        <!-- Below the last one there's room to unfold an insight -->
        @for (round of rounds(); track round.id; let i = $index) {
          <li class="flex items-start gap-4 border-b border-dashed border-stone-300 py-5 first:pt-1 last:border-0 last:pb-10 @xl:gap-6 dark:border-stone-700">
            <div [class]="'grid h-[4.2rem] w-12 shrink-0 place-items-center rounded-xl bg-white font-bricolage font-semibold shadow-[0_4px_10px_-6px_rgba(0,0,0,.45)] @xl:h-[5.6rem] @xl:w-16 dark:bg-paper-dark dark:text-stone-900 ' +
                   (round.label.length > 3 ? 'text-base @xl:text-lg ' : 'text-2xl @xl:text-3xl ') + (round.top ? 'border-2 border-coral' : 'border border-stone-200 dark:border-stone-300')"
                 [style.rotate.deg]="cardTilt(i)">{{ round.label }}</div>
            <div class="min-w-0 flex-1">
              <span class="block truncate font-bricolage text-lg leading-7 font-semibold">{{ round.title }}</span>
              <div class="mt-3.5 flex flex-wrap items-end gap-x-3 gap-y-4">
                @for (card of round.ranked; track card.card; let j = $index) {
                  <div class="relative" [style.rotate.deg]="cardTilt(i + j)">
                    <div [class]="'grid h-10 w-7 place-items-center rounded-md bg-white font-bricolage text-[13px] font-semibold shadow-[0_2px_4px_-2px_rgba(0,0,0,.3)] dark:bg-paper-dark dark:text-stone-900 ' +
                           (card.votes === round.top ? 'border-[1.5px] border-coral' : 'border border-stone-200 dark:border-stone-300')">{{ card.card }}</div>
                    <span [class]="'absolute -top-2 -right-2 grid size-4 place-items-center rounded-full text-[9px] font-bold tabular-nums ' +
                            (card.votes === round.top ? 'bg-coral-text text-white' : 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900')">{{ card.votes }}</span>
                  </div>
                }
              </div>
            </div>
            <!-- The time sits in the same corner of every row; insights stack under it -->
            <div class="flex min-w-16 shrink-0 flex-col items-end gap-2 @xl:w-40">
              <time [attr.datetime]="round.timestamp" class="text-xs leading-7 whitespace-nowrap text-stone-500 tabular-nums dark:text-stone-400">{{ ago(round.timestamp) }}</time>
              <app-insights class="relative z-0 items-end gap-2 transition-[z-index] duration-240 data-open:z-10" [insights]="round.insights" [tilts]="round.tilts"/>
            </div>
          </li>
        }
      </ol>
    } @else {
      <div class="flex flex-col items-center gap-4 py-10 text-center">
        <div class="relative h-24 w-16">
          <div class="absolute inset-0 -rotate-6 rounded-xl border-2 border-dashed border-stone-300 dark:border-stone-700"></div>
          <div class="absolute inset-0 rotate-6" [appCardBack]="cardBack()"></div>
        </div>
        <div>
          <p class="font-bricolage text-xl font-semibold">No rounds yet</p>
          <p class="mt-1 text-sm text-stone-500 dark:text-stone-400">Revealed rounds land here.</p>
        </div>
      </div>
    }
  `
})
export class HistoryPageComponent {

  private readonly store = inject(SessionStore);
  private readonly now = signal(Date.now());

  protected readonly cardBack = this.store.cardBack;
  protected readonly rounds = computed(() =>
    this.store.estimations().map((estimation, i) => ({
      id: estimation.estimationId,
      timestamp: estimation.timestamp,
      insights: topInsights(estimation.insights),
      tilts: [stickerTilt(i), stickerTilt(i + 1)],
      ...outcome(estimation)
    }))
  );

  constructor() {
    interval(15_000).pipe(takeUntilDestroyed()).subscribe(() => this.now.set(Date.now()));
  }

  protected cardTilt(i: number): number {
    return CARD_TILTS[i % CARD_TILTS.length]!;
  }

  protected ago(timestamp: string): string {
    const minutes = Math.round((this.now() - new Date(timestamp).getTime()) / 60_000);
    if (minutes < 1) {
      return 'just now';
    }
    if (minutes < 60) {
      return `${minutes} min ago`;
    }
    const hours = Math.round(minutes / 60);
    if (hours < 24) {
      return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
    }
    const days = Math.round(hours / 24);
    return days === 1 ? '1 day ago' : `${days} days ago`;
  }
}
