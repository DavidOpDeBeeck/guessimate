import {afterRenderEffect, Directive, ElementRef, inject, input} from '@angular/core';

@Directive({selector: '[appReplay]'})
export class ReplayDirective {
  appReplay = input.required<unknown>();

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      this.appReplay();
      element.getAnimations().forEach(animation => {
        animation.cancel();
        animation.play();
      });
    });
  }
}
