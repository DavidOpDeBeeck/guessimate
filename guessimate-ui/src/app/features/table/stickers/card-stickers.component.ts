import {Component, inject, input, output} from '@angular/core';
import {firstName, NAME_TAG} from '../../../shared/ui/looks';
import {TableStore} from '../table.store';
import {EMOJIS} from './drawings';
import {EmoteComponent} from './emote.component';
import {Placed} from './placed-stickers';
import {keepInside} from './tag';

/** The stickers on one card. Lies over the whole fan at the card's own place and angle, so nothing hides a sticker and it goes along when its card moves. */
@Component({
  selector: 'app-card-stickers',
  imports: [EmoteComponent],
  host: {class: 'pointer-events-none z-10 block hover:z-20'},
  styles: `
    .tag { opacity: 0; transition: opacity .15s; }
    @media (hover: hover) { .sticker:hover { z-index: 1; } .sticker:hover .tag { opacity: 1; } }
  `,
  template: `
    @for (sticker of stickers(); track sticker.by + sticker.type) {
      <span #element [attr.data-sticker]="sticker.by" [style.left.%]="sticker.x * 100" [style.top.%]="sticker.y * 100"
            role="img" [attr.aria-label]="label(sticker)" (click)="tapped.emit(sticker)" (pointerenter)="keepInside(element)"
            class="sticker pointer-events-auto absolute aspect-square w-[max(20px,calc(var(--card)*.38))] -translate-x-1/2 -translate-y-1/2 cursor-pointer before:absolute before:-inset-1.5 before:rounded-full">
        <app-emote class="relative" [style.rotate.deg]="sticker.tilt" live="always" [style.--wait]="wait(sticker)" [type]="sticker.type"/>
        <span data-tag [class]="NAME_TAG + ' tag'">{{ owner(sticker) }}</span>
      </span>
    }
  `
})
export class CardStickersComponent {
  stickers = input.required<Placed[]>();
  tapped = output<Placed>();

  private readonly table = inject(TableStore);
  protected readonly NAME_TAG = NAME_TAG;
  protected readonly keepInside = keepInside;

  protected owner({by, self}: Placed) {
    return self ? 'You' : firstName(this.table.lobby().users.find(user => user.userId === by)?.username ?? '');
  }

  protected label(sticker: Placed) {
    return `${EMOJIS.find(emoji => emoji.type === sticker.type)!.label}, ${this.owner(sticker)}`;
  }

  /** Those that are there from the start don't all move at once. */
  protected wait({by}: Placed) {
    return `${by.charCodeAt(0) * 7 % 30 / 10}s`;
  }
}
