import {DestroyRef, effect, inject, Injectable, signal, untracked} from '@angular/core';
import {fromEvent} from 'rxjs';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {TableStore} from '../../table/table.store';
import type {Animations} from '../animations/library';
import type {Stage, TableAnimation} from '../animations/stage';
import {TabletopStore} from './tabletop.store';

const FIRST = [20_000, 60_000] as const;
const NEXT = [60_000, 180_000] as const;
const LATER = [5_000, 10_000] as const;

@Injectable()
export class TabletopAnimations {
  private readonly table = inject(TableStore);
  private readonly tabletop = inject(TabletopStore);

  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly watched = signal(this.isWatched());

  private host?: HTMLElement;
  private current?: Animations;
  private readonly stages = new Set<Stage>();
  private together?: Stage;
  private timer = 0;

  constructor() {
    const check = () => this.watched.set(this.isWatched());
    fromEvent(document, 'visibilitychange').pipe(takeUntilDestroyed()).subscribe(check);
    fromEvent(this.calm, 'change').pipe(takeUntilDestroyed()).subscribe(check);
    inject(DestroyRef).onDestroy(() => this.stop());

    effect(onCleanup => {
      const look = this.tabletop.look();
      if (!look || look.animations.type === 'NONE' || !this.watched()) return;
      let gone = false;
      onCleanup(() => {
        gone = true;
        untracked(() => this.stop());
      });
      import('../animations/library').then(({animationsOf}) => animationsOf(look)).then(animations => {
        if (gone) return;
        this.current = animations;
        this.wait(FIRST);
      }).catch(() => {
      });
    });
  }

  on(host: HTMLElement) {
    this.host = host;
  }

  cardLanded(seat: HTMLElement) {
    this.play(this.current?.cardLanded, seat);
  }

  consensus() {
    this.together = this.play(this.current?.consensus);
    if (this.together) this.wait(NEXT);
  }

  apart() {
    this.together?.clear();
    this.together = undefined;
  }

  private wait([low, high]: readonly [number, number]) {
    clearTimeout(this.timer);
    const ambient = this.current?.ambient;
    if (!ambient) return;
    this.timer = window.setTimeout(() => {
      const busy = this.table.moving() || this.table.revealing() || this.table.secondsLeft() !== null || this.stages.size;
      this.wait(busy || !this.play(ambient()) ? LATER : NEXT);
    }, low + Math.random() * (high - low));
  }

  private play(animation: TableAnimation | undefined, seat?: HTMLElement) {
    if (!animation || !this.current || !this.host || this.host.closest('[inert]')) return undefined;
    const stage = this.current.newStage(this.host, seat);
    animation(stage);
    this.stages.add(stage);
    stage.over().then(() => this.stages.delete(stage));
    return stage;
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
