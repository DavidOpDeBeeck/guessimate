import {Component, computed, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {HttpClient} from '@angular/common/http';
import {RouterLink} from '@angular/router';
import {catchError, EMPTY} from 'rxjs';
import {CardBackDirective} from '../../../shared/ui/card-back.directive';
import {LobbyMetrics} from '../models/lobby-metrics.model';
import {compact} from '../models/numbers';
import {NumberCardComponent} from './number-card.component';

/** All rounds ever played, on a pile: the way to the metrics page. Its top card stays face down as long as there's no number. */
@Component({
  selector: 'app-rounds-pile',
  imports: [CardBackDirective, NumberCardComponent, RouterLink],
  host: {class: 'block w-fit'},
  styles: `
    .card { position: absolute; inset: 0; transform: rotate(var(--lean)); transition: transform .3s cubic-bezier(.3,1.5,.5,1); }
    a:hover .card { transform: translateX(var(--shift)) rotate(calc(var(--lean) * 1.8)); }
    @media (prefers-reduced-motion: reduce) { .card { transition: none; } }
  `,
  template: `
    <a routerLink="/metrics" class="flex cursor-pointer flex-col items-center gap-1.5 @4xl:gap-3">
      <span class="relative block h-14 w-10 @4xl:h-24 @4xl:w-[4.3rem]">
        @for (lean of [-9, 6]; track lean) {
          <span class="card rounded-[14%/10%] border border-stone-200 bg-white shadow-[0_3px_8px_-5px_rgba(0,0,0,.5)] dark:border-stone-300 dark:bg-paper-dark" [style.--lean]="lean + 'deg'" [style.--shift]="lean + 'px'"></span>
        }
        <span class="card" style="--lean:-2deg;--shift:-2px">
          @if (total(); as total) {
            <app-number-card class="size-full text-[.95rem] @4xl:text-[1.6rem]" [value]="total" [dealt]="150"/>
          } @else {
            <span class="block size-full" appCardBack></span>
          }
        </span>
      </span>
      <span class="font-bricolage text-sm font-semibold">Rounds played</span>
    </a>
  `
})
export class RoundsPileComponent {
  private readonly metrics = toSignal(inject(HttpClient).get<LobbyMetrics>('/api/metrics').pipe(catchError(() => EMPTY)));

  protected readonly total = computed(() => {
    const total = this.metrics()?.completedEstimations;
    return total ? compact(total) : '';
  });
}
