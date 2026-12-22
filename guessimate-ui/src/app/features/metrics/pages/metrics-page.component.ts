import {Component, computed, inject} from '@angular/core';
import {LogoComponent} from '../../../shared/ui/logo.component';
import {TotalComponent} from '../components/total.component';
import {WeeksComponent} from '../components/weeks.component';
import {count, plural} from '../models/numbers';
import {MetricsStore} from '../services/metrics.store';

/** Who's playing now, all rounds ever played, and the new tables of each week. */
@Component({
  selector: 'app-metrics-page',
  imports: [LogoComponent, TotalComponent, WeeksComponent],
  providers: [MetricsStore],
  host: {class: '@container block'},
  template: `
    <main class="mx-auto flex min-h-dvh max-w-[100rem] flex-col">
      <header class="flex shrink-0 items-start gap-3.5 px-4 pt-3 @4xl:gap-5 @4xl:px-6 @4xl:pt-4">
        <app-logo class="mt-0.5"/>
        <div class="min-h-14 @4xl:min-h-22">
          <h1 class="font-bricolage text-[1.45rem] leading-[1.08] font-semibold tracking-tight text-balance @xl:text-4xl @4xl:text-5xl">{{ store.headline() }}</h1>
          <p class="mt-1.5 text-sm text-on-table-soft @xl:text-base @4xl:mt-2.5">{{ store.line() }}</p>
        </div>
      </header>

      @let metrics = store.metrics();
      <section class="flex flex-1 flex-col items-center justify-center gap-5 px-4 py-6 @3xl:gap-7">
        <app-total [total]="metrics?.completedEstimations ?? null"/>
        <p class="font-bricolage text-xl font-semibold @3xl:text-3xl">{{ metrics?.completedEstimations === 1 ? 'round' : 'rounds' }} played</p>
      </section>

      <section class="px-4 pb-5 @3xl:px-6 @3xl:pb-7">
        <app-weeks class="mx-auto w-full max-w-xl" [weeks]="metrics?.newLobbiesPerWeek ?? null"/>
        <!-- As high as its two lines, also before they're there -->
        <p class="mt-3 min-h-10 text-center text-sm @3xl:min-h-12 @3xl:text-base">
          @if (week(); as week) {
            <span class="block font-bricolage font-semibold">{{ week.news }}</span>
            <span class="block text-on-table-soft">{{ week.change }}</span>
          }
        </p>
      </section>
    </main>
  `
})
export class MetricsPageComponent {
  protected readonly store = inject(MetricsStore);

  /** The last seven days beside the seven before. */
  protected readonly week = computed(() => {
    const [before, now] = this.store.metrics()?.newLobbiesPerWeek.slice(-2) ?? [];
    if (before === undefined || now === undefined) return null;
    const news = `${now ? count(now) : 'No'} new ${plural(now, 'table', 'tables')} this week`;
    if (now === before) return {news, change: now ? 'As many as the week before' : 'None the week before either'};
    return {news, change: `${count(Math.abs(now - before))} ${now > before ? 'more' : 'fewer'} than the week before`};
  });
}
