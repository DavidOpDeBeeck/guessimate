import {afterNextRender, afterRenderEffect, Component, computed, DestroyRef, effect, ElementRef, inject, Injector, input, untracked, viewChild} from '@angular/core';
import {topInsights} from '../../../shared/estimation/insights';
import {STICKER} from '../../../shared/ui/looks';
import {fanTurn, fitPiles, PILE, pileRoom, pileSize, Size} from '../fit';
import {namesOf} from '../headline';
import {TabletopAnimations} from '../../tabletops/services/tabletop-animations';
import {CardStickersComponent} from '../stickers/card-stickers.component';
import {PlacedStickers} from '../stickers/placed-stickers';
import {Pile, TableStore} from '../table.store';

const CONFETTI = Array.from({length: 18}, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const reach = 70 + (i % 3) * 30;
  const color = ['bg-coral', 'bg-sunny', 'bg-stone-900', 'bg-coral', 'bg-sunny', 'bg-stone-400'][i % 6];
  const style = `--x:${Math.round(Math.cos(angle) * reach)}px;--y:${Math.round(Math.sin(angle) * reach - 30)}px;--turn:${(i % 2 ? 1 : -1) * (180 + i * 20)}deg;--delay:${350 + (i % 4) * 40}ms`;
  return {color, style};
});

/** How far an insight may stick out beside the piles, in pixels. */
const BESIDE = 8;

/** The result: the cards gathered into piles by value, the most votes first. */
@Component({
  selector: 'app-piles',
  imports: [CardStickersComponent],
  host: {class: 'absolute inset-0 block'},
  styles: `
    .fade { animation: fade .45s ease-out both; }
    @keyframes fade { from { opacity: 0; transform: translateY(6px); } }
    .pop { animation: pop .5s cubic-bezier(.2,1.6,.4,1) both; }
    @keyframes pop { from { opacity: 0; transform: scale(.3) rotate(-20deg); } }
    /* Your tab sticks out above your card */
    .you { position: absolute; left: 8%; bottom: calc(100% - 1px); z-index: -1; border-radius: calc(var(--card) * .06) calc(var(--card) * .06) 0 0; padding: .22em .75em .18em; font-weight: 600; line-height: 1.15; font-size: max(9px, calc(var(--card) * .095)); white-space: nowrap; transform-origin: 50% 100%; animation: you .3s .7s cubic-bezier(.3,1.5,.5,1) backwards; }
    @keyframes you { from { transform: scaleY(0); } }
    .confetti { position: absolute; left: 50%; top: 40%; width: 7px; height: 11px; border-radius: 2px; opacity: 0; animation: burst 1.1s cubic-bezier(.15,.7,.3,1) forwards; animation-delay: var(--delay); }
    @keyframes burst {
      0% { opacity: 1; transform: translate(-50%, -50%) rotate(0); }
      100% { opacity: 0; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) rotate(var(--turn)); }
    }
    @media (prefers-reduced-motion: reduce) {
      .fade, .pop, .you { animation: none; }
      .confetti { display: none; }
    }
  `,
  template: `
    <div class="flex size-full flex-wrap content-center items-end justify-center" [style.column-gap.px]="room().gapX" [style.row-gap.px]="room().gapY">
      @for (pile of piles(); track pile.card; let p = $index) {
        <div class="flex flex-col items-center" [style.width.px]="pile.column" [style.padding-top.px]="room().top" [style.--card]="pile.width + 'px'">
          <div class="relative h-[calc(var(--card)*1.4)]" [style.width.px]="pile.fanned">
            @for (card of pile.cards; track card.id; let i = $index) {
              <div [attr.data-pile-card]="card.id"
                   [class]="'absolute bottom-0 grid h-[calc(var(--card)*1.4)] w-(--card) place-items-center rounded-[calc(var(--card)*.14)] border border-stone-200 bg-white font-bricolage text-[calc(var(--card)*.5)] font-semibold shadow-[0_4px_10px_-6px_rgba(0,0,0,.45)] dark:border-stone-300 dark:bg-paper-dark dark:text-stone-900 ' + (card.player?.self ? 'z-[1]' : '')"
                   [style.left.px]="i * pile.width * PILE.step" [style.transform]="fan(i, pile)">
                @if (card.player?.self) {
                  <span class="you bg-coral-text text-white">You</span>
                }
                <span class="absolute top-[6%] left-[8%] text-[max(9px,calc(var(--card)*.12))] leading-none text-stone-400">{{ pile.card }}</span>
                @if ($last) {
                  {{ pile.card }}
                }
              </div>
            }
            <!-- Over the whole fan, so none is hidden -->
            @for (card of pile.cards; track card.id; let i = $index) {
              <app-card-stickers class="absolute bottom-0 h-[calc(var(--card)*1.4)] w-(--card)" [attr.data-stickers-on]="card.id" [stickers]="stickers.on(card.id)" (tapped)="stickers.play($event)"
                                 [style.left.px]="i * pile.width * PILE.step" [style.transform]="fan(i, pile)"/>
            }
            @if (p === 0) {
              <!-- Beside your tab, when it's on this pile -->
              <div #labels class="absolute -top-3 z-10 flex flex-col items-start gap-1"
                   [style.left]="isMine(pile) ? 'max(100% - 4.5rem, 100% - var(--card) * .9 + 2.6rem)' : 'calc(100% - 4.5rem)'">
                @for (insight of insights(); track insight.label; let i = $index) {
                  <span [class]="STICKER + ' pop ' + (i ? 'rotate-2' : '-rotate-3')" [style.animation-delay]="500 + i * 120 + 'ms'" [title]="insight.hint">{{ insight.label }}</span>
                }
              </div>
              @if (celebrate()) {
                @for (piece of CONFETTI; track $index) {
                  <span [class]="'confetti ' + piece.color" [style]="piece.style"></span>
                }
              }
            }
          </div>
          <div class="fade flex w-full flex-col items-center pt-2 text-center @xl:gap-0.5 @xl:pt-3" [style.height.px]="room().label" [style.animation-delay]="300 + p * 80 + 'ms'">
            <span class="font-bricolage text-sm font-semibold">{{ pile.cards.length }} {{ pile.cards.length === 1 ? 'vote' : 'votes' }}</span>
            <span class="line-clamp-1 text-xs text-on-table-soft @xl:line-clamp-2">{{ names(pile) }}</span>
          </div>
        </div>
      }
    </div>
  `
})
export class PilesComponent {
  field = input.required<Size>();

