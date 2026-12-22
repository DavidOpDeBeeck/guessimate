import {Component, input, signal} from '@angular/core';
import {DatePipe, JsonPipe} from '@angular/common';
import {DebugLogEntry} from '../services/debug.service';

@Component({
  selector: 'app-debug-log-entry',
  imports: [DatePipe, JsonPipe],
  host: {class: 'block'},
  template: `
    <button type="button" (click)="expanded.set(!expanded())" [attr.aria-expanded]="expanded()" class="group flex w-full cursor-pointer items-center gap-3 py-3 text-left @xl:gap-4">
      <span [class]="'grid size-8 shrink-0 place-items-center rounded-full ' + (entry().direction === 'SENT' ? 'bg-coral text-white' : 'bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-300')"
            [title]="entry().direction === 'SENT' ? 'Sent' : 'Received'">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true" class="size-4" [class.rotate-180]="entry().direction === 'RECEIVED'"><path d="M10 16V4m-5 5 5-5 5 5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </span>
      <span class="min-w-0 flex-1">
        <span class="block truncate font-bricolage leading-6 font-semibold" [title]="entry().name">{{ entry().name }}</span>
        <span class="block text-xs text-stone-500 tabular-nums dark:text-stone-400">{{ entry().timestamp | date:'HH:mm:ss.SSS' }} · {{ entry().messageType === 'COMMAND' ? 'Command' : 'Event' }}</span>
      </span>
      @if (entry().userId; as userId) {
        <span class="hidden shrink-0 font-mono text-xs text-stone-500 @xl:block dark:text-stone-400" title="User">{{ userId.substring(0, 8) }}</span>
      }
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" class="size-4 shrink-0 text-stone-400 transition group-hover:text-stone-900 group-aria-expanded:rotate-90 motion-reduce:transition-none dark:group-hover:text-white"><path d="m7.5 4.5 5.5 5.5-5.5 5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>
    <div class="grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none" [class]="expanded() ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0'" [inert]="!expanded()">
      <div class="min-h-0 overflow-hidden">
        <pre tabindex="0" class="mb-4 overflow-x-auto rounded-xl bg-stone-200/60 p-4 font-mono text-xs leading-relaxed dark:bg-stone-900">{{ entry().payload | json }}</pre>
      </div>
    </div>
  `
})
export class DebugLogEntryComponent {

  readonly entry = input.required<DebugLogEntry>();

  protected readonly expanded = signal(false);
}
