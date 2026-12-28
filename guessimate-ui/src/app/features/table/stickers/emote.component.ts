import {Component, effect, ElementRef, inject, input} from '@angular/core';
import type {Emoji} from '../../session/models/session.model';
import {stickerDrawing} from '../../stickers/drawing';
import {playIdle} from '../../stickers/stickers';

@Component({
  selector: 'guess-emote',
  host: {class: 'block aspect-square'},
  template: ''
})
export class EmoteComponent {
  type = input.required<Emoji>();
  mode = input.required<'sheet' | 'gap' | 'card'>();
  delay = input(0);

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    effect(() => {
      const mode = this.mode();
      const drawing = stickerDrawing(this.type(), mode === 'gap');
      if (!drawing) return this.element.replaceChildren();
      this.element.replaceChildren(drawing);
      if (mode === 'card') playIdle(drawing, this.type(), this.delay());
    });
  }

  hover() {
    const svg = this.element.querySelector('svg');
    if (svg && this.mode() === 'sheet') playIdle(svg, this.type(), 0);
  }

  stop() {
    this.element.querySelector('svg')?.getAnimations({subtree: true}).forEach(animation => animation.cancel());
  }
}
