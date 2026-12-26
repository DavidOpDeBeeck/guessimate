import {Directive} from '@angular/core';

@Directive({
  selector: '[guessTextAction]',
  host: {class: 'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md font-bricolage font-semibold whitespace-nowrap text-on-table-coral decoration-2 underline-offset-4 transition-transform hover:underline active:scale-95 motion-reduce:transition-none'},
})
export class TextActionDirective {}
