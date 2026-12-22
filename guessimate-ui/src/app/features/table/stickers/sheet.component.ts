import {Component, inject, input} from '@angular/core';
import {ReplayDirective} from '../../../shared/ui/replay.directive';
import {StickerDrag} from './drag';
import {EMOJIS} from './drawings';
import {EmoteComponent} from './emote.component';
import {StickersStore} from './stickers.store';

/** The stickers you can put on your card, in your hand's place after the reveal. It comes up from under the table once your cards are down, and goes down before they come back. */
@Component({
  selector: 'app-sticker-sheet',
  imports: [EmoteComponent, ReplayDirective],
  host: {class: 'pointer-events-none absolute inset-0 z-10 block', '[class.tucked]': '!shown()', '[inert]': '!shown()'},
  styles: `
    :host { --st: max(2.9rem, calc(var(--hand) * .84)); }
    .place { display: grid; place-items: center; width: calc(var(--st) * 1.2); height: calc(var(--st) * 1.2); border-radius: 26%; rotate: var(--r); touch-action: none; cursor: grab; }
    .place:active { cursor: grabbing; }
    .place:disabled { cursor: default; }
    .place app-emote { width: var(--st); transform-origin: 25% 90%; transition: transform .3s cubic-bezier(.3,1.6,.5,1), filter .2s; }
    .gap { color: #d8d0c1; }
    /* It comes loose at one side */
    @media (hover: hover) { .place:enabled:hover app-emote:not(.gap) { transform: translateY(-9%) rotate(-9deg) scale(1.1); filter: drop-shadow(0 7px 5px rgba(40,25,10,.2)); } }
    .total { animation: total .3s cubic-bezier(.3,1.7,.5,1); }
    @keyframes total { from { transform: scale(.5); } }

    .sheet { position: relative; display: flex; rotate: -1.2deg; padding: calc(var(--st) * .1) calc(var(--st) * .2); }
    .backing { position: absolute; inset: 0; filter: drop-shadow(0 1px 1px rgba(40,25,10,.16)) drop-shadow(0 8px 9px rgba(40,25,10,.14)); }
    .paper { position: absolute; inset: 0; border-radius: calc(var(--st) * .2); background: #e9e3d7; clip-path: polygon(0 0, calc(100% - var(--fold)) 0, 100% var(--fold), 100% 100%, 0 100%); --fold: calc(var(--st) * .36); }
    .fold { position: absolute; top: 0; right: 0; width: calc(var(--st) * .36); height: calc(var(--st) * .36); border-bottom-left-radius: 45%; background: linear-gradient(45deg, #fff 20%, #f1ece2 48%, transparent 50%); }
    :host-context(.dark) {
      .paper { background: #3a3632; }
      .fold { background: linear-gradient(45deg, #6a645c 20%, #57514a 48%, transparent 50%); }
      .gap { color: #292623; }
    }

    .rise { display: block; flex-shrink: 0; transition: transform .45s cubic-bezier(.2,1.25,.4,1), opacity .2s; transition-delay: calc(300ms + var(--i) * 50ms); }
    :host(.tucked) .rise { transform: translateY(calc(var(--hand) * 2.4)); opacity: 0; transition: transform .3s cubic-bezier(.5,0,.75,0), opacity .25s .08s; transition-delay: calc(var(--i) * 25ms); }
    @media (prefers-reduced-motion: reduce) {
      .rise, :host(.tucked) .rise, .place app-emote { transition: none; }
      .total { animation: none; }
    }
  `,
  template: `
    <div [class]="'absolute inset-0 flex items-end justify-center pb-[calc(var(--hand)*.24)] transition ' + (shown() && !stickers.canReact() ? 'opacity-45 grayscale' : '')">
      <div class="sheet pointer-events-auto" style="--i:0" role="group" aria-label="Stickers">
        <!-- Under them; it comes up together with the stickers on it -->
        <span class="rise backing"><span class="paper"></span><span class="fold"></span></span>
        @for (emoji of EMOJIS; track emoji.type; let i = $index) {
          @let out = stickers.mine() === emoji.type;
          @let total = stickers.totals().get(emoji.type);
          <span class="rise relative">
            <button type="button" class="place group" [style.--r]="TILTS[i]" [disabled]="!stickers.canReact()" [attr.data-react]="emoji.type"
                    [attr.aria-label]="emoji.label + (total ? ', ' + total : '')" [attr.aria-pressed]="out" [title]="out ? 'Take it back' : 'Tap it or throw it'"
                    (pointerdown)="drag.press($event, emoji.type, out ? 'gap' : 'sheet')" (click)="drag.isTap($event) && stickers.tap(emoji.type)" (contextmenu)="$event.preventDefault()">
              @if (out || drag.held()?.type === emoji.type) {
                <app-emote class="gap" [gap]="true" live="hover" [type]="emoji.type"/>
              } @else {
                <app-emote live="hover" [type]="emoji.type"/>
              }
            </button>
            @if (total) {
              <span class="total pointer-events-none absolute right-0 bottom-0 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-md bg-white px-1 font-bricolage text-[11px] font-semibold text-stone-900 tabular-nums shadow-[0_1px_3px_rgba(40,25,10,.3)] @4xl:h-6 @4xl:min-w-6 @4xl:text-sm" aria-hidden="true" [appReplay]="total">{{ total }}</span>
            }
          </span>
        }
      </div>
    </div>
  `
})
export class StickerSheetComponent {
  /** Out of sight otherwise, ready to come up. */
  shown = input.required<boolean>();

  protected readonly stickers = inject(StickersStore);
  protected readonly drag = inject(StickerDrag);
  protected readonly EMOJIS = EMOJIS;
  protected readonly TILTS = ['-7deg', '5deg', '-3deg', '6deg', '-5deg'];
}
