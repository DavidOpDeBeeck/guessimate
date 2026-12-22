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
      // Without its drawings it's still a light or a dark table
      Promise.allSettled([look.surface, look.placemat?.drawing, look.overlay].map(drawn)).then(lay);
    });
  }

  /** It covers what's under it. */
  covered(top: Layer) {
    this.layers.update(layers => layers.slice(layers.indexOf(top)));
  }
}

/** Fetched and ready to show, so it never shows half. */
async function drawn(drawing: string | null | undefined) {
  if (!drawing) return;
  const image = new Image();
  image.src = drawing;
  await image.decode();
}
