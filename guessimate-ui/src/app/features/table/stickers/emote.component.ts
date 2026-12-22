import {Component, effect, ElementRef, inject, input, ViewEncapsulation} from '@angular/core';
import {Emoji} from '../../session/models/session.model';
import {emoteSvg, gapSvg} from './drawings';

/** A sticker, or the place it was taken from. It makes one small move: when it's put down, or under the pointer. */
@Component({
  selector: 'app-emote',
  host: {class: 'block', '[class.emote-live]': "live() === 'always'", '[class.emote-hover]': "live() === 'hover'"},
  // Global: the drawing is markup, not a template. One short move; --wait sets when, so stickers that are there from the start don't all go at once.
  encapsulation: ViewEncapsulation.None,
  styles: `
    .emote-live g, .emote-live path, .emote-hover g, .emote-hover path { transform-box: view-box; }
    .live-heart { transform-origin: 24px 25px; }
    .live-flame, .live-ember { transform-origin: 24px 42px; }
    .live-bolt { transform-origin: 24px 24px; }
    .live-flash { opacity: 0; }
    .live-thumb { transform-origin: 11px 39px; }
    .live-cone { transform-origin: 8px 41px; }
    @media (prefers-reduced-motion: no-preference) {
      :is(.emote-live, .group:hover .emote-hover) :is(.live-heart, .live-flame, .live-ember, .live-bolt, .live-flash, .live-thumb, .live-cone, .live-bit) { animation: 3.6s ease-in-out var(--wait, 0s) 1; }
      :is(.emote-live, .group:hover .emote-hover) .live-heart { animation-name: live-heart; animation-duration: 2.7s; }
      :is(.emote-live, .group:hover .emote-hover) .live-flame { animation-name: live-flame; animation-duration: 1.9s; }
      :is(.emote-live, .group:hover .emote-hover) .live-ember { animation-name: live-ember; animation-duration: 1.9s; }
      :is(.emote-live, .group:hover .emote-hover) .live-bolt { animation-name: live-bolt; }
      :is(.emote-live, .group:hover .emote-hover) .live-flash { animation-name: live-flash; }
      :is(.emote-live, .group:hover .emote-hover) .live-thumb { animation-name: live-thumb; animation-duration: 3.9s; }
      :is(.emote-live, .group:hover .emote-hover) .live-cone { animation-name: live-cone; }
      :is(.emote-live, .group:hover .emote-hover) .live-bit { animation-name: live-bit; }
    }
    @keyframes live-heart { 0%, 34%, 100% { transform: none; } 7% { transform: scale(1.13); } 14% { transform: scale(.98); } 21% { transform: scale(1.09); } }
    @keyframes live-flame { 0%, 100% { transform: none; } 22% { transform: skewX(4deg) scale(.98, 1.05); } 46% { transform: skewX(-3deg) scale(1.02, .96); } 70% { transform: skewX(-5deg) scale(.98, 1.04); } 86% { transform: skewX(2deg) scale(1.01, .98); } }
    @keyframes live-ember { 0%, 100% { transform: none; } 30% { transform: skewX(-6deg) scale(.94, 1.14); } 62% { transform: skewX(6deg) scale(1.05, .9); } }
    @keyframes live-bolt { 0%, 17%, 100% { transform: none; } 3% { transform: translate(-1.2px, 1.6px) rotate(-5deg); } 6% { transform: translate(1.2px, -1px) rotate(4deg); } 10% { transform: translate(-.8px, .6px) rotate(-3deg); } 13% { transform: translate(.5px, 0) rotate(1.500deg); } }
    @keyframes live-flash { 0%, 5%, 9%, 20%, 100% { opacity: 0; } 2%, 11% { opacity: .6; } }
    @keyframes live-thumb { 0%, 32%, 100% { transform: none; } 7% { transform: rotate(6deg); } 15% { transform: rotate(-9deg) scale(1.03); } 21% { transform: rotate(2deg); } 26% { transform: rotate(-1deg); } }
    @keyframes live-cone { 0%, 26%, 100% { transform: none; } 5% { transform: scale(.93); } 10% { transform: scale(1.06) rotate(-3deg); } 17% { transform: scale(.99) rotate(1deg); } }
    @keyframes live-bit { 0%, 40%, 100% { transform: none; } 5% { transform: translate(calc(var(--x) * -.6), calc(var(--y) * -.6)); } 13% { transform: translate(var(--x), var(--y)); } }
  `,
  template: ''
})
export class EmoteComponent {
  type = input.required<Emoji>();
  /** It's been taken: only its shape. */
  gap = input(false);
  /** When it moves: once it's there, or under the pointer (inside a `.group`). */
  live = input.required<'always' | 'hover'>();

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    effect(() => (element.innerHTML = this.gap() ? gapSvg(this.type()) : emoteSvg(this.type(), true, true)));
  }
}
