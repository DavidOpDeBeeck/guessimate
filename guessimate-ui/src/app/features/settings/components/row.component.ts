import {Component, input} from '@angular/core';

@Component({
  selector: '[guessRow]',
  host: {class: 'flex min-h-12 w-full flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-2xl border border-stone-200 bg-white py-[7px] pr-1.5 pl-4 @xl:min-h-14 @xl:py-2 @xl:pr-2 dark:border-stone-800 dark:bg-stone-900'},
  template: `
    <span class="font-bricolage text-lg font-semibold">{{ guessRow() }}</span>
    <ng-content/>
  `
})
export class RowComponent {
  readonly guessRow = input.required<string>();
}
