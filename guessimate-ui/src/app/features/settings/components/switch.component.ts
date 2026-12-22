import {Component, input, output} from '@angular/core';
import {ROW, ROW_NAME} from './looks';

/** On or off. The whole row flips it. */
@Component({
  selector: 'app-switch',
  host: {class: 'block'},
  template: `
    <button type="button" role="switch" [attr.aria-checked]="on()" (click)="changed.emit(!on())" [class]="row + ' group cursor-pointer text-left'">
      <span [class]="name">{{ label() }}</span>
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

  protected readonly row = ROW;
  protected readonly name = ROW_NAME;
}
