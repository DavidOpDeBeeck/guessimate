import {afterNextRender, Component, computed, DestroyRef, effect, ElementRef, inject, Injector, input, untracked} from '@angular/core';
import {topInsights} from '../../../shared/estimation/insights';
import {InsightsComponent} from '../../../shared/estimation/insights.component';
import {fanTurn, fitPiles, PILE, pileRoom, pileShapes, pileSize, Size} from '../fit';
import {namesOf} from '../headline';
import {stackedAfter} from '../motion/reveal';
import {TableSounds} from '../../sounds/services/table-sounds';
import {TabletopAnimations} from '../../tabletops/services/tabletop-animations';
import {CardStickersComponent} from '../stickers/card-stickers.component';
import {StickerDrag} from '../stickers/drag';
import {PlacedStickers} from '../stickers/placed-stickers';
import {Pile, Player, TableStore} from '../table.store';

const CONFETTI = Array.from({length: 18}, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const reach = 70 + (i % 3) * 30;
  const color = ['bg-coral', 'bg-sunny', 'bg-stone-900', 'bg-coral', 'bg-sunny', 'bg-stone-400'][i % 6];
  const style = `--x:${Math.round(Math.cos(angle) * reach)}px;--y:${Math.round(Math.sin(angle) * reach - 30)}px;--turn:${(i % 2 ? 1 : -1) * (180 + i * 20)}deg;--delay:${650 + (i % 4) * 40}ms`;
  return {color, style};
});

const PAPER = 'border border-stone-200 bg-white font-bricolage text-[calc(var(--card)*.5)] font-semibold shadow-[0_4px_10px_-6px_rgba(0,0,0,.45)] dark:border-stone-300 dark:bg-paper-dark dark:text-stone-900';
const EMPTY = 'border-2 border-dashed text-lg';
const EMPTY_MINE = `${EMPTY} border-on-table-turn/60 text-on-table-turn`;
const EMPTY_OTHERS = `${EMPTY} border-on-table-line text-on-table-faint`;

@Component({
  selector: 'app-piles',
  imports: [CardStickersComponent, InsightsComponent],
  host: {class: 'absolute inset-0 block'},
  styles: `
    .fade { animation: fade .45s ease-out both; }
    @keyframes fade { from { opacity: 0; transform: translateY(6px); } }
    .you { position: absolute; left: 8%; bottom: calc(100% - 1px); z-index: -1; border-radius: calc(var(--card) * .06) calc(var(--card) * .06) 0 0; padding: .22em .75em .18em; font-weight: 600; line-height: 1.15; font-size: max(9px, calc(var(--card) * .095)); white-space: nowrap; transform-origin: 50% 100%; animation: you .3s .8s cubic-bezier(.3,1.5,.5,1) backwards; }
    @keyframes you { from { transform: scaleY(0); } }
    .under { clip-path: polygon(-5% -5%, calc(var(--step) + 70% * tan(3deg)) -5%, calc(var(--step) - 70% * tan(3deg)) 105%, -5% 105%); }
    .under.slid { animation: under .2s .7s ease-in backwards; }
    @keyframes under { from { clip-path: polygon(-5% -5%, 105% -5%, 105% 105%, -5% 105%); } }
    .open { outline: 2px solid color-mix(in srgb, var(--color-coral) 45%, transparent); transition: scale .2s cubic-bezier(.3,1.5,.5,1); }
    .open.aimed { outline: 3px solid var(--color-coral); scale: 1.035; }
    .confetti { position: absolute; left: 50%; top: 40%; width: 7px; height: 11px; border-radius: 2px; opacity: 0; animation: burst 1.1s cubic-bezier(.15,.7,.3,1) forwards; animation-delay: var(--delay); }
    @keyframes burst {
      0% { opacity: 1; transform: translate(-50%, -50%) rotate(0); }
      100% { opacity: 0; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) rotate(var(--turn)); }
    }
    @media (prefers-reduced-motion: reduce) {
      .fade, .you, .under.slid { animation: none; }
      .confetti { display: none; }
      .open { transition: none; }
    }
  `,
  template: `
    <div class="flex size-full flex-wrap content-center items-end justify-center" [style.column-gap.px]="room().gapX" [style.row-gap.px]="room().gapY">
      @for (pile of piles(); track faceOf(pile); let p = $index) {
        <div class="flex flex-col items-center" [style.width.px]="pile.column" [style.padding-top.px]="room().top" [style.--card]="pile.width + 'px'">
          <div class="relative h-[calc(var(--card)*1.4)]" [style.width.px]="pile.fanned">
            @for (card of pile.cards; track card.userId; let i = $index) {
              <div [attr.data-pile-card]="card.userId" [attr.data-estimate]="pile.type === 'VOTES' ? pile.card : null" [class.open]="drag.held() && stickers.target() === card.userId" [class.aimed]="drag.over()"
                   [class.under]="pile.type === 'NO_VOTE' && !$last" [class.slid]="table.sawReveal()" [style.--step.%]="PILE.step * 100"
                   [class]="'absolute bottom-0 grid h-[calc(var(--card)*1.4)] w-(--card) place-items-center rounded-[calc(var(--card)*.14)] ' + lookOf(pile, card)"
                   [style.left.px]="i * pile.width * PILE.step" [style.transform]="fan(i, pile)">
                @if (card.self) {
                  <span class="you bg-coral-text text-white">You</span>
                }
                @if (pile.type === 'VOTES') {
                  <span class="absolute top-[6%] left-[8%] text-[max(9px,calc(var(--card)*.12))] leading-none text-stone-400">{{ pile.card }}</span>
                }
                @if ($last) {
                  {{ faceOf(pile) }}
                }
              </div>
            }
            @for (card of pile.cards; track card.userId; let i = $index) {
              <app-card-stickers class="absolute bottom-0 h-[calc(var(--card)*1.4)] w-(--card)" [attr.data-stickers-on]="card.userId" [stickers]="stickers.on(card.userId)" (tapped)="stickers.play($event)"
                                 [style.left.px]="i * pile.width * PILE.step" [style.transform]="fan(i, pile)"/>
            }
            @if (p === 0) {
              <app-insights class="absolute -top-3 z-10 items-start gap-1" pops [insights]="insights()" [tilts]="INSIGHT_TILTS" [within]="host" [on]="pile"
                            [style.left]="isMine(pile) ? 'max(100% - 4.5rem, 100% - var(--card) * .9 + 2.6rem)' : 'calc(100% - 4.5rem)'"/>
              @if (celebrate()) {
                @for (piece of CONFETTI; track $index) {
                  <span [class]="'confetti ' + piece.color" [style]="piece.style"></span>
                }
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
  protected readonly CONFETTI = CONFETTI;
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
    const sounds = inject(TableSounds);
    const injector = inject(Injector);
    inject(DestroyRef).onDestroy(() => animations.apart());
    effect(() => {
      if (this.celebrate() && this.table.sawReveal()) untracked(() => afterNextRender(() => {
        animations.consensus();
        const piles = this.table.piles();
        sounds.everyoneAgrees(stackedAfter(piles[0]!.cards.length - 1, piles.flatMap(pile => pile.cards).length));
      }, {injector}));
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
