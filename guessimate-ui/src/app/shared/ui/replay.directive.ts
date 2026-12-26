import {afterRenderEffect, Directive, ElementRef, inject, input} from '@angular/core';

@Directive({selector: '[guessReplay]'})
export class ReplayDirective {
  guessReplay = input.required<unknown>();

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      this.guessReplay();
      element.getAnimations().forEach(animation => {
        animation.cancel();
        animation.play();
      });
    });
  }
}
