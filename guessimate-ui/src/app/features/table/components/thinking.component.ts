import {afterRenderEffect, Component, computed, ElementRef, inject, viewChild} from '@angular/core';
import {placeLookOf} from '../../tabletops/place-looks';
import {TabletopStore} from '../../tabletops/services/tabletop.store';

/** The seat of someone still choosing: a line runs along its edge, or along the place it lies on, in step for everyone. */
@Component({
  selector: 'app-thinking',
  host: {class: 'relative block size-full', role: 'img', 'aria-label': 'Still choosing'},
  styles: `
    rect { x: 1px; y: 1px; width: calc(100% - 2px); height: calc(100% - 2px); rx: calc(var(--card) * .135); }
    .runner { stroke-dasharray: .16 .84; animation: run 4s linear infinite; }
    @keyframes run { to { stroke-dashoffset: -1; } }
    @media (prefers-reduced-motion: reduce) { .runner { animation: none; } }
  `,
  template: `
    @if (place(); as place) {
      <svg fill="none" aria-hidden="true" viewBox="0 0 100 140" class="absolute inset-0 size-full overflow-visible">
        <path #runner [attr.d]="place.line" stroke-width="1.8" stroke-linecap="round" pathLength="1" class="runner stroke-on-table-runner"/>
      </svg>
    } @else {
      <svg fill="none" aria-hidden="true" class="absolute inset-0 size-full overflow-visible">
        <rect stroke-width="2" class="stroke-on-table-track"/>
        <rect #runner stroke-width="2.5" stroke-linecap="round" pathLength="1" class="runner stroke-on-table-runner"/>
      </svg>
    }
  `
})
export class ThinkingComponent {
  private readonly tabletop = inject(TabletopStore);
  protected readonly place = computed(() => placeLookOf(this.tabletop.look()?.id));
  private readonly runner = viewChild.required<ElementRef<SVGElement>>('runner');

  constructor() {
    // They all run off the page's own clock, whenever they began
    afterRenderEffect(() => this.runner().nativeElement.getAnimations().forEach(run => run.startTime = 0));
  }
}
