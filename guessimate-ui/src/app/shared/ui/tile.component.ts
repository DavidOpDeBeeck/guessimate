import {Component, input} from '@angular/core';
import {ChosenComponent} from './chosen.component';

@Component({
  selector: 'button[guessTile]',
  imports: [ChosenComponent],
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'chosen()',
    class: 'group relative cursor-pointer rounded-2xl border transition duration-200 hover:border-stone-400 active:scale-[.98] aria-pressed:border-coral aria-pressed:ring-2 aria-pressed:ring-coral dark:aria-pressed:border-coral',
  },
  template: `
    @if (chosen()) {
      <guess-chosen class="top-[3.33px] right-[3.33px]"/>
    }
    <span class="absolute inset-0 overflow-hidden rounded-[.95rem]"><ng-content/></span>
  `
})
export class TileComponent {
  readonly chosen = input.required<boolean>();
}
