import {Component, computed, inject} from '@angular/core';
import {DebugLogEntryComponent} from '../components/debug-log-entry.component';
import {DebugService} from '../services/debug.service';

@Component({
  selector: 'guess-debug-log-page',
  imports: [DebugLogEntryComponent],
  host: {class: 'block'},
  styles: `
    guess-debug-log-entry { animation: page .28s cubic-bezier(.2,1.1,.4,1); }
    @keyframes page { from { opacity: 0; transform: translateY(10px); } }
    @media (prefers-reduced-motion: reduce) { guess-debug-log-entry { animation: none; } }
  `,
  template: `
    <div class="flex flex-col">
      @for (entry of entries(); track entry.id) {
        <guess-debug-log-entry [entry]="entry" class="border-b border-dashed border-stone-300 last:border-0 dark:border-stone-700"/>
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