  private readonly table = inject(TableStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly labels = viewChild<ElementRef<HTMLElement>>('labels');

  protected readonly PILE = PILE;
  protected readonly STICKER = STICKER;
  protected readonly CONFETTI = CONFETTI;

  protected readonly room = computed(() => pileRoom(this.field()));
  protected readonly piles = computed(() => {
    const field = this.field();
    const all = this.table.piles();
    const shapes = all.map(pile => ({cards: pile.cards.length, big: pile.cards.length === all[0]!.cards.length}));
    const card = fitPiles(shapes, field);
    return all.map((pile, i) => ({...pile, ...pileSize(shapes[i]!, card, field)}));
  });
  protected readonly insights = computed(() => topInsights(this.table.estimation()?.insights ?? []));
  /** One person agreeing with themselves is no party. */
  protected readonly celebrate = computed(() => {
    const estimation = this.table.estimation();
    return !!estimation && estimation.amountOfParticipants > 1 && estimation.insights.includes('CONSENSUS');
  });

  protected readonly stickers = new PlacedStickers(computed(() => {
    // Not measured yet
    if (!this.field().width) return [];
    return this.piles().map((pile, i) => ({
      card: pile.card,
      cards: pile.cards.map(card => card.id),
      mine: this.isMine(pile),
      width: pile.width,
      insights: i ? 0 : this.insights().length,
    }));
  }));

  constructor() {
    const animations = inject(TabletopAnimations);
    const injector = inject(Injector);
    inject(DestroyRef).onDestroy(() => animations.apart());
    effect(() => {
      // Once the cards are there, as the table moves around them
      if (this.celebrate() && this.table.sawReveal()) untracked(() => afterNextRender(() => animations.consensus(), {injector}));
    });
    // A long insight on a pile as wide as a phone moves in until it can be read
    afterRenderEffect(() => {
      this.piles();
      this.insights();
      const labels = this.labels()?.nativeElement;
      if (!labels) return;
      labels.style.marginLeft = '0';
      const over = labels.getBoundingClientRect().right - this.host.getBoundingClientRect().right - BESIDE;
      labels.style.marginLeft = `${-Math.max(0, over)}px`;
    });
  }

  protected isMine(pile: Pile) {
    return pile.cards.some(card => card.player?.self);
  }

  protected names(pile: Pile) {
    return namesOf(pile.cards.map(card => card.player));
  }

  /** The turn of a card in its pile. */
  protected fan(index: number, pile: Pile) {
    return `rotate(${fanTurn(index, pile.cards.length)}deg)`;
  }
}
