import {Component, effect, ElementRef, inject, input} from '@angular/core';
import type {Emoji} from '../../session/models/session.model';
import {stickerDrawing} from '../../stickers/drawing';
import {playIdle, stickerFor} from '../../stickers/stickers';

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
      const svg = stickerDrawing(this.type(), mode === 'gap');
      this.element.replaceChildren(svg ?? stickerFor(this.type()).name);
      if (svg && mode === 'card') playIdle(svg, this.type(), this.delay());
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
