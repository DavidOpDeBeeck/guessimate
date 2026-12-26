import {Directive} from '@angular/core';

@Directive({
  selector: '[guessBadge]',
  host: {class: 'inline-block whitespace-nowrap rounded-md bg-sunny px-2 py-0.5 font-bricolage text-[11px] font-semibold text-stone-900 shadow-[0_2px_6px_-2px_rgba(0,0,0,.3)]'},
})
export class BadgeDirective {}
