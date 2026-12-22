import {Component, computed, input, output} from '@angular/core';
import {firstName} from '../../../shared/ui/looks';
import {IconComponent} from '../../../shared/ui/icon.component';
import {UserInfo} from '../../session/models/session.model';

/** Who's watching, and Watch too or Play again beside them. With nobody watching only Watch is left. */
@Component({
  selector: 'app-watchers',
  imports: [IconComponent],
  host: {
    class: 'flex h-7 max-w-full items-center font-bricolage text-[15px] font-semibold @max-[24rem]:text-sm @4xl:h-8 @4xl:text-lg',
    role: 'group',
    'aria-label': 'Watching'
  },
  styles: `
    /* You slip in before the others */
    .you { display: grid; grid-template-columns: 0fr; opacity: 0; transition: grid-template-columns .3s cubic-bezier(.3,1.1,.4,1), opacity .25s; }
    .you > span { overflow: hidden; white-space: pre; }
    .you.in { grid-template-columns: 1fr; opacity: 1; }
    @media (prefers-reduced-motion: reduce) { .you { transition: none; } }
  `,
  template: `
    @if (others().length || watching()) {
      <p class="mr-3 flex min-w-0 items-center text-stone-500 @4xl:mr-4 dark:text-stone-400" [title]="everyone()">
        <app-icon class="mr-1.5 size-[1.15rem] @4xl:mr-2 @4xl:size-[1.4rem]" name="watch"/>
        <span class="you text-stone-900 dark:text-white" [class.in]="watching()" [attr.aria-hidden]="!watching()"><span>You{{ others().length ? ', ' : '' }}</span></span>
        @for (some of [first(2), first(6)]; track $index) {
          <!-- A sticker of theirs comes from their name -->
          <span [class]="'truncate ' + ($index ? 'hidden @xl:block' : '@xl:hidden')">
            @for (user of some.names; track user.userId) {<span [attr.data-watcher]="user.userId">{{ user.name }}</span>}
            @if (some.more.length) {<span [attr.data-more-watchers]="some.more.join(' ')">{{ ' +' + some.more.length }}</span>}
          </span>
        }
      </p>
    }
    <button type="button" (click)="switched.emit()"
            class="flex h-full shrink-0 cursor-pointer items-center gap-1.5 rounded-md text-coral-text decoration-2 underline-offset-4 hover:underline active:scale-95 @4xl:gap-2 dark:text-coral-text-dark">
      @if (!others().length && !watching()) {
        <app-icon class="size-[1.15rem] @4xl:size-[1.4rem]" name="watch"/>
      }
      {{ watching() ? 'Play again' : others().length ? 'Watch too' : 'Watch' }}
    </button>
  `
})
export class WatchersComponent {
  watching = input.required<boolean>();
  others = input.required<UserInfo[]>();
  switched = output<void>();

  protected everyone = computed(() => [...(this.watching() ? ['You'] : []), ...this.others().map(user => user.username)].join(', '));

  /** The first few names, and how many more there are. */
  protected first(most: number) {
    const shown = this.others().slice(0, most);
    return {
      names: shown.map(({userId, username}, i) => ({userId, name: firstName(username) + (i < shown.length - 1 ? ', ' : '')})),
      more: this.others().slice(most).map(user => user.userId),
    };
  }
}
