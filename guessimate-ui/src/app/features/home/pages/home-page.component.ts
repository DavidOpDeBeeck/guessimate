import {afterNextRender, Component, ElementRef, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {HttpClient} from '@angular/common/http';
import {Router, RoutesRecognized} from '@angular/router';
import {Session} from '../../session/models/session.model';
import {arriveHome} from '../../../layout/motion/leave';
import {leaveHome, stayHome} from '../../../layout/motion/start';
import {CardBackDirective} from '../../../shared/ui/card-back.directive';
import {PRIMARY} from '../../../shared/ui/looks';
import {RoundsPileComponent} from '../../metrics/components/rounds-pile.component';

@Component({
  selector: 'app-home-page',
  imports: [CardBackDirective, RoundsPileComponent],
  host: {class: '@container relative flex h-dvh flex-col'},
  styles: [`
    .deal { animation: deal .45s cubic-bezier(.2,1.4,.4,1) backwards; }
    @keyframes deal { from { transform: translateY(-18px) rotate(-8deg) scale(.8); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .deal { animation: none; } }
  `],
  template: `
    <main class="flex min-h-0 flex-1 flex-col items-center overflow-x-clip overflow-y-auto px-6 py-16 text-center">
      <div class="my-auto">
        <div class="mb-10 flex items-end justify-center" aria-hidden="true">
          @for (card of cards; track $index; let i = $index) {
            <div [attr.data-fan]="card" class="deal -mx-1.5 h-24 w-[4.25rem] @xl:h-32 @xl:w-[5.5rem]"
                 [style.animation-delay.ms]="i * 90"
                 [style.--lean]="(i - 2) * 8 + 'deg'"
                 [style.transform]="'translateY(' + (i - 2) * (i - 2) * 5 + 'px) rotate(var(--lean))'">
              @if (card) {
                <div class="relative grid size-full place-items-center rounded-xl border border-stone-200 bg-white font-bricolage text-3xl font-semibold shadow-[0_6px_16px_-8px_rgba(0,0,0,.35)] @xl:text-4xl dark:border-stone-300 dark:bg-paper-dark dark:text-stone-900">
                  <span class="absolute top-1.5 left-2 text-[11px] font-semibold text-stone-400">{{ card }}</span>
                  {{ card }}
                </div>
              } @else {
                <div class="relative size-full" [appCardBack]="cardBack"></div>
              }
            </div>
          }
        </div>
        <h1 class="font-bricolage text-6xl font-bold tracking-tight @max-[22rem]:text-5xl @xl:text-7xl">Guessimate</h1>
        <p class="mt-3 text-lg text-stone-500 @xl:text-xl dark:text-stone-400">Estimate together. Decide smarter.</p>
        <button type="button" (click)="createSession()" [attr.aria-disabled]="creating()" [class]="primary + ' mt-9 px-7'">
          Start estimating
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" class="size-4"><path d="M4 10h12m-5-5 5 5-5 5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
    </main>
    <app-rounds-pile class="absolute bottom-5 left-4 @4xl:bottom-7 @4xl:left-10"/>
  `
})
export class HomePageComponent {

  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  protected readonly primary = PRIMARY;
  protected readonly creating = signal(false);
  /** The empty one lies face down: it's yours. */
  protected readonly cards = ['3', '5', '', '8', '13'];

  protected readonly cardBack = localStorage.getItem('cardBack');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    afterNextRender(() => arriveHome(this.host));
    this.router.events.pipe(takeUntilDestroyed()).subscribe(event => {
      // Only a session has an id in its address, and only there your card finds its place
      if (event instanceof RoutesRecognized && event.state.root.firstChild?.paramMap.has('id')) leaveHome(this.host);
    });
  }

  protected createSession(): void {
    if (this.creating()) {
      return;
    }
    this.creating.set(true);
    leaveHome(this.host);
    this.http.post<Session>('/api/sessions', {}).subscribe({
      next: (session) => this.router.navigate(['/', session.sessionId]),
      error: () => {
        this.creating.set(false);
        stayHome(this.host);
      }
    });
  }
}
