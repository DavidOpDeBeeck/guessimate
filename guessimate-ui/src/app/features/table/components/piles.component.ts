import {afterNextRender, Component, computed, DestroyRef, effect, ElementRef, inject, Injector, input, untracked} from '@angular/core';
import {topInsights} from '../../../shared/estimation/insights';
import {InsightsComponent} from '../../../shared/estimation/insights.component';
import {ConfettiComponent} from '../../../shared/ui/confetti.component';
import {fanTurn, fitPiles, PILE, pileRoom, pileShapes, pileSize, Size} from '../fit';
import {namesOf} from '../headline';
import {TabletopAnimations} from '../../tabletops/services/tabletop-animations';
import {CardStickersComponent} from '../stickers/card-stickers.component';
import {StickerDrag} from '../stickers/drag';
import {PlacedStickers} from '../stickers/placed-stickers';
import {Pile, Player, TableStore} from '../table.store';

const PAPER = 'border border-stone-200 bg-white font-bricolage text-[calc(var(--card)*.5)] font-semibold shadow-[0_4px_10px_-6px_rgba(0,0,0,.45)] dark:border-stone-300 dark:bg-paper-dark dark:text-stone-900';
const OPEN = ' outline-solid transition-[scale] duration-200 ease-[cubic-bezier(.3,1.5,.5,1)] motion-reduce:transition-none ';
const EMPTY = 'border-2 border-dashed text-lg';
const EMPTY_MINE = `${EMPTY} border-on-table-coral/60 text-on-table-coral`;
const EMPTY_OTHERS = `${EMPTY} border-on-table-line text-on-table-line`;

@Component({
  selector: 'guess-piles',
  imports: [CardStickersComponent, ConfettiComponent, InsightsComponent],
  host: {class: 'absolute inset-0 block'},
  styles: `
    .fade { animation: fade .45s ease-out both; }
    @keyframes fade { from { opacity: 0; transform: translateY(6px); } }
    .you { animation: you .3s .8s cubic-bezier(.3,1.5,.5,1) backwards; }
    @keyframes you { from { transform: scaleY(0); } }
    .under { clip-path: polygon(-5% -5%, calc(var(--step) + 70% * tan(3deg)) -5%, calc(var(--step) - 70% * tan(3deg)) 105%, -5% 105%); }
    .under.slid { animation: under .2s .7s ease-in backwards; }
    @keyframes under { from { clip-path: polygon(-5% -5%, 105% -5%, 105% 105%, -5% 105%); } }
    @media (prefers-reduced-motion: reduce) { .fade, .you, .under.slid { animation: none; } }
  `,
  template: `
    <div class="flex size-full flex-wrap content-center items-end justify-center" [style.column-gap.px]="room().gapX" [style.row-gap.px]="room().gapY">
      @for (pile of piles(); track faceOf(pile); let p = $index) {
        <div class="flex flex-col items-center" [style.width.px]="pile.column" [style.padding-top.px]="room().top" [style.--card]="pile.width + 'px'">
          <div class="relative h-[calc(var(--card)*1.4)]" [style.width.px]="pile.fanned">
            @for (card of pile.cards; track card.userId; let i = $index) {
              <div [attr.data-pile-card]="card.userId" [attr.data-estimate]="pile.type === 'VOTES' ? pile.card : null"
                   [class.under]="pile.type === 'NO_VOTE' && !$last" [class.slid]="table.sawReveal()" [style.--step.%]="PILE.step * 100"
                   [class]="'absolute bottom-0 grid h-[calc(var(--card)*1.4)] w-(--card) place-items-center rounded-[calc(var(--card)*.14)] ' + lookOf(pile, card) + aimOf(card)"
                   [style.left.px]="i * pile.width * PILE.step" [style.transform]="fan(i, pile)">
                @if (card.self) {
                  <span class="you absolute bottom-[calc(100%-1px)] left-[8%] -z-1 origin-bottom rounded-t-[calc(var(--card)*.06)] bg-coral-text px-[.75em] pt-[.22em] pb-[.18em] text-[max(9px,calc(var(--card)*.095))] leading-[1.15] font-semibold whitespace-nowrap text-white">You</span>
                }
                @if (pile.type === 'VOTES') {
                  <span data-print="corner" class="absolute top-[6%] left-[9%] origin-top-left text-[max(9px,calc(var(--card)*.12))] leading-none text-stone-400">{{ pile.card }}</span>
                }
                @if ($last) {
                  <span data-print="face">{{ faceOf(pile) }}</span>
                }
              </div>
            }
            @for (card of pile.cards; track card.userId; let i = $index) {
              <guess-card-stickers class="absolute bottom-0 h-[calc(var(--card)*1.4)] w-(--card)" [attr.data-stickers-on]="card.userId" [stickers]="stickers.on(card.userId)" (tapped)="stickers.play($event)"
                                 [style.left.px]="i * pile.width * PILE.step" [style.transform]="fan(i, pile)"/>
            }
            @if (p === 0) {
              <guess-insights class="absolute -top-3 z-10 items-start gap-1" pops [insights]="insights()" [tilts]="INSIGHT_TILTS" [within]="host" [on]="pile"
                            [style.left]="isMine(pile) ? 'max(100% - 4.5rem, 100% - var(--card) * .9 + 2.6rem)' : 'calc(100% - 4.5rem)'"/>
              @if (celebrate()) {
                <guess-confetti class="top-[40%]" size="SMALL"/>
              }
            }
          </div>
          <div class="fade flex w-full flex-col items-center pt-2 text-center @xl:gap-0.5 @xl:pt-3" [style.height.px]="room().label" [style.animation-delay]="400 + p * 80 + 'ms'">
            <span [class]="'font-bricolage text-sm font-semibold ' + (pile.type === 'NO_VOTE' ? 'text-on-table-name' : '')">{{ labelOf(pile) }}</span>
            <span class="line-clamp-1 text-xs text-on-table-soft @xl:line-clamp-2">{{ names(pile) }}</span>
          </div>
        </div>
      }
    </div>
  `
})
export class PilesComponent {
  field = input.required<Size>();

