import {afterNextRender, Component, ElementRef, inject, linkedSignal} from '@angular/core';
import {PRIMARY} from '../../../shared/ui/looks';
import {SessionStore} from '../services/session.store';
import {CountdownCardComponent} from './countdown-card.component';

type Count = { number: number; turning: boolean };
type Card = { id: number; number: number };

@Component({
  selector: 'app-offline',
  imports: [CountdownCardComponent],
  host: {
    role: 'alertdialog',
    'aria-modal': 'true',
    '[attr.aria-label]': 'title()',
    tabindex: '-1',
    class: 'absolute inset-0 z-50 flex flex-col bg-table/90 outline-none backdrop-blur-md dark:bg-table-dark/90',
  },
  styles: [`
    :host { animation: over .25s ease-out; }
    @keyframes over { from { opacity: 0; } }

    .off { animation: off .5s cubic-bezier(.4,0,.9,.6) forwards; }
    @keyframes off { 30% { opacity: 1; } to { transform: translate(150px, -30px) rotate(32deg); opacity: 0; } }

    @media (prefers-reduced-motion: reduce) { :host, .off { animation: none; } }
  `],
  template: `
    <div class="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-5 @xl:px-8 @xl:pt-4">
      <div class="flex min-h-0 flex-1 flex-col items-center justify-center gap-9 text-center @xl:gap-12">
        <div aria-hidden="true" class="relative h-[212px] w-[151px] shrink-0 @xl:my-6 @xl:scale-125">
          <span class="absolute inset-0 rotate-6 rounded-[22px] bg-stone-300 dark:bg-stone-700"></span>
          <span class="absolute inset-0 -rotate-3 rounded-[22px] bg-stone-200 dark:bg-stone-600"></span>
          @for (card of [card()]; track card.id) {
            <span animate.leave="off" class="absolute inset-0 [perspective:700px]">
              <app-countdown-card class="absolute inset-0" [number]="card.number" [turning]="retry.trying()" [cardBack]="cardBack()"/>
            </span>
          }
        </div>
        <div>
          <p class="font-bricolage text-3xl font-semibold tracking-tight @xl:text-4xl">{{ title() }}</p>
          <p class="mt-2 text-sm text-stone-500 dark:text-stone-400">{{ retry.trying() ? 'Reconnecting…' : 'Trying again soon' }}</p>
        </div>
      </div>
      <div class="shrink-0 pt-2 pb-5 @xl:pb-8">
        <button type="button" (click)="reconnect()" [attr.aria-disabled]="retry.asked()" [class]="primary + ' h-12 w-full text-base ' + (retry.asked() ? waiting : '')">Reconnect</button>
      </div>
    </div>
  `,
})
export class OfflineComponent {

  private readonly store = inject(SessionStore);
  protected readonly retry = this.store.retry;
  protected readonly cardBack = this.store.cardBack;
  protected readonly primary = PRIMARY;
  protected readonly waiting = 'cursor-not-allowed! translate-y-0! bg-stone-300! shadow-none! dark:bg-stone-700! dark:text-stone-400!';
  protected readonly card = linkedSignal<Count, Card>({
    source: () => ({number: this.retry.left(), turning: this.retry.trying()}),
    computation: ({number, turning}, previous) => {
      if (!previous) return {id: 0, number};
      const {id} = previous.value;
      if (turning || previous.source.turning) return {id, number};
      return {id: id + 1, number};
    }
  });
  protected readonly title = () => this.store.joined() ? 'Lost connection' : 'No connection';

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => host.focus({preventScroll: true}));
  }

  protected reconnect(): void {
    if (!this.retry.asked()) this.store.reconnect();
  }
}
