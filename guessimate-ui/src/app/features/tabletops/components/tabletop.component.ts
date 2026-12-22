import {afterNextRender, Component, ElementRef, inject, viewChild} from '@angular/core';
import {TabletopLife} from '../services/tabletop-life';
import {TabletopStore} from '../services/tabletop.store';

/** The table itself, under everything on it. */
@Component({
  selector: 'app-tabletop',
  host: {class: 'pointer-events-none absolute inset-0 -z-10 block', 'aria-hidden': 'true'},
  styles: `
    .layer { background-size: 100% 100%; animation: lay .6s ease-in-out both; }
    @keyframes lay { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .layer { animation-duration: 1ms; } }
  `,
  template: `
    @for (layer of tabletop.layers(); track layer.id) {
      <div [class]="'layer absolute inset-0 ' + (layer.look.dark ? 'bg-table-dark' : 'bg-table')" [style.background-image]="'url(' + layer.look.drawing + ')'" (animationend)="tabletop.covered(layer)"></div>
    }
    <div #life class="absolute inset-0 overflow-clip"></div>
  `
})
export class TabletopComponent {
  protected readonly tabletop = inject(TabletopStore);
  private readonly life = viewChild.required<ElementRef<HTMLElement>>('life');

  constructor() {
    const life = inject(TabletopLife);
    afterNextRender(() => life.on(this.life().nativeElement));
  }
}
