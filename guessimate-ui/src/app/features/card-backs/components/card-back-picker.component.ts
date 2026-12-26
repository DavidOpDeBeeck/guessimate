import {Component, computed, inject, input, output} from '@angular/core';
import {CardBackDirective} from '../../../shared/ui/card-back.directive';
import {ChosenComponent} from '../../../shared/ui/chosen.component';
import {CardBackService} from '../services/card-back.service';

@Component({
  selector: 'guess-card-back-picker',
  imports: [CardBackDirective, ChosenComponent],
  host: {role: 'group', 'aria-label': 'Your card', class: 'grid grid-cols-5 gap-x-3 gap-y-4 @max-[24rem]:gap-y-3 @xl:grid-cols-7 pointer-fine:@max-xl:px-1.5'},
  template: `
    @for (cardBack of cardBacks(); track cardBack.id) {
      @let chosen = cardBack.id === shown();
      <button type="button" (click)="changed.emit(cardBack.id)" [attr.aria-pressed]="chosen" [title]="cardBack.name" [attr.aria-label]="cardBack.name"
              class="group relative cursor-pointer rounded-lg transition duration-200 active:scale-95">
        @if (chosen) {
          <guess-chosen class="top-[calc(2.93%-3.2px)] right-[calc(4.1%-3.2px)]"/>
        }
        <span [guessCardBack]="cardBack.id" class="block aspect-[1/1.4] w-full outline-offset-[3px] group-hover:outline-2 group-hover:outline-stone-300 group-aria-pressed:outline-[3px] group-aria-pressed:outline-coral dark:group-hover:outline-stone-600 dark:group-aria-pressed:outline-coral"></span>
      </button>
    }
  `
})
export class CardBackPickerComponent {

  readonly current = input.required<string | null>();
  readonly changed = output<string>();

  private readonly service = inject(CardBackService);
  protected readonly cardBacks = this.service.cardBacks;
  protected readonly shown = computed(() => (this.service.find(this.current()) ?? this.cardBacks()[0])?.id);
}
