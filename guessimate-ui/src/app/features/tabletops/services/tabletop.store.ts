import {computed, effect, inject, Injectable, signal, untracked} from '@angular/core';
import {SessionStore} from '../../session/services/session.store';
import {TabletopLook, TabletopService} from './tabletop.service';

export type Layer = { id: number; look: TabletopLook };

@Injectable()
export class TabletopStore {
  private readonly session = inject(SessionStore);
  private readonly tabletops = inject(TabletopService);

  readonly layers = signal<Layer[]>([]);
  readonly look = computed(() => this.layers().at(-1)?.look);

  private readonly wanted = computed(() => {
    const tabletop = this.tabletops.find(this.session.lobby()?.configuration.tabletop ?? null);
    return tabletop && this.tabletops.lookOf(tabletop);
  }, {equal: (a, b) => a?.drawing === b?.drawing});
  private count = 0;

  constructor() {
    effect(onCleanup => {
      const look = this.wanted();
      if (!look || look.drawing === untracked(this.look)?.drawing) return;
      const image = new Image();
      let replaced = false;
      onCleanup(() => replaced = true);
      const lay = () => {
        if (!replaced) this.layers.update(layers => [...layers, {id: this.count++, look}]);
      };
      image.src = look.drawing;
      image.decode().then(lay, lay);
    });
  }

  covered(top: Layer) {
    this.layers.update(layers => layers.slice(layers.indexOf(top)));
  }
}
