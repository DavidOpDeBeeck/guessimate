import {Component, computed, inject, input} from '@angular/core';
import {LogoComponent} from '../../shared/ui/logo.component';
import {TabletopComponent} from '../tabletops/components/tabletop.component';
import {TabletopAnimations} from '../tabletops/services/tabletop-animations';
import {TabletopStore} from '../tabletops/services/tabletop.store';
import {CornerComponent} from './components/corner.component';
import {DockComponent} from './components/dock.component';
import {FieldComponent} from './components/field.component';
import {WatchersComponent} from './components/watchers.component';
import {namesOf, resultHeadline, votingHeadline} from './headline';
import {StickerDrag} from './stickers/drag';
import {StickerSheetComponent} from './stickers/sheet.component';
import {StickersStore} from './stickers/stickers.store';
import {hasVoted, TableStore} from './table.store';

/** The card table: what's happening, the seats, and the bottom edge with your hand and the deck. It fits the page, so what flies in from outside never makes it scroll. */
@Component({
  selector: 'app-table',
  imports: [CornerComponent, DockComponent, FieldComponent, LogoComponent, StickerSheetComponent, TabletopComponent, WatchersComponent],
  providers: [TableStore, StickersStore, StickerDrag, TabletopStore, TabletopAnimations],
  host: {
    class: 'relative isolate flex min-h-0 flex-1 flex-col text-stone-900 dark:text-stone-100',
    '[class.aside]': 'aside()',
    '[class.dark]': 'tabletop.look()?.dark',
    '[attr.data-ink]': 'tabletop.look()?.ink',
  },
  template: `
    <app-tabletop [taken]="field.taken()"/>
    <main class="min-h-0 flex-1 overflow-y-auto">
      <!-- As wide as the window, so what flies is cut off at its real edge. What's on it is at most 100rem wide. -->
      <div data-felt class="relative flex h-full min-h-[29rem] flex-col overflow-clip px-[max(0px,calc(50%-50rem))]">
        <header class="relative z-20 grid min-h-21 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] content-start items-start gap-x-2.5 px-4 pt-3 pb-1.5 @4xl:min-h-27 @4xl:gap-x-8 @4xl:px-6 @4xl:pt-4">
          <app-logo class="mt-0.5 mr-1 @4xl:-mr-3"/>
          <h1 class="col-start-2 row-start-1 line-clamp-3 min-h-[3.15rem] font-bricolage text-[1.45rem] leading-[1.08] font-semibold tracking-tight text-balance @max-[24rem]:text-xl @xl:line-clamp-2 @xl:min-h-0 @xl:text-4xl @6xl:line-clamp-1 @6xl:pb-1 @6xl:text-5xl">{{ headline() }}</h1>
          <app-corner class="col-start-3 row-span-2 row-start-1" [username]="table.me()?.username ?? ''"/>
          <!-- Where it's narrow it runs on under settings and you -->
          <div class="col-span-2 col-start-2 row-start-2 mt-1.5 min-w-0 @xl:col-span-1 @xl:col-start-2 @4xl:mt-2.5">
            <app-watchers [watching]="table.iWatch()" [others]="table.otherWatchers()" (switched)="table.switchRole()"/>
          </div>
          @if (field.phase() === 'piles' && noVote()) {
            <p class="fade col-span-2 col-start-2 row-start-3 mt-0.5 truncate text-sm text-on-table-soft @4xl:mt-1.5">No vote: {{ noVote() }}</p>
          }
        </header>
        <app-field #field class="mx-4 mb-6 @xl:mx-6 @4xl:mb-0" (takenBack)="dock.takeBack()"/>
        @let reacting = field.phase() === 'piles' && stickers.enabled();
        <app-dock #dock [seat]="field.mySeat" [air]="air" [handAway]="reacting">
          <!-- Always there, so it can come up as your cards go down and back -->
          <app-sticker-sheet [shown]="reacting"/>
        </app-dock>
      </div>
    </main>
    <!-- What flies: over everything, cut off at the table's edge -->
    <div #air data-air class="pointer-events-none fixed inset-0 z-50 overflow-clip" aria-hidden="true"></div>
  `,
  styles: `
    /* A screen comes out of the pictures at the top right, so those go at once, and the rest right after. Back in the other order. */
    app-corner { transition: opacity .1s .15s ease-out; }
    :host(.aside) app-corner { opacity: 0; transition: opacity .07s ease-out; }
    header > :not(app-corner), app-field, app-dock { transition: opacity .2s ease-out; }
    :host(.aside) :is(header > :not(app-corner), app-field, app-dock) { opacity: 0; transition: opacity .15s ease-out; }
    .fade { animation: fade .45s ease-out both; }
    @keyframes fade { from { opacity: 0; transform: translateY(6px); } }
    @media (prefers-reduced-motion: reduce) {
      .fade { animation: none; }
      :host :is(header > *, app-field, app-dock) { transition: none; }
    }
  `
})
export class TableComponent {
  /** A screen is open over it. */
  aside = input(false);

  protected readonly table = inject(TableStore);
  protected readonly stickers = inject(StickersStore);
  protected readonly tabletop = inject(TabletopStore);

  protected readonly headline = computed(() => this.table.revealed() ? resultHeadline(this.table.piles()) : votingHeadline(this.table.players()));
  protected readonly noVote = computed(() => this.table.revealed() ? namesOf(this.table.players().filter(player => !hasVoted(player))) : '');
}
