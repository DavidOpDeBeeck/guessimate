import {computed, effect, inject, Injectable, signal, untracked} from '@angular/core';
import {SessionStore} from '../../session/services/session.store';
import {tabletopFor} from '../tabletops';
import {Preview, TabletopLook, TabletopService} from './tabletop.service';

export type Layer = { id: number; look: TabletopLook };

const sameTable = (a?: Preview, b?: Preview) => a?.tabletop === b?.tabletop && a?.dark === b?.dark;

@Injectable()
export class TabletopStore {
  private readonly session = inject(SessionStore);
  private readonly tabletops = inject(TabletopService);

  readonly layers = signal<Layer[]>([]);
  readonly look = computed(() => this.layers().at(-1)?.look);
  readonly placemat = computed(() => {
    const placemat = this.look()?.placemat;
    return placemat?.type === 'READY' ? placemat : undefined;
  });

  private readonly voting = computed(() => this.session.lobby()?.round.type === 'VOTING');

  private readonly wanted = computed(() => {
    const lobby = this.session.lobby();
    return lobby ? this.tabletops.preview(tabletopFor(lobby.configuration.tabletop)) : undefined;
  }, {equal: sameTable});
  private count = 0;

  constructor() {
    effect(onCleanup => {
      const preview = this.wanted();
      if (!preview) return;
      const current = untracked(this.look);
      const retry = this.voting() && current?.placemat?.type === 'FAILED';
      if (sameTable(preview, current) && !retry) return;
      let replaced = false;
      onCleanup(() => replaced = true);
      this.tabletops.load(preview).then(look => {
        if (!replaced) this.layers.update(layers => [...layers, {id: this.count++, look}]);
      });
    });
  }

  covered(top: Layer) {
    this.layers.update(layers => layers.slice(layers.indexOf(top)));
  }
}
