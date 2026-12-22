import {Component, input} from '@angular/core';
import {RouterLink} from '@angular/router';
import {IconComponent} from '../../../shared/ui/icon.component';

/** Settings, and you to the right of it: a picture with its name under it, like the pile and the deck. */
@Component({
  selector: 'app-corner',
  imports: [IconComponent, RouterLink],
  host: {class: 'flex shrink-0 gap-3.5 @4xl:gap-6'},
  template: `
    <a routerLink="settings" data-opens="settings" title="Settings" [class]="look">
      <app-icon name="settings" class="size-7 transition duration-500 ease-[cubic-bezier(.3,1.4,.5,1)] group-hover:rotate-60 motion-reduce:transition-none @4xl:size-9"/>
      Settings
    </a>
    <!-- When you join only to watch, your card flies here -->
    <a routerLink="preferences" data-opens="preferences" title="Your profile" data-my-name [class]="look">
      <app-icon name="you" class="size-7 transition duration-350 ease-[cubic-bezier(.3,1.7,.5,1)] group-hover:-translate-y-0.5 group-hover:scale-106 group-hover:-rotate-8 motion-reduce:transition-none @4xl:size-9"/>
      <span class="max-w-14 truncate @max-[24rem]:max-w-11 @4xl:max-w-28">{{ username() }}</span>
    </a>
  `
})
export class CornerComponent {
  username = input.required<string>();

  protected readonly look = 'group flex cursor-pointer flex-col items-center gap-1 font-bricolage text-sm leading-5 font-semibold active:scale-95';
}
