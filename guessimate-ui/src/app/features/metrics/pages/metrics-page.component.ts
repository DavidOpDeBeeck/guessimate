import {Component, computed, inject} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {HttpClient} from '@angular/common/http';
import {toSignal} from '@angular/core/rxjs-interop';
import {catchError, EMPTY} from 'rxjs';
import {LobbyMetrics} from '../models/lobby-metrics.model';
import {LogoComponent} from '../../../shared/ui/logo.component';

@Component({
  selector: 'app-metrics-page',
  imports: [DecimalPipe, LogoComponent],
  host: {class: '@container block min-h-dvh'},
  template: `
    <main class="mx-auto flex max-w-4xl flex-col gap-8 px-4 pt-3 pb-10 @4xl:gap-12 @4xl:px-6 @4xl:pt-4">
      <div class="flex items-start gap-3.5 @4xl:gap-5">
        <app-logo class="mt-0.5"/>
        <div>
          <h1 class="font-bricolage text-[1.45rem] leading-[1.08] font-semibold tracking-tight @xl:text-4xl @4xl:text-5xl">Metrics</h1>
          <p class="mt-1.5 text-stone-500 @4xl:mt-2.5 dark:text-stone-400">Live overview of estimation activity.</p>
        </div>
      </div>

      @if (numbers(); as numbers) {
        <dl class="grid gap-3 motion-safe:animate-page @xl:grid-cols-3 @xl:gap-5">
          @for (number of numbers; track number.label) {
            <div class="flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-[0_6px_16px_-10px_rgba(0,0,0,.35)] @xl:flex-col-reverse @xl:justify-end @xl:px-4 @xl:py-9 @xl:text-center dark:border-stone-800 dark:bg-stone-900">
              <dt>
                <span class="block font-bricolage text-lg leading-6 font-semibold">{{ number.label }}</span>
                <span class="block text-sm text-stone-500 dark:text-stone-400">{{ number.period }}</span>
              </dt>
              <dd class="font-bricolage text-5xl font-semibold tracking-tight tabular-nums @4xl:text-6xl">{{ number.value | number }}</dd>
            </div>
          }
        </dl>
      }
    </main>
  `
})
export class MetricsPageComponent {

  private readonly metrics = toSignal(inject(HttpClient).get<LobbyMetrics>('/api/metrics').pipe(catchError(() => EMPTY)));

  protected readonly numbers = computed(() => {
    const metrics = this.metrics();
    return metrics && [
      {label: 'Active lobbies', period: 'live', value: metrics.activeLobbies},
      {label: 'Users estimating', period: 'online', value: metrics.connectedUsers},
      {label: 'Total estimations', period: 'all time', value: metrics.completedEstimations},
    ];
  });
}
