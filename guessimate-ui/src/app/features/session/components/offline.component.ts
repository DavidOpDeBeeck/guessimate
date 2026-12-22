import {afterNextRender, Component, ElementRef, inject} from '@angular/core';
import {CardBackDirective} from '../../../shared/ui/card-back.directive';
import {PRIMARY} from '../../../shared/ui/looks';
import {LONGEST_WAIT} from '../../../websocket/services/retry';
import {SessionStore} from '../services/session.store';

/** Lost connection, counting down to the next try in cards. Covers the table and whatever screen is open. */
@Component({
  selector: 'app-offline',
  imports: [CardBackDirective],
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

    /* A second, a card */
    .off { animation: off .5s cubic-bezier(.4,0,.9,.6) forwards; }
    @keyframes off { 30% { opacity: 1; } to { transform: translate(150px, -30px) rotate(32deg); opacity: 0; } }
    .turning { animation: turning .7s ease-in-out infinite; }
    @keyframes turning { 0% { transform: rotateY(0deg); } 100% { transform: rotateY(180deg); } }

    @media (prefers-reduced-motion: reduce) { :host, .turning, .off { animation: none; } }
  `],
  template: `
    <div class="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-5 @xl:px-8 @xl:pt-4">
      <div class="flex min-h-0 flex-1 flex-col items-center justify-center gap-9 text-center @xl:gap-12">
        <div aria-hidden="true" class="relative h-[212px] w-[151px] shrink-0 [perspective:700px] @xl:my-6 @xl:scale-125">
          <span class="absolute inset-0 rotate-6 rounded-[22px] bg-stone-300 dark:bg-stone-700"></span>
          <span class="absolute inset-0 -rotate-3 rounded-[22px] bg-stone-200 dark:bg-stone-600"></span>
          @if (retry.trying()) {
            <span class="turning absolute inset-0" [appCardBack]="cardBack()"></span>
          } @else {
            @for (second of seconds; track second) {
              @if (second === retry.left()) {
                <span animate.leave="off" class="absolute inset-0 grid place-items-center rounded-[22px] border border-stone-200 bg-white font-bricolage text-stone-900 tabular-nums shadow-[0_10px_24px_-18px_rgba(0,0,0,.6)] dark:border-stone-300 dark:bg-paper-dark">
                  <span class="text-8xl leading-none font-semibold">{{ second }}</span>
                  <span class="absolute top-2.5 left-4 text-xl font-semibold text-stone-400">{{ second }}</span>
                  <span class="absolute right-4 bottom-2.5 rotate-180 text-xl font-semibold text-stone-400">{{ second }}</span>
                </span>
              }
            }
          }
        </div>
        <div>
          <p class="font-bricolage text-3xl font-semibold tracking-tight @xl:text-4xl">{{ title() }}</p>
          <p class="mt-2 text-sm text-stone-500 dark:text-stone-400">{{ retry.trying() ? 'Reconnecting…' : 'Trying again soon' }}</p>
        </div>
      </div>
      <div class="shrink-0 pt-2 pb-5 @xl:pb-8">
        <!-- Not disabled for real, or the keyboard would lose its place -->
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
  /** A card each, the highest on top, so the one that leaves flies off over the next */
  protected readonly seconds = Array.from({length: LONGEST_WAIT}, (_, i) => i + 1);
  /** As a disabled one looks */
  protected readonly waiting = 'cursor-not-allowed! translate-y-0! bg-stone-300! shadow-none! dark:bg-stone-700! dark:text-stone-400!';
  protected readonly title = () => this.store.joined() ? 'Lost connection' : 'No connection';

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => host.focus({preventScroll: true}));
  }

  protected reconnect(): void {
    if (!this.retry.asked()) this.store.reconnect();
  }
}
