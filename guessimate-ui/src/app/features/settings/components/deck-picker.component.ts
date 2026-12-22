import {Component, input, output} from '@angular/core';
import {Deck} from '../../session/models/session.model';
import {BOX} from './looks';

@Component({
  selector: 'app-deck-picker',
  host: {role: 'group', 'aria-label': 'Deck', class: 'grid grid-cols-2 gap-2.5 @xl:grid-cols-3'},
  styles: [`
    .chosen { animation: chosen .3s cubic-bezier(.2,1.8,.4,1); }
    @keyframes chosen { from { opacity: 0; transform: scale(.2) rotate(-40deg); } }
    @media (prefers-reduced-motion: reduce) { .chosen { animation: none; } }
  `],
  template: `
    @for (deck of decks(); track deck.name) {
      @let chosen = deck.name === current().name;
      <button type="button" (click)="changed.emit(deck.name)" [attr.aria-pressed]="chosen" [attr.aria-label]="deck.name + ': ' + deck.cards.join(', ')"
              [class]="box + ' relative flex cursor-pointer flex-col items-center gap-1.5 px-2 pt-3.5 pb-2 transition duration-200 hover:border-stone-400 active:scale-[.98] aria-pressed:border-coral aria-pressed:ring-2 aria-pressed:ring-coral @xl:gap-2 @xl:pt-4 @xl:pb-2.5 dark:hover:border-stone-600 dark:aria-pressed:border-coral'">
        @if (chosen) {
          <span class="chosen pointer-events-none absolute -top-2 -right-2 z-10 grid size-6 place-items-center rounded-full bg-coral text-white">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.8" class="size-3.5"><path d="m4.5 10.5 3.8 3.8 7.2-8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
        }
        <!-- The whole deck, held like a hand: each card's number in its corner -->
        <span class="flex pl-[11px]">
          @for (card of deck.cards; track card; let i = $index) {
            <span class="-ml-[11px] block h-11 w-7 rounded-md border border-stone-200 bg-white pt-1 pl-0.5 text-left font-bricolage text-[10px] leading-none font-semibold text-stone-900 shadow-[-2px_1px_4px_-2px_rgba(0,0,0,.35)] @max-[24rem]:-ml-[13px] @max-[24rem]:text-[9px] dark:border-stone-300 dark:bg-paper-dark"
                  [style.transform]="fan(i, deck.cards.length)">{{ card }}</span>
          }
        </span>
        <span class="text-sm font-semibold">{{ deck.name }}</span>
      </button>
    }
  `
})
export class DeckPickerComponent {

  readonly decks = input.required<Deck[]>();
  readonly current = input.required<Deck>();
  readonly changed = output<string>();

  protected readonly box = BOX;

  protected fan(i: number, cards: number): string {
    const offset = i - (cards - 1) / 2;
    return `translateY(${(offset * offset * 0.6).toFixed(1)}px) rotate(${offset * 3}deg)`;
  }
}
