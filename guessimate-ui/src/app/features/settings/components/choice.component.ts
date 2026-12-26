import {Component, input, output} from '@angular/core';
import {ROW, ROW_NAME} from './looks';

export type Option<T> = { value: T; label: string };

@Component({
  selector: 'app-choice',
  host: {class: 'block'},
  template: `
    <div [class]="row" role="group" [attr.aria-label]="label()">
      <span [class]="name">{{ label() }}</span>
      <span class="mr-1.5 flex gap-1">
        @for (option of options(); track option.label) {
          <button type="button" (click)="changed.emit(option.value)" [attr.aria-pressed]="option.value === value()"
                  class="relative h-8 min-w-11 cursor-pointer rounded-[10px] px-2 text-sm font-semibold text-stone-500 transition duration-200 before:absolute before:-inset-x-0.5 before:-inset-y-2 hover:bg-stone-100 hover:text-stone-900 active:scale-95 aria-pressed:bg-coral aria-pressed:text-white @xl:px-4 @xl:before:-inset-y-3 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white dark:aria-pressed:bg-coral dark:aria-pressed:text-white">{{ option.label }}</button>
        }
      </span>
    </div>
  `
})
export class ChoiceComponent<T> {

  readonly label = input.required<string>();
  readonly options = input.required<Option<T>[]>();
  readonly value = input.required<T>();
  readonly changed = output<T>();

  protected readonly row = ROW;
  protected readonly name = ROW_NAME;
}
