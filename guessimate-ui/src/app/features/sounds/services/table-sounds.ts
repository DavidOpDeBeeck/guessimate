import {DestroyRef, effect, inject, Injectable, untracked} from '@angular/core';
import {prefersReducedMotion} from '../../../shared/ui/motion';
import {Trick} from '../../session/models/session.model';
import {SessionStore} from '../../session/services/session.store';
import {StickersStore} from '../../table/stickers/stickers.store';
import {hasVoted, Player, TableStore} from '../../table/table.store';
import type {Voices} from '../audio/voices';
import {SoundsService} from './sounds.service';

type Cards = 'AT_SEATS' | 'GATHERED';

const AGREED_STILL = 60;

@Injectable()
export class TableSounds {
  private readonly table = inject(TableStore);
  private readonly session = inject(SessionStore);
  private readonly stickers = inject(StickersStore);
  private readonly sounds = inject(SoundsService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly coming = new Set<string>();
  private readonly waiting = new Set<number>();
  private mineInAir = 0;
  private cards: Cards = 'AT_SEATS';

  constructor() {
    let last: 'VOTING' | 'REVEALED' | 'UNKNOWN' = 'UNKNOWN';
    effect(() => {
      const now = this.session.disconnected() ? 'UNKNOWN' : this.table.completed() ? 'REVEALED' : 'VOTING';
      untracked(() => {
        if (now === 'UNKNOWN') this.silence();
        if (last === 'REVEALED' && now === 'VOTING') this.newRound();
      });
      if (now === 'VOTING') this.cards = 'AT_SEATS';
      last = now;
    });
    const hide = () => document.hidden && this.stopWaiting();
    document.addEventListener('visibilitychange', hide);
    this.destroyRef.onDestroy(() => {
      document.removeEventListener('visibilitychange', hide);
      this.silence();
    });
  }

  myCardFlies(from: number, seat: HTMLElement, ms: number): () => void {
    const stop = this.play(voices => voices.fly(ms, sideAt(from), sideOf(seat)));
    this.mineInAir++;
    return () => {
      this.mineInAir--;
      stop?.();
    };
  }

  cardComes(userId: string) {
    this.coming.add(userId);
  }

  cardLanded(userId: string, seat: HTMLElement | null, trick: Trick) {
    if (this.destroyRef.destroyed) return;
    this.coming.delete(userId);
    const players = untracked(this.table.players);
    const player = players.find(player => player.userId === userId);
    if (!player || !hasVoted(player)) return;
    const last = players.every(player => this.isIn(player));
    this.play(voices => voices.land({mine: player.self, pan: seat ? sideOf(seat) : 0, trick, last}));
  }

  myCardLanded(seat: HTMLElement, trick: Trick) {
    const me = untracked(this.table.players).find(player => player.self);
    if (me) this.cardLanded(me.userId, seat, trick);
  }

  cardTakenBack() {
    this.play(voices => voices.takeBack());
  }

  cardsTurnOver(delays: number[]) {
    delays.forEach((delay, i) => {
      const along = delays.length > 1 ? i / (delays.length - 1) : 0;
      const pan = delays.length > 1 ? (along - 0.5) * 0.5 : 0;
      this.playAfter(delay, voices => voices.turnOver(along, pan));
    });
  }

  cardsGathered() {
    this.cards = 'GATHERED';
  }

  everyoneAgrees(stacked: number) {
    this.playAfter(prefersReducedMotion() ? AGREED_STILL : stacked, voices => voices.agree());
  }

  stickerLanded(mine: boolean) {
    this.play(voices => voices.stick(mine));
  }

  private newRound() {
    this.silence();
    const handComesBack = this.cards === 'GATHERED' && this.stickers.enabled() && !this.table.iWatch();
    const cards = handComesBack ? this.table.deck().length : 0;
    this.play(voices => voices.newRound({cards, moves: !prefersReducedMotion()}));
  }

  private isIn(player: Player) {
    const inAir = player.self ? this.mineInAir > 0 : this.coming.has(player.userId);
    return hasVoted(player) && !inAir;
  }

  private play<T>(sound: (voices: Voices) => T) {
    return this.destroyRef.destroyed || untracked(this.session.disconnected) ? undefined : this.sounds.play(sound);
  }

  private playAfter(ms: number, sound: (voices: Voices) => void) {
    const timer = window.setTimeout(() => {
      this.waiting.delete(timer);
      this.play(sound);
    }, ms);
    this.waiting.add(timer);
  }

  private stopWaiting() {
    this.waiting.forEach(timer => clearTimeout(timer));
    this.waiting.clear();
  }

  private silence() {
    this.stopWaiting();
    this.sounds.silence();
  }
}

const sideAt = (x: number) => (x / innerWidth - 0.5) * 0.8;

function sideOf(element: HTMLElement) {
  const {left, width} = element.getBoundingClientRect();
  return sideAt(left + width / 2);
}
