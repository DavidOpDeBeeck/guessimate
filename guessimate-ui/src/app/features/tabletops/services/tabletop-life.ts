import {DestroyRef, effect, inject, Injectable, signal, untracked} from '@angular/core';
import {fromEvent} from 'rxjs';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {TableStore} from '../../table/table.store';
import type {Life, Stage} from '../life/stage';
import {TabletopLook} from './tabletop.service';
import {drawn, TabletopStore} from './tabletop.store';

/** What moves on each table, fetched only when it's on. One that isn't here keeps still. */
const LIVES: Record<string, () => Promise<{ life: Life }>> = {
  'linen': () => import('../life/linen'),
  'oak': () => import('../life/oak'),
  'pond': () => import('../life/pond'),
  'felt': () => import('../life/felt'),
};

/** Until something moves for the first time, from one time to the next, and when it isn't a good moment. In milliseconds. */
const FIRST = [20_000, 60_000] as const;
const NEXT = [60_000, 180_000] as const;
const LATER = [5_000, 10_000] as const;

/** Something moves on the table now and then, for each person at their own moment. Between two of those nothing runs. */
@Injectable()
export class TabletopLife {
  private readonly table = inject(TableStore);
  private readonly tabletop = inject(TabletopStore);

  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');
  /** You can see it, and don't mind that it moves. */
  private readonly watched = signal(this.isWatched());

  private host?: HTMLElement;
  private current?: { life: Life; newStage: () => Stage };
  private readonly stages = new Set<Stage>();
  /** Where it moves because everyone picked the same. */
  private together?: Stage;
  private timer = 0;

  constructor() {
    const check = () => this.watched.set(this.isWatched());
    fromEvent(document, 'visibilitychange').pipe(takeUntilDestroyed()).subscribe(check);
    fromEvent(this.calm, 'change').pipe(takeUntilDestroyed()).subscribe(check);
    inject(DestroyRef).onDestroy(() => this.stop());

    effect(onCleanup => {
      const look = this.tabletop.look();
      const load = look && LIVES[look.id];
      if (!load || !this.watched()) return;
      let gone = false;
      onCleanup(() => {
        gone = true;
        untracked(() => this.stop());
      });
      Promise.all([load(), import('../life/stage')]).then(async ([{life}, {Stage}]) => {
        // Without them the rest still moves
        await Promise.allSettled((life.parts ?? []).map(part => drawn(look.part(part))));
        if (gone) return;
        this.current = {life, newStage: () => new Stage(this.host!, look)};
        this.wait(FIRST);
      }).catch(() => {
        // Then it keeps still
      });
    });
  }

  /** Where it moves: over the drawing of the table and under the cards. */
  on(host: HTMLElement) {
    this.host = host;
  }

  /** A card has just landed on this seat. */
  land(seat: HTMLElement) {
    const land = this.current?.life.land;
    if (land) this.show((_, stage) => land(stage, stage.middleOf(seat), seat));
  }

  /** Everyone picked the same card. */
  same() {
    const shown = this.show((life, stage) => {
      life.same(stage);
      this.together = stage;
    });
    if (shown) this.wait(NEXT);
  }

  /** Their cards leave the table, and what still moves around them goes too. */
  apart() {
    this.together?.clear();
    this.together = undefined;
  }

  private wait([low, high]: readonly [number, number]) {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      // Not while a card flies or the table counts down
      const busy = this.table.moving() || this.table.secondsLeft() !== null || this.stages.size;
      this.wait(busy || !this.show((life, stage) => life.now(stage)) ? LATER : NEXT);
    }, low + Math.random() * (high - low));
  }

  private show(moment: (life: Life, stage: Stage) => void) {
    // Not under another screen
    if (!this.current || !this.host || this.host.closest('[inert]')) return false;
    const stage = this.current.newStage();
    moment(this.current.life, stage);
    this.stages.add(stage);
    stage.over().then(() => this.stages.delete(stage));
    return true;
  }

  private stop() {
    clearTimeout(this.timer);
    this.current = undefined;
    this.stages.forEach(stage => stage.clear());
  }

  private isWatched() {
    return !document.hidden && !this.calm.matches;
  }
}
