import {Component, input, output} from '@angular/core';
import {ChosenComponent} from '../../../shared/ui/chosen.component';
import {TILE, TILE_CORNER, TILE_INSIDE} from '../../../shared/ui/looks';
import {Deck} from '../../session/models/session.model';

@Component({
  selector: 'app-deck-picker',
  imports: [ChosenComponent],
  host: {role: 'group', 'aria-label': 'Deck', class: 'grid grid-cols-2 gap-x-2.5 gap-y-3 @xl:grid-cols-3 @xl:gap-x-3'},
  template: `
    @for (deck of decks(); track deck.name) {
      @let chosen = deck.name === current().name;
      <button type="button" (click)="changed.emit(deck.name)" [attr.aria-pressed]="chosen" [attr.aria-label]="deck.name + ': ' + deck.cards.join(', ')"
              [class]="tile + ' h-18 border-stone-200 bg-white @xl:h-20 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-600'">
        @if (chosen) {
          <app-chosen [class]="corner"/>
        }
        <span [class]="inside">
          <span class="absolute inset-x-0 top-1.5 text-center font-bricolage text-sm font-semibold @max-[21rem]:text-[13px] @xl:top-2 @xl:text-[15px]">{{ deck.name }}</span>
          <span class="absolute inset-x-0 top-8.5 flex translate-y-1 justify-center pr-[21px] pl-2.5 transition-transform duration-300 ease-out group-hover:translate-y-0 group-aria-pressed:translate-y-0 motion-reduce:transition-none @max-[24rem]:pr-[17px] @max-[24rem]:pl-1.5 @xl:top-10">
            @for (card of deck.cards; track card; let i = $index) {
              <span [class]="'block h-12 min-w-0 ' + (isWide(card) ? 'max-w-[31px] flex-[1.4]' : 'max-w-[22px] flex-1')" [style.transform]="fan(i, deck.cards.length)">
                <span class="block h-full w-[calc(100%+11px)] rounded-md border border-stone-200 bg-white pt-1 pl-[3px] text-left font-bricolage text-[11px] leading-none font-semibold tracking-tight text-stone-900 shadow-[-2px_1px_4px_-2px_rgba(0,0,0,.35)] @max-[24rem]:pl-0.5 @max-[24rem]:text-[10px] @xl:pl-1 @xl:text-[13px] dark:border-stone-300 dark:bg-paper-dark">{{ card }}</span>
              </span>
            }
          </span>
        </span>
      </button>
    }
  `
})
export class DeckPickerComponent {

  readonly decks = input.required<Deck[]>();
  readonly current = input.required<Deck>();
  readonly changed = output<string>();

  protected readonly tile = TILE;
  protected readonly corner = TILE_CORNER;
  protected readonly inside = TILE_INSIDE;

  protected isWide(card: string): boolean {
    return /^X|\.|\d\d/.test(card);
  }

  protected fan(i: number, cards: number): string {
    const offset = i - (cards - 1) / 2;
    return `translateY(${(offset * offset * 0.5).toFixed(1)}px) rotate(${offset * 2}deg)`;
  }
}
