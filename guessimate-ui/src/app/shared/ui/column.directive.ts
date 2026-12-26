import {Directive} from '@angular/core';

@Directive({
  selector: '[guessColumn]',
  host: {class: 'mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-5 @xl:px-8 @xl:pt-4'},
})
export class ColumnDirective {}
