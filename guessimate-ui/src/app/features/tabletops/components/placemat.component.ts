import {Component, inject, input} from '@angular/core';
import {TabletopStore} from '../services/tabletop.store';

@Component({
  selector: 'guess-placemat',
  host: {class: 'pointer-events-none absolute top-[calc(var(--card)*-.14)] left-[calc(50%-var(--card)*.64)] block h-[calc(var(--card)*1.68)] w-[calc(var(--card)*1.28)]', 'aria-hidden': 'true'},
  template: `
    @for (layer of tabletop.layers(); track layer.id) {
      @let placemat = layer.look.placemat;
      @if (placemat && placemat.type === 'READY') {
        <div class="absolute inset-0 bg-size-[100%_100%] transition-opacity duration-600 ease-[ease-in-out] motion-safe:animate-lay motion-reduce:transition-none" [class.opacity-0]="gone() || !$last" [style.background-image]="placemat.background"></div>
      }
    }
  `
})
export class PlacematComponent {
  readonly gone = input(false);

  protected readonly tabletop = inject(TabletopStore);
}
