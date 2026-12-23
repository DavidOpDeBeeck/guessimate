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
    const lobby = this.session.lobby();
    const tabletop = lobby && this.tabletops.find(lobby.configuration.tabletop);
    return tabletop ? this.tabletops.lookOf(tabletop) : undefined;
  }, {equal: (a, b) => a?.surface === b?.surface});
  private count = 0;

  constructor() {
    effect(onCleanup => {
      const look = this.wanted();
      if (!look || look.surface === untracked(this.look)?.surface) return;
      let replaced = false;
      onCleanup(() => replaced = true);
      const lay = () => {
        if (!replaced) this.layers.update(layers => [...layers, {id: this.count++, look}]);
      };
      Promise.allSettled([look.surface, look.placemat?.drawing, look.overlay].map(drawn)).then(lay);
    });
  }

  covered(top: Layer) {
    this.layers.update(layers => layers.slice(layers.indexOf(top)));
  }
}

async function drawn(drawing: string | null | undefined) {
  if (!drawing) return;
  const image = new Image();
  image.src = drawing;
  await image.decode();
}