  protected readonly table = inject(TableStore);
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly drag = inject(StickerDrag);
  protected readonly PILE = PILE;
  protected readonly INSIGHT_TILTS = ['-rotate-3', 'rotate-2'];

  protected readonly room = computed(() => pileRoom(this.field()));
  protected readonly piles = computed(() => {
    const field = this.field();
    const all = this.table.piles();
    const shapes = pileShapes(all);
    const card = fitPiles(shapes, field);
    return all.map((pile, i) => ({...pile, ...pileSize(shapes[i]!, card, field)}));
  });
  protected readonly insights = computed(() => topInsights(this.table.estimation()?.insights ?? []));
  protected readonly celebrate = computed(() => {
    const estimation = this.table.estimation();
    return !!estimation && estimation.amountOfParticipants > 1 && estimation.insights.includes('CONSENSUS');
  });

  protected readonly stickers = new PlacedStickers(computed(() => {
    if (!this.field().width) return [];
    return this.piles().map((pile, i) => ({
      card: this.faceOf(pile),
      cards: pile.cards.map(card => card.userId),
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
      if (this.celebrate() && this.table.sawReveal()) untracked(() => afterNextRender(() => animations.consensus(), {injector}));
    });
  }

  protected faceOf(pile: Pile) {
    return pile.type === 'VOTES' ? pile.card : '–';
  }

  protected labelOf(pile: Pile) {
    if (pile.type === 'NO_VOTE') return 'No vote';
    return pile.cards.length === 1 ? '1 vote' : `${pile.cards.length} votes`;
  }

  protected lookOf(pile: Pile, {self}: Player) {
    const look = pile.type === 'VOTES' ? PAPER : self ? EMPTY_MINE : EMPTY_OTHERS;
    return self ? `${look} z-[1]` : look;
  }

  protected aimOf({userId}: Player) {
    if (!this.drag.held() || this.stickers.target() !== userId) return '';
    return OPEN + (this.drag.over() ? 'scale-[1.035] outline-3 outline-coral' : 'outline-2 outline-coral/45');
  }

  protected isMine(pile: Pile) {
    return pile.cards.some(card => card.self);
  }

  protected names(pile: Pile) {
    return namesOf(pile.cards);
  }

  protected fan(index: number, pile: Pile) {
    return `rotate(${fanTurn(index, pile.cards.length)}deg)`;
  }
}
