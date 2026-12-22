import {Component, inject, input} from '@angular/core';
import {TabletopStore} from '../services/tabletop.store';

/** Where a card goes, as it looks on this table: let into it, stitched on it, or nothing at all. It sticks out 14% of the card's width all around. */
@Component({
  selector: 'app-placemat',
  host: {class: 'pointer-events-none absolute top-[calc(var(--card)*-.14)] left-[calc(50%-var(--card)*.64)] block h-[calc(var(--card)*1.68)] w-[calc(var(--card)*1.28)]', 'aria-hidden': 'true'},
  styles: `
    /* Fades along with the table itself */
    div { position: absolute; inset: 0; background-size: 100% 100%; transition: opacity .6s ease-in-out; animation: lay .6s ease-in-out backwards; }
    .gone { opacity: 0; }
    @keyframes lay { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { div { transition: none; animation: none; } }
  `,
  template: `
    @for (layer of tabletop.layers(); track layer.id) {
      @if (layer.look.placemat; as placemat) {
        <div [class.gone]="gone() || !$last" [style.background-image]="'url(' + placemat.drawing + ')'"></div>
      }
    }
  `
})
export class PlacematComponent {
  /** The cards are leaving. */
  readonly gone = input(false);

  protected readonly tabletop = inject(TabletopStore);
}
