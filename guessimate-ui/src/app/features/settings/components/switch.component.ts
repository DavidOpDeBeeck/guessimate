import {Component, input, output} from '@angular/core';
import {RowComponent} from './row.component';

@Component({
  selector: 'guess-switch',
  imports: [RowComponent],
  host: {class: 'block'},
  template: `
    <button type="button" role="switch" [guessRow]="label()" [attr.aria-checked]="on()" (click)="changed.emit(!on())" class="group cursor-pointer text-left">
      <span class="mr-1.5 flex h-8 w-14 items-center rounded-full bg-stone-300 p-1 transition duration-200 group-aria-checked:bg-coral dark:bg-stone-700 dark:group-aria-checked:bg-coral">
        <span class="size-6 rounded-full bg-white shadow transition duration-300 ease-[cubic-bezier(.3,1.6,.5,1)] group-aria-checked:translate-x-6 motion-reduce:transition-none"></span>
      </span>
    </button>
  `
})
export class SwitchComponent {

  readonly label = input.required<string>();
  readonly on = input.required<boolean>();
  readonly changed = output<boolean>();
}
