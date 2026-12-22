import {Component} from '@angular/core';

/** The tick on the corner of what you've chosen. */
@Component({
  selector: 'app-chosen',
  host: {
    'aria-hidden': 'true',
    class: 'pointer-events-none absolute -top-2 -right-2 z-10 grid size-6 place-items-center rounded-full bg-coral text-white',
  },
  styles: [`
    :host { animation: chosen .3s cubic-bezier(.2,1.8,.4,1); }
    @keyframes chosen { from { opacity: 0; transform: scale(.2) rotate(-40deg); } }
    @media (prefers-reduced-motion: reduce) { :host { animation: none; } }
  `],
  template: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.8" class="size-3.5"><path d="m4.5 10.5 3.8 3.8 7.2-8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
})
export class ChosenComponent {}
