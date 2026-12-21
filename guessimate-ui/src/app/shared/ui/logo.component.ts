import {Component} from '@angular/core';
import {RouterLink} from '@angular/router';
import {CardBackDirective} from './card-back.directive';

/** Two cards: the way home. */
@Component({
  selector: 'app-logo',
  imports: [CardBackDirective, RouterLink],
  host: {class: 'block shrink-0'},
  template: `
    <a routerLink="/" title="Guessimate" aria-label="Guessimate" class="group relative block h-7 w-6 @4xl:h-10 @4xl:w-[2.1rem]">
      <span class="absolute inset-0 -rotate-12 transition group-hover:-rotate-[20deg]" appCardBack></span>
      <span class="absolute inset-0 rotate-6 rounded-[16%/12%] border-[1.5px] border-stone-900 bg-white transition group-hover:rotate-12 @4xl:border-2 dark:border-stone-200 dark:bg-paper-dark"></span>
    </a>
  `,
})
export class LogoComponent {}
