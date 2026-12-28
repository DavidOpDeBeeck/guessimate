import {computed, effect, inject, Injectable, signal, untracked} from '@angular/core';
import {Emoji, Reaction, Round} from '../../session/models/session.model';
import {isSameReaction, NO_REACTION} from '../../session/models/votes';
import {SessionStore} from '../../session/services/session.store';
import {prepareStickers, stickerReady} from '../../stickers/drawing';
import {stickers} from '../../stickers/stickers';
import {TableStore} from '../table.store';
import {Spot} from './spots';

const PATIENCE = 5000;

type Question = { type: 'NONE' } | { type: 'ASKED'; wanted: Reaction; before: Reaction; round: Round };

@Injectable()
export class StickersStore {
  private readonly session = inject(SessionStore);
  private readonly table = inject(TableStore);

  private readonly reactionsEnabled = computed(() => this.table.lobby().configuration.reactionsEnabled);
  readonly enabled = computed(() => this.reactionsEnabled() && stickers.some(({id}) => stickerReady(id)));
  readonly canReact = computed(() => this.enabled() && this.table.revealed() && this.decided() && !this.session.disconnected());

  private readonly answered = computed(() => this.table.me()?.reaction ?? NO_REACTION);
  private readonly question = signal<Question>({type: 'NONE'});
  private patience = 0;
  readonly mine = computed(() => {
    const question = this.question();
    return question.type === 'ASKED' ? question.wanted : this.answered();
  });

  readonly place = signal<(Spot & { n: number }) | null>(null);
  private count = 0;

  readonly out = computed(() => {
    if (!this.table.revealed()) return [];
    return this.table.lobby().users.flatMap(({userId, self, reaction}) => {
      const shown = self ? this.mine() : reaction;
      return shown.type === 'GIVEN' && stickerReady(shown.emoji) ? [{by: userId, self, type: shown.emoji}] : [];
    });
  });
  readonly totals = computed(() => {
    const totals = new Map<Emoji, number>();
    for (const {type} of this.out()) totals.set(type, (totals.get(type) ?? 0) + 1);
    return totals;
  });

  readonly hint = computed(() => {
    if (!this.decided()) return 'Play again to react';
    return this.mine().type === 'GIVEN' ? 'Waiting for the next round' : 'Pick a sticker';
  });

  constructor() {
    effect(() => {
      if (this.table.completed() && this.reactionsEnabled()) prepareStickers();
    });

    effect(() => {
      const question = this.question();
      if (question.type === 'NONE') return;
      if (!this.canReact() || question.round !== this.table.lobby().round) return this.settle();
      if (!isSameReaction(this.answered(), question.before)) untracked(() => this.ask(question.wanted));
    });
  }

  tap(type: Emoji) {
    if (!this.canReact()) return;
    if (this.mine().type === 'NONE') this.place.set(null);
    this.want(this.isMine(type) ? NO_REACTION : {type: 'GIVEN', emoji: type});
  }

  put(type: Emoji, spot: Spot) {
    if (!this.canReact()) return;
    this.place.set({...spot, n: ++this.count});
    if (!this.isMine(type)) this.want({type: 'GIVEN', emoji: type});
  }

  isMine(type: Emoji) {
    const mine = this.mine();
    return mine.type === 'GIVEN' && mine.emoji === type;
  }

  private decided() {
    const me = this.table.me();
    return !!me && me.seat.type !== 'UNDECIDED';
  }

  private want(wanted: Reaction) {
    const question = this.question();
    if (question.type === 'ASKED') this.question.set({...question, wanted});
    else this.ask(wanted);
  }

  private ask(wanted: Reaction) {
    const before = this.answered();
    this.settle();
    if (isSameReaction(wanted, before)) return;
    const reaction = wanted.type === 'GIVEN' ? wanted : before;
    if (reaction.type === 'GIVEN') this.session.sendReaction(reaction.emoji);
    this.question.set({type: 'ASKED', wanted, before, round: this.table.lobby().round});
    this.patience = window.setTimeout(() => this.settle(), PATIENCE);
  }

  private settle() {
    clearTimeout(this.patience);
    this.question.set({type: 'NONE'});
  }
}
