import {afterNextRender, Component, computed, effect, ElementRef, inject, Injector, input, viewChild} from '@angular/core';
import {prefersReducedMotion} from '../../../shared/ui/looks';
import {Trick} from '../../session/models/session.model';
import {StickersStore} from '../stickers/stickers.store';
import {TableStore} from '../table.store';
import {DeckComponent} from './deck.component';
import {HandComponent} from './hand.component';
import {HistoryPileComponent} from './history-pile.component';

/** The bottom edge: the rounds played, your hand and the deck. Where it's narrow the pile and the deck are above your hand. While you're watching they stand in the middle, larger. */
@Component({
  selector: 'app-dock',
  imports: [DeckComponent, HandComponent, HistoryPileComponent],
  host: {class: 'relative z-10 block shrink-0 [--hand:clamp(2.5rem,10.5cqw,4.6rem)] @4xl:[--hand:clamp(4.4rem,min(7.5cqw,12dvh),6.75rem)]'},
  template: `
    <div [class]="'grid items-end gap-y-1 px-4 pb-1 @4xl:px-6 ' + (centred() ? 'grid-cols-2 gap-x-10 @4xl:gap-x-20' : 'grid-cols-[minmax(0,1fr)_auto] gap-x-4 @4xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]')">
      <!-- In the middle the two are equally wide, and as high -->
      <app-history-pile data-glide [class]="centred()
        ? MIDDLE + ' col-start-1 justify-self-end ' + (table.lobby().configuration.autoReveal && !table.revealed() ? 'pb-4' : '')
        : 'min-w-0 self-center @4xl:mb-7 @4xl:self-end @4xl:justify-self-center'"/>
      <!-- Your hand keeps its room, so the table above stays as it is -->
      <div [class]="'relative col-span-2 col-start-1 row-start-2 @4xl:row-start-1 ' + (centred() ? '' : '@4xl:col-span-1 @4xl:col-start-2 @4xl:px-6')">
        <div class="relative h-[calc(var(--hand)*1.4+1.6rem)] @4xl:h-[calc(var(--hand)*1.4+2.75rem)]">
          <app-hand [away]="handAway() || table.iWatch()" [seat]="seat()" [air]="air()"/>
          <!-- What takes your hand's place after the reveal -->
          <ng-content/>
        </div>
        <p class="h-7 text-center text-xs leading-7 text-on-table-soft">{{ status() }}</p>
      </div>
      <app-deck data-glide [class]="'col-start-2 row-start-1 ' + (centred() ? MIDDLE + ' justify-self-start' : 'justify-self-end @4xl:col-start-3 @4xl:mb-7 @4xl:justify-self-center')"/>
    </div>
  `
})
export class DockComponent {
  /** Your place among the seats, where a thrown card lands. */
  seat = input.required<() => HTMLElement | null>();
  air = input.required<HTMLElement>();
  /** Something else is in your hand's place. */
  handAway = input(false);

  protected readonly table = inject(TableStore);
  private readonly stickers = inject(StickersStore);
  private readonly hand = viewChild.required(HandComponent);

  /** Where it's narrow that's halfway down into your hand's row. */
  protected readonly MIDDLE = 'row-start-1 z-10 flex w-32 justify-center self-center translate-y-[calc(var(--hand)*.7+1.8rem)] scale-130 @4xl:translate-y-0 @4xl:scale-115';
  /** Nothing between the pile and the deck: they're what counts now. */
  protected readonly centred = computed(() => this.table.iWatch() && !this.handAway());
  protected readonly status = computed(() => {
    if (this.handAway()) return this.stickers.hint();
    if (this.table.iWatch()) return '';
    if (this.table.revealed()) return 'Waiting for the next round';
    if (!this.table.myCard()) return 'Pick a card';
    return this.table.votesRemaining() ? 'Waiting for the others' : 'Waiting for the reveal';
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const injector = inject(Injector);
    let first = true;
    // Runs before the change is drawn: the pile and the deck glide from where they are now to their new place
    effect(() => {
      const centred = this.centred();
      if (first || prefersReducedMotion()) {
        first = false;
        return;
      }
      const buttons = [...host.querySelectorAll<HTMLElement>('[data-glide] > :first-child')];
      const before = buttons.map(button => button.getBoundingClientRect());
      afterNextRender(() => buttons.forEach((button, i) => {
        const from = before[i]!;
        const to = button.getBoundingClientRect();
        const scale = to.width / button.offsetWidth;
        const x = (from.left + from.width / 2 - to.left - to.width / 2) / scale;
        const y = (from.top + from.height / 2 - to.top - to.height / 2) / scale;
        button.animate(
          [{transform: `translate(${x}px, ${y}px) scale(${from.height / to.height})`}, {transform: 'none'}],
          {duration: 460, delay: centred ? 160 : 0, easing: 'cubic-bezier(.3,1.15,.4,1)', fill: 'backwards'}
        );
      }), {injector});
    });
  }

  readonly throwAnother = (trick: Trick) => this.hand().throwAnother(trick);

  takeBack() {
    this.hand().takeBack();
  }
}
