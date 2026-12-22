import {Component, computed, inject} from '@angular/core';
import {DebugLogEntryComponent} from '../components/debug-log-entry.component';
import {DebugService} from '../services/debug.service';

/** The latest messages to and from the server, the newest on top. */
@Component({
  selector: 'app-debug-log-page',
  imports: [DebugLogEntryComponent],
  host: {class: 'block motion-safe:animate-page'},
  template: `
    <div class="flex flex-col">
      @for (entry of entries(); track entry.id) {
        <app-debug-log-entry [entry]="entry" class="border-b border-dashed border-stone-300 last:border-0 motion-safe:animate-page dark:border-stone-700"/>
      } @empty {
        <p class="py-10 text-center text-stone-500 dark:text-stone-400">No messages yet</p>
      }
    </div>
  `
})
export class DebugLogPageComponent {

  private readonly debugService = inject(DebugService);

  protected readonly entries = computed(() => this.debugService.debugLog().slice(-10).reverse());
}
