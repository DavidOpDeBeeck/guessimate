import {computed, effect, inject, Injectable, signal, untracked} from '@angular/core';
import {SessionStore} from '../../session/services/session.store';
import {TabletopLook, TabletopService} from './tabletop.service';

export type Layer = { id: number; look: TabletopLook };

/** The table under the cards. Another one lies over the last once its drawing is there, so it never shows half. */
@Injectable()
export class TabletopStore {
  private readonly session = inject(SessionStore);
  private readonly tabletops = inject(TabletopService);

  /** From the bottom up. More than one only while the top one fades in. */
  readonly layers = signal<Layer[]>([]);
  /** What the text on it goes by. */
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
      let replaced = false;
      onCleanup(() => replaced = true);
      const lay = () => {
        if (!replaced) this.layers.update(layers => [...layers, {id: this.count++, look}]);
      };
      // Without its drawing it's still a light or a dark table
      Promise.allSettled([look.drawing, look.place].map(drawn)).then(lay);
    });
  }

  /** It covers what's under it. */
  covered(top: Layer) {
    this.layers.update(layers => layers.slice(layers.indexOf(top)));
  }
}

/** Fetched and ready to show, so it never shows half. */
export async function drawn(drawing: string | null) {
  if (!drawing) return;
  const image = new Image();
  image.src = drawing;
  await image.decode();
}
