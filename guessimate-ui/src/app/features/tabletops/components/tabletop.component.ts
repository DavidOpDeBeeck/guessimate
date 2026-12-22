import {afterNextRender, Component, ElementRef, inject, viewChild} from '@angular/core';
import {TabletopAnimations} from '../services/tabletop-animations';
import {TabletopStore} from '../services/tabletop.store';

/** The table itself, under everything on it. */
@Component({
  selector: 'app-tabletop',
  host: {class: 'pointer-events-none absolute inset-0 -z-10 block', 'aria-hidden': 'true'},
  styles: `
    .layer, .overlay { background-size: 100% 100%; animation: lay .6s ease-in-out backwards; }
    .overlay { transition: opacity .6s ease-in-out; }
    .gone { opacity: 0; }
    @keyframes lay { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .layer { animation-duration: 1ms; } .overlay { transition: none; animation: none; } }
  `,
  template: `
    @for (layer of tabletop.layers(); track layer.id) {
      <div [class]="'layer absolute inset-0 ' + (layer.look.dark ? 'bg-table-dark' : 'bg-table')" [style.background-image]="'url(' + layer.look.surface + ')'" (animationend)="tabletop.covered(layer)"></div>
    }
    <div #moving class="absolute inset-0 overflow-clip"></div>
    @for (layer of tabletop.layers(); track layer.id) {
      @if (layer.look.overlay; as overlay) {
        <div class="overlay absolute inset-0" [class.gone]="!$last" [style.background-image]="'url(' + overlay + ')'"></div>
      }
    }
  `
})
export class TabletopComponent {
  protected readonly tabletop = inject(TabletopStore);
  private readonly moving = viewChild.required<ElementRef<HTMLElement>>('moving');

  constructor() {
    const animations = inject(TabletopAnimations);
    afterNextRender(() => animations.on(this.moving().nativeElement));
  }
}
