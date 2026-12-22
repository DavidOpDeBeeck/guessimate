import {afterNextRender, Component, computed, DestroyRef, ElementRef, inject, input, signal, viewChild} from '@angular/core';
import {TabletopAnimations} from '../services/tabletop-animations';
import {TabletopStore} from '../services/tabletop.store';

/** What lies at the edge stays this close to the sides, and is only there when the cards leave that much free. In pixels. */
const EDGE = 136;
/** On less than this there's only the table. */
const SMALLEST = {width: 896, height: 640};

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
        <div class="overlay absolute inset-0" [class.gone]="!$last || !roomy()" [style.background-image]="'url(' + overlay + ')'"></div>
      }
    }
  `
})
export class TabletopComponent {
  /** How much of its width the cards take, from the middle. */
  taken = input.required<number>();

  protected readonly tabletop = inject(TabletopStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly size = signal({width: 0, height: 0});
  protected readonly roomy = computed(() => {
    const {width, height} = this.size();
    return width >= SMALLEST.width && height >= SMALLEST.height && (width - this.taken()) / 2 >= EDGE;
  });
  private readonly moving = viewChild.required<ElementRef<HTMLElement>>('moving');

  constructor() {
    const animations = inject(TabletopAnimations);
    const observer = new ResizeObserver(() => this.size.set({width: this.host.clientWidth, height: this.host.clientHeight}));
    afterNextRender(() => {
      animations.on(this.moving().nativeElement);
      observer.observe(this.host);
    });
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }
}
