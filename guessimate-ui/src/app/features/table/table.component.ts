import {Component, computed, inject, input} from '@angular/core';
import {LogoComponent} from '../../shared/ui/logo.component';
import {TableSounds} from '../sounds/services/table-sounds';
import {TabletopComponent} from '../tabletops/components/tabletop.component';
import {TabletopAnimations} from '../tabletops/services/tabletop-animations';
import {TabletopStore} from '../tabletops/services/tabletop.store';
import {CornerComponent} from './components/corner.component';
import {DockComponent} from './components/dock.component';
import {FieldComponent} from './components/field.component';
import {WatchersComponent} from './components/watchers.component';
import {resultHeadline, votingHeadline} from './headline';
import {StickerDrag} from './stickers/drag';
import {StickerSheetComponent} from './stickers/sheet.component';
import {StickersStore} from './stickers/stickers.store';
import {TableStore} from './table.store';

@Component({
  selector: 'guess-table',
  imports: [CornerComponent, DockComponent, FieldComponent, LogoComponent, StickerSheetComponent, TabletopComponent, WatchersComponent],
  providers: [TableStore, StickersStore, StickerDrag, TabletopStore, TabletopAnimations, TableSounds],
  host: {
    class: 'relative isolate flex min-h-0 flex-1 flex-col text-stone-900 dark:text-stone-100',
    '[class.aside]': 'aside()',
    '[class.dark]': 'tabletop.look()?.dark',
    '[attr.data-ink]': 'tabletop.look()?.ink',
  },
  template: `
    <guess-tabletop [taken]="field.taken()"/>
    <main class="min-h-0 flex-1 overflow-y-auto">
      <div data-felt class="relative flex h-full min-h-[29rem] flex-col overflow-clip px-[max(0px,calc(50%-50rem))]">
        <header class="relative z-20 grid min-h-21 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] content-start items-start gap-x-2.5 px-4 pt-3 pb-1.5 @4xl:min-h-27 @4xl:gap-x-8 @4xl:px-6 @4xl:pt-4">
          <guess-logo class="mt-0.5 mr-1 @4xl:-mr-3"/>
          <h1 class="col-start-2 row-start-1 line-clamp-3 min-h-[3.15rem] font-bricolage text-[1.45rem] leading-[1.08] font-semibold tracking-tight text-balance @max-[24rem]:text-xl @xl:line-clamp-2 @xl:min-h-0 @xl:text-4xl @6xl:line-clamp-1 @6xl:pb-1 @6xl:text-5xl">{{ headline() }}</h1>
          <guess-corner class="col-start-3 row-span-2 row-start-1" [username]="table.me()?.username ?? ''"/>
          <div class="col-span-2 col-start-2 row-start-2 mt-1.5 min-w-0 @xl:col-span-1 @xl:col-start-2 @4xl:mt-2.5">
            <guess-watchers [watching]="table.iWatch()" [others]="table.otherWatchers()" (switched)="table.switchRole()"/>
          </div>
        </header>
        <guess-field #field class="mx-4 mb-6 @xl:mx-6 @4xl:mb-0" (takenBack)="dock.takeBack()"/>
        @let reacting = field.phase() === 'piles' && stickers.enabled();
        <guess-dock #dock [seat]="field.mySeat" [air]="air" [handAway]="reacting">
          <guess-sticker-sheet [shown]="reacting"/>
        </guess-dock>
      </div>
    </main>
    <div #air data-air class="pointer-events-none fixed inset-0 z-50 overflow-clip" aria-hidden="true"></div>
  `,
  styles: `
    :host { transition: .6s ease-in-out; transition-property: color, --on-table-soft, --on-table-name, --on-table-coral, --on-table-line, --on-table-off; }
    guess-corner { transition: opacity .1s .15s ease-out; }
    :host(.aside) guess-corner { opacity: 0; transition: opacity .07s ease-out; }
    header > :not(guess-corner), guess-field, guess-dock { transition: opacity .2s ease-out; }
    :host(.aside) :is(header > :not(guess-corner), guess-field, guess-dock) { opacity: 0; transition: opacity .15s ease-out; }
    @media (prefers-reduced-motion: reduce) {
      :host, :host :is(header > *, guess-field, guess-dock) { transition: none; }
    }
  `
})
export class TableComponent {
  aside = input(false);

  protected readonly table = inject(TableStore);
  protected readonly stickers = inject(StickersStore);
  protected readonly tabletop = inject(TabletopStore);

  protected readonly headline = computed(() => this.table.cardsOpen() ? resultHeadline(this.table.votePiles()) : votingHeadline(this.table.players()));
}
