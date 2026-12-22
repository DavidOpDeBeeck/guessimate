import {computed, effect, inject, Injectable, signal, untracked} from '@angular/core';
import {Emoji} from '../../session/models/session.model';
import {SessionStore} from '../../session/services/session.store';
import {TableStore} from '../table.store';
import {Spot} from './spots';

/** Without an answer after this long, your sticker comes back. */
const PATIENCE = 5000;

/** Who has which sticker out. Yours is on the table before the server says so, and goes back when it says no. */
@Injectable()
export class StickersStore {
  private readonly session = inject(SessionStore);
  private readonly table = inject(TableStore);

  readonly enabled = computed(() => this.table.lobby().configuration.reactionsEnabled);
  /** Without a role the server doesn't listen. */
  readonly canReact = computed(() => this.enabled() && this.table.revealed() && !!this.table.me()?.role && !this.session.disconnected());

  private readonly answered = computed(() => this.table.me()?.reaction ?? null);
  /** Which one you want out while the server hasn't answered yet, and what it last said. */
  private readonly asked = signal<{ wanted: Emoji | null; before: Emoji | null; round: string } | null>(null);
  private patience = 0;
  readonly mine = computed(() => {
    const asked = this.asked();
    return asked ? asked.wanted : this.answered();
  });

  /** Where you put yours, if you did. Only this screen knows. `n` counts up, so it lands again when you move it. */
  readonly place = signal<(Spot & { n: number }) | null>(null);
  private count = 0;

  readonly out = computed(() => {
    if (!this.table.revealed()) return [];
    return this.table.lobby().users.flatMap(({userId, self, reaction}) => {
      const type = self ? this.mine() : reaction;
      return type ? [{by: userId, self, type}] : [];
    });
  });
  readonly totals = computed(() => {
    const totals = new Map<Emoji, number>();
    for (const {type} of this.out()) totals.set(type, (totals.get(type) ?? 0) + 1);
    return totals;
  });

  readonly hint = computed(() => {
    if (!this.table.me()?.role) return 'Play again to react';
    return this.mine() ? 'Waiting for the next round' : 'Pick a sticker';
  });

  constructor() {
    effect(() => {
      const asked = this.asked();
      if (!asked) return;
      if (!this.canReact() || asked.round !== this.table.lobby().previousEstimationId) return this.settle();
      if (this.answered() !== asked.before) untracked(() => this.ask(asked.wanted));
    });
  }

  /** Puts this one out instead of the one you had, in the same place, or takes it back. */
  tap(type: Emoji) {
    if (!this.canReact()) return;
    if (!this.mine()) this.place.set(null);
    this.want(this.mine() === type ? null : type);
  }

  /** Puts this one here, whether it was out already or not. */
  put(type: Emoji, spot: Spot) {
    if (!this.canReact()) return;
    this.place.set({...spot, n: ++this.count});
    if (this.mine() !== type) this.want(type);
  }

  private want(wanted: Emoji | null) {
    // One question at a time: the same reaction again means taking it off, so the server's answer has to be in first
    if (this.asked()) this.asked.update(asked => asked && {...asked, wanted});
    else this.ask(wanted);
  }

  private ask(wanted: Emoji | null) {
    const before = this.answered();
    this.settle();
    const reaction = wanted ?? before;
    if (wanted === before || !reaction) return;
    this.session.sendReaction(reaction);
    this.asked.set({wanted, before, round: this.table.lobby().previousEstimationId});
    this.patience = window.setTimeout(() => this.settle(), PATIENCE);
  }

  private settle() {
    clearTimeout(this.patience);
    this.asked.set(null);
  }
}
