import {afterNextRender, Component, ElementRef, viewChild} from '@angular/core';

/** The seat of someone still choosing: a line runs along its edge, in step for everyone. */
@Component({
  selector: 'app-thinking',
  host: {class: 'relative block size-full', role: 'img', 'aria-label': 'Still choosing'},
  styles: `
    rect { x: 1px; y: 1px; width: calc(100% - 2px); height: calc(100% - 2px); rx: calc(var(--card) * .135); }
    .runner { stroke-dasharray: .16 .84; animation: run 2.8s linear infinite; }
    @keyframes run { to { stroke-dashoffset: -1; } }
    @media (prefers-reduced-motion: reduce) { .runner { animation: none; } }
  `,
  template: `
    <svg fill="none" aria-hidden="true" class="absolute inset-0 size-full overflow-visible">
      <rect stroke-width="2" class="stroke-stone-200 dark:stroke-stone-700"/>
      <rect #runner stroke-width="2.5" stroke-linecap="round" pathLength="1" class="runner stroke-stone-500 dark:stroke-stone-300"/>
    </svg>
  `
})
export class ThinkingComponent {
  private readonly runner = viewChild.required<ElementRef<SVGRectElement>>('runner');

  constructor() {
    // They all run off the page's own clock, whenever they began
    afterNextRender(() => this.runner().nativeElement.getAnimations().forEach(run => run.startTime = 0));
  }
}
