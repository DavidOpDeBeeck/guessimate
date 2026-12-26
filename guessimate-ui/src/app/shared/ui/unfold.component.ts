import {Component, input} from '@angular/core';

@Component({
  selector: 'guess-unfold',
  host: {
    class: 'grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none',
    '[class]': "open() ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0'",
    '[inert]': '!open()',
  },
  template: `<div class="min-h-0 overflow-hidden"><ng-content/></div>`
})
export class UnfoldComponent {
  readonly open = input.required<boolean>();
}
