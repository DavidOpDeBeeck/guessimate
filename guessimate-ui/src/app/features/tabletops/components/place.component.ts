import {Component, inject, input} from '@angular/core';
import {TabletopStore} from '../services/tabletop.store';

/** Where a card goes, as it looks on this table: let into it, stitched on it, or nothing at all. A bit larger than the card, so it shows around it. */
@Component({
  selector: 'app-place',
  host: {class: 'pointer-events-none absolute top-[calc(var(--card)*-.045)] left-[calc(50%-var(--card)*.545)] block h-[calc(var(--card)*1.49)] w-[calc(var(--card)*1.09)]', 'aria-hidden': 'true'},
  styles: `
    /* Fades along with the table itself */
    div { position: absolute; inset: 0; background-size: 100% 100%; transition: opacity .6s ease-in-out; animation: lay .6s ease-in-out backwards; }
    .gone { opacity: 0; }
    @keyframes lay { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { div { transition: none; animation: none; } }
  `,
  template: `
    @for (layer of tabletop.layers(); track layer.id) {
      @if (layer.look.place; as place) {
        <div [class.gone]="gone() || !$last" [style.background-image]="'url(' + place + ')'"></div>
      }
    }
  `
})
export class PlaceComponent {
  /** The cards are leaving. */
  readonly gone = input(false);

  protected readonly tabletop = inject(TabletopStore);
}
