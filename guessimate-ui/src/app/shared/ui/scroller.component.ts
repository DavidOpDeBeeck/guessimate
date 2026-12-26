import {Component} from '@angular/core';

@Component({
  selector: 'guess-scroller',
  host: {class: '-mx-5 flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto pl-5 @xl:-mx-8 @xl:pl-8'},
  template: `
    <div class="flex w-[calc(min(100cqw,var(--container-2xl))-2.5rem)] grow flex-col @xl:w-[calc(min(100cqw,var(--container-2xl))-4rem)]">
      <ng-content/>
    </div>
  `
})
export class ScrollerComponent {}
