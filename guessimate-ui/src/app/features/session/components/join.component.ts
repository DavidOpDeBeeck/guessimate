import {afterNextRender, Component, computed, ElementRef, inject, signal, viewChild} from '@angular/core';
import {CardBackDirective} from '../../../shared/ui/card-back.directive';
import {PRIMARY} from '../../../shared/ui/looks';
import {ReplayDirective} from '../../../shared/ui/replay.directive';
import {CardBackPickerComponent} from '../../card-backs/components/card-back-picker.component';
import {UserRole} from '../models/session.model';
import {SessionStore} from '../services/session.store';

/** Before you sit down: your name on a label across your card, which card, and whether you play or watch. Covers the table. */
@Component({
  selector: 'app-join',
  imports: [CardBackDirective, CardBackPickerComponent, ReplayDirective],
  host: {
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': 'Join the table',
    class: 'absolute inset-0 z-50 flex flex-col bg-table/90 backdrop-blur-md dark:bg-table-dark/90',
  },
  styles: [`
    /* Another card: it turns over */
    .turn { animation: turn .38s cubic-bezier(.3,1.3,.5,1); }
    @keyframes turn { from { transform: rotateY(-90deg) scale(.94); } }
    @media (prefers-reduced-motion: reduce) { .turn { animation: none; } }
  `],
  template: `
    <form (submit)="$event.preventDefault(); join('ESTIMATOR')" [attr.aria-busy]="store.joining()" class="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-5 @xl:px-8 @xl:pt-4">
      <div class="-mx-5 flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-5 @xl:-mx-8 @xl:px-8">
        <div class="m-auto flex w-full flex-col items-center gap-7 @xl:gap-10">
          <label data-card class="relative block h-44 w-[7.85rem] shrink-0 -rotate-2 cursor-text [perspective:700px] @xl:h-60 @xl:w-[10.7rem]">
            <span [appReplay]="store.cardBack()" [class.turn]="turning()" (animationend)="turning.set(false)" class="absolute inset-0" [appCardBack]="store.cardBack()"></span>
            <span data-label class="absolute top-1/2 left-1/2 grid h-14 w-[15rem] -translate-x-1/2 -translate-y-1/2 rotate-[-2deg] place-items-center rounded-2xl bg-white px-3 shadow-[0_2px_4px_rgba(30,20,10,.2),0_10px_20px_-12px_rgba(0,0,0,.6)] @xl:h-[4.6rem] @xl:w-[21rem]">
              <input #field type="text" name="username" [value]="name()" (input)="name.set(field.value)" [readOnly]="store.joining()" maxlength="16" placeholder="Your name" aria-label="Your name"
                     autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" data-1p-ignore data-lpignore="true"
                     [class]="'w-full bg-transparent text-center font-bricolage font-semibold text-stone-900 caret-coral outline-none placeholder:text-stone-300 ' + (long() ? 'text-lg @xl:text-[1.7rem]' : 'text-3xl @xl:text-[2.6rem]')"/>
            </span>
          </label>
          <app-card-back-picker class="w-full max-w-xl" [current]="store.cardBack()" (changed)="choose($event)"/>
        </div>
      </div>
      <p role="alert" class="h-5 shrink-0 text-center text-sm text-stone-500 dark:text-stone-400">
        @if (store.joinFailed()) { No connection. Try again. }
      </p>
      <!-- Only dims when getting in takes a while -->
      <div [class]="'flex shrink-0 gap-3 pt-3 pb-5 transition-opacity @xl:pb-8 ' + (store.joining() ? 'pointer-events-none opacity-50 delay-300' : '')">
        <button type="submit" [class]="primary + ' h-12 flex-1 text-base'">Take a seat</button>
        <button type="button" (click)="join('OBSERVER')" class="h-12 flex-1 cursor-pointer rounded-full border border-stone-200 bg-white text-base font-semibold transition hover:border-stone-400 active:scale-[.97] dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-600">Just watch</button>
      </div>
    </form>
  `,
})
export class JoinComponent {

  protected readonly store = inject(SessionStore);
  protected readonly primary = PRIMARY;
  protected readonly name = signal((localStorage.getItem('username') ?? '').trim().slice(0, 16));
  protected readonly long = computed(() => this.name().length > 11);
  /** Only while it does, or it would turn over once more on its way to the table. */
  protected readonly turning = signal(false);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  constructor() {
    afterNextRender(() => {
      const field = this.field().nativeElement;
      field.focus({preventScroll: true});
      field.setSelectionRange(field.value.length, field.value.length);
    });
  }

  protected choose(cardBack: string): void {
    this.turning.set(cardBack !== this.store.cardBack());
    this.store.setCardBack(cardBack);
  }

  protected join(role: UserRole): void {
    this.store.join(this.name(), role);
  }
}
