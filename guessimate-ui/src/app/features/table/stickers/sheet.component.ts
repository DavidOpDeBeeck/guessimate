import {Component, effect, inject, input, signal} from '@angular/core';
import {ReplayDirective} from '../../../shared/ui/replay.directive';
import type {StickerDefinition} from '../../stickers/sticker-definition';
import {stickers} from '../../stickers/stickers';
import {TableStore} from '../table.store';
import {StickerDrag} from './drag';
import {EmoteComponent} from './emote.component';
import {StickersStore} from './stickers.store';

@Component({
  selector: 'guess-sticker-sheet',
  imports: [EmoteComponent, ReplayDirective],
  host: {class: 'pointer-events-none absolute inset-0 z-10 block [--fold:calc(var(--st)*.36)] [--st:max(2.9rem,calc(var(--hand)*.84))]', '[class.tucked]': '!shown()', '[inert]': '!shown()'},
  styles: `
    .place guess-emote { transform-origin: 25% 90%; transition: transform .3s cubic-bezier(.3,1.6,.5,1), filter .2s; }
    @media (hover: hover) { .place:enabled:hover guess-emote:not(.gap) { transform: translateY(-9%) rotate(-9deg) scale(1.1); filter: drop-shadow(0 7px 5px rgba(40,25,10,.2)); } }
    .total { animation: total .3s cubic-bezier(.3,1.7,.5,1); }
    @keyframes total { from { transform: scale(.5); } }

    .rise { transition: transform .45s cubic-bezier(.2,1.25,.4,1), opacity .2s; transition-delay: calc(300ms + var(--i) * 50ms); }
    :host(.tucked) .rise { transform: translateY(calc(var(--hand) * 2.4)); opacity: 0; transition: transform .3s cubic-bezier(.5,0,.75,0), opacity .25s .08s; transition-delay: calc(var(--i) * 25ms); }
    @media (prefers-reduced-motion: reduce) {
      .rise, :host(.tucked) .rise, .place guess-emote { transition: none; }
      .total { animation: none; }
    }
  `,
  template: `
    <div [class]="'absolute inset-0 flex items-end justify-center pb-[calc(var(--hand)*.24)] transition ' + (shown() && !stickers.canReact() ? 'opacity-45 grayscale' : '')">
      <div class="pointer-events-auto relative flex -rotate-[1.2deg] px-[calc(var(--st)*.2)] py-[calc(var(--st)*.1)]" style="--i:0" role="group" aria-label="Stickers">
        <span class="rise absolute inset-0 filter-[drop-shadow(0_1px_1px_rgba(40,25,10,.16))_drop-shadow(0_8px_9px_rgba(40,25,10,.14))]">
          <span class="absolute inset-0 rounded-[calc(var(--st)*.2)] bg-[#e9e3d7] [clip-path:polygon(0_0,calc(100%-var(--fold))_0,100%_var(--fold),100%_100%,0_100%)] dark:bg-[#3a3632]"></span>
          <span class="absolute top-0 right-0 size-(--fold) rounded-bl-[45%] bg-[linear-gradient(45deg,#fff_20%,#f1ece2_48%,transparent_50%)] dark:bg-[linear-gradient(45deg,#6a645c_20%,#57514a_48%,transparent_50%)]"></span>
        </span>
        @for (design of designs(); track design.id; let i = $index) {
          @let out = stickers.isMine(design.id);
          @let total = stickers.totals().get(design.id);
          <span class="rise relative block shrink-0">
            <button type="button" class="place grid size-[calc(var(--st)*1.2)] rotate-(--r) cursor-grab touch-none place-items-center rounded-[26%] active:cursor-grabbing disabled:cursor-default" [style.--r]="TILTS[i]" [disabled]="!stickers.canReact()" [attr.data-react]="design.id"
                    [attr.aria-label]="design.name + (total ? ', ' + total : '')" [attr.aria-pressed]="out" [title]="out ? 'Take it back' : 'Tap it or throw it'"
                    (mouseenter)="emote.hover()" (mouseleave)="emote.stop()"
                    (pointerdown)="drag.press($event, design.id, out ? 'gap' : 'sheet')" (click)="drag.isTap($event) && stickers.tap(design.id)" (contextmenu)="$event.preventDefault()">
              @let gap = out || drag.held()?.type === design.id;
              <guess-emote #emote class="w-(--st) text-[#d8d0c1] dark:text-[#292623]" [class.gap]="gap" [mode]="gap ? 'gap' : 'sheet'" [type]="design.id"/>
            </button>
            @if (total) {
              <span class="total pointer-events-none absolute right-0 bottom-0 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-md bg-white px-1 font-bricolage text-[11px] font-semibold text-stone-900 tabular-nums shadow-[0_1px_3px_rgba(40,25,10,.3)] @4xl:h-6 @4xl:min-w-6 @4xl:text-sm" aria-hidden="true" [guessReplay]="total">{{ total }}</span>
            }
          </span>
        }
      </div>
    </div>
  `
})
export class StickerSheetComponent {
  shown = input.required<boolean>();

  protected readonly stickers = inject(StickersStore);
  protected readonly drag = inject(StickerDrag);
  protected readonly designs = signal<readonly StickerDefinition[]>([]);
  protected readonly TILTS = ['-7deg', '5deg', '-3deg', '6deg', '-5deg'];

  constructor() {
    const table = inject(TableStore);
    effect(() => {
      if (table.completed() && this.stickers.enabled()) this.designs.set(stickers);
    });
  }
}
