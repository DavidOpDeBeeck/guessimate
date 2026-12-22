import {Component, input, output} from '@angular/core';
import {ChosenComponent} from '../../../shared/ui/chosen.component';
import {Deck} from '../../session/models/session.model';
import {BOX} from './looks';

@Component({
  selector: 'app-deck-picker',
  imports: [ChosenComponent],
  host: {role: 'group', 'aria-label': 'Deck', class: 'grid grid-cols-2 gap-2.5 @xl:grid-cols-3'},
  template: `
    @for (deck of decks(); track deck.name) {
      @let chosen = deck.name === current().name;
      <button type="button" (click)="changed.emit(deck.name)" [attr.aria-pressed]="chosen" [attr.aria-label]="deck.name + ': ' + deck.cards.join(', ')"
              [class]="box + ' relative flex cursor-pointer flex-col items-center gap-1.5 px-2 pt-3.5 pb-2 transition duration-200 hover:border-stone-400 active:scale-[.98] aria-pressed:border-coral aria-pressed:ring-2 aria-pressed:ring-coral @xl:gap-2 @xl:pt-4 @xl:pb-2.5 dark:hover:border-stone-600 dark:aria-pressed:border-coral'">
        @if (chosen) {
          <app-chosen/>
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
