import {Component, DestroyRef, effect, inject, input, signal, untracked} from '@angular/core';
import {Trick} from '../../session/models/session.model';
import {LeaveStyle} from '../motion/leave';
import {TableStore} from '../table.store';
import {PretendPlayer} from './players';
import {chooseStyle, isTryOut, setSlow, swapStyle} from './swap';

/** PROTOTYPE: choose how the old card leaves, and see it again and again. */
@Component({
  selector: 'app-swap-panel',
  host: {class: 'z-30 mx-3 mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-sm @5xl:absolute @5xl:m-0 @5xl:left-6 @5xl:top-36 @5xl:w-40 @5xl:flex-col @5xl:items-stretch @5xl:gap-4'},
  template: `
    <div class="flex flex-wrap justify-center gap-1.5 @5xl:flex-col">
      @for (option of STYLES; track option.style) {
        <button type="button" (click)="choose(option.style)" [attr.aria-pressed]="style() === option.style" [class]="CHIP + (style() === option.style ? ON : OFF)">{{ option.name }}</button>
      }
    </div>
    <div class="flex flex-wrap justify-center gap-1.5 @5xl:flex-col">
      <button type="button" data-mine (click)="mine()" [class]="CHIP + DO">Swap mine</button>
      @if (others.length) {
        <button type="button" data-sam (click)="sam()" [class]="CHIP + DO">Swap Sam’s</button>
      }
    </div>
    <div class="flex flex-wrap justify-center gap-1.5">
      @for (option of THROWS; track option.trick) {
        <button type="button" (click)="trick.set(option.trick)" [attr.aria-pressed]="trick() === option.trick" [class]="SMALL + (trick() === option.trick ? ON : OFF)">{{ option.name }}</button>
      }
      <button type="button" data-slow (click)="slower()" [attr.aria-pressed]="slow()" [class]="SMALL + (slow() ? ON : OFF)">Slow motion</button>
    </div>
  `
})
export class SwapPanelComponent {
  throwMine = input.required<(trick: Trick) => void>();

  private readonly table = inject(TableStore);
  protected readonly style = swapStyle;
  protected readonly trick = signal<Trick>('GLIDE');
  protected readonly slow = signal(false);
  protected others: PretendPlayer[] = [];
  private samsCard = 0;

  protected readonly STYLES: { style: LeaveStyle; name: string }[] = [
    {style: 'PASS', name: '1. Trade places'},
    {style: 'BUMP', name: '2. Knock away'},
    {style: 'SLIP', name: '3. Slip out'},
    {style: 'NOW', name: 'As it is now'},
  ];
  protected readonly THROWS: { trick: Trick; name: string }[] = [
    {trick: 'GLIDE', name: 'Tap'},
    {trick: 'SPIN', name: 'Spin'},
    {trick: 'SLAM', name: 'Slam'},
    {trick: 'LOOP', name: 'Loop'},
  ];
  protected readonly CHIP = 'cursor-pointer rounded-lg px-3 py-1.5 text-left font-bricolage font-semibold whitespace-nowrap ';
  protected readonly SMALL = 'cursor-pointer rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap ';
  protected readonly ON = 'bg-coral-text text-white';
  protected readonly OFF = 'text-on-table-soft outline-1 -outline-offset-1 outline-on-table-line';
  protected readonly DO = 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900';

  constructor() {
    const sessionId = untracked(() => this.table.lobby().sessionId);
    if (isTryOut(sessionId)) {
      const [sam, kim, robin] = this.others = ['Sam', 'Kim', 'Robin'].map(name => new PretendPlayer(sessionId, name));
      const deck = this.table.deck();
      sam!.vote(deck[3]!, 'GLIDE');
      kim!.vote(deck[4]!, 'GLIDE');
      // Robin keeps thinking, so the round stays open
      void robin;
      window.addEventListener('pagehide', () => this.leave());
    }
    // A new round: they're in again
    effect(() => {
      if (this.table.revealed() || !this.others.length) return;
      untracked(() => setTimeout(() => this.others.slice(0, 2).forEach((other, i) => {
        const name = ['Sam', 'Kim'][i];
        if (!this.table.players().find(player => player.username === name)?.card) other.vote(this.table.deck()[3 + i]!, 'GLIDE');
      }), 1500));
    });
    // So that the first swap is one
    if (this.others.length) setTimeout(() => !this.table.myCard() && this.mine(), 1200);
    inject(DestroyRef).onDestroy(() => {
      setSlow(1);
      this.leave();
    });
  }

  protected choose(style: LeaveStyle) {
    chooseStyle(style);
  }

  protected mine() {
    this.throwMine()(this.trick());
  }

  protected sam() {
    const deck = this.table.deck();
    this.samsCard = (this.samsCard + 1) % deck.length;
    this.others[0]!.vote(deck[this.samsCard]!, this.trick());
  }

  protected slower() {
    this.slow.update(slow => !slow);
    setSlow(this.slow() ? 5 : 1);
  }

  private leave() {
    this.others.forEach(other => other.leave());
  }
}
