import {afterNextRender, Component, computed, DestroyRef, ElementRef, inject, input, signal, viewChild} from '@angular/core';
import {TabletopAnimations} from '../services/tabletop-animations';
import {TabletopStore} from '../services/tabletop.store';

const EDGE = 136;
const SMALLEST = {width: 896, height: 640};

@Component({
  selector: 'guess-tabletop',
  host: {class: 'pointer-events-none absolute inset-0 -z-10 block', 'aria-hidden': 'true'},
  template: `
    @for (layer of tabletop.layers(); track layer.id) {
      <div [class]="'absolute inset-0 animate-lay bg-size-[100%_100%] motion-reduce:[animation-duration:1ms] ' + (layer.look.dark ? 'bg-table-dark' : 'bg-table')" [style.background-image]="'url(' + layer.look.surface + ')'" (animationend)="tabletop.covered(layer)"></div>
    }
    <div #moving class="absolute inset-0 overflow-clip"></div>
    @for (layer of tabletop.layers(); track layer.id) {
      @let overlay = layer.look.overlay;
      @if (overlay.type === 'SHOWN') {
        <div class="absolute inset-0 bg-size-[100%_100%] transition-opacity duration-600 ease-[ease-in-out] motion-safe:animate-lay motion-reduce:transition-none" [class.opacity-0]="!$last || !roomy()" [style.background-image]="'url(' + overlay.drawing + ')'"></div>
      }
    }
  `
})
export class TabletopComponent {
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
