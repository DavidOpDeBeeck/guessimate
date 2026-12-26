import {Component, inject, input} from '@angular/core';
import {TabletopStore} from '../services/tabletop.store';

@Component({
  selector: 'guess-placemat',
  host: {class: 'pointer-events-none absolute top-[calc(var(--card)*-.14)] left-[calc(50%-var(--card)*.64)] block h-[calc(var(--card)*1.68)] w-[calc(var(--card)*1.28)]', 'aria-hidden': 'true'},
  styles: `
    div { position: absolute; inset: 0; background-size: 100% 100%; transition: opacity .6s ease-in-out; animation: lay .6s ease-in-out backwards; }
    .gone { opacity: 0; }
    @keyframes lay { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { div { transition: none; animation: none; } }
  `,
  template: `
    @for (layer of tabletop.layers(); track layer.id) {
      @let placemat = layer.look.placemat;
      @if (placemat.type === 'LAID') {
        <div [class.gone]="gone() || !$last" [style.background-image]="'url(' + placemat.drawing + ')'"></div>
      }
    }
  `
})
export class PlacematComponent {
  readonly gone = input(false);

  protected readonly tabletop = inject(TabletopStore);
}
