import {Component} from '@angular/core';
import {RouterLink} from '@angular/router';
import {CardBackDirective} from './card-back.directive';

@Component({
  selector: 'guess-logo',
  imports: [CardBackDirective, RouterLink],
  host: {class: 'block shrink-0'},
  template: `
    <a routerLink="/" title="Guessimate" aria-label="Guessimate" class="group relative block h-7 w-9 @4xl:h-10 @4xl:w-[3.2rem]">
      <span class="absolute top-[5%] left-[11%] h-[90%] w-[56%] -rotate-[17deg] transition group-hover:-rotate-[25deg]" guessCardBack></span>
      <span class="absolute top-[5%] left-[36%] h-[90%] w-[56%] rotate-[7deg] rounded-[16%/12%] border-[1.5px] border-stone-900 bg-white transition group-hover:rotate-[13deg] @4xl:border-2 dark:border-stone-200 dark:bg-paper-dark"></span>
    </a>
  `,
})
export class LogoComponent {}
