import {afterRenderEffect, booleanAttribute, Component, effect, ElementRef, inject, input, linkedSignal} from '@angular/core';
import {BadgeDirective} from '../ui/badge.directive';
import {prefersReducedMotion} from '../ui/motion';
import {InsightText} from './insights';

const BESIDE = 8;
const UNFOLD = {duration: 240, easing: 'cubic-bezier(.3,1.2,.5,1)'};

type Look = { margins: { marginLeft: string; marginBottom: string }; sizes: { width: string; height: string }[] };

@Component({
  selector: 'guess-insights',
  imports: [BadgeDirective],
  host: {class: 'flex flex-col', '[attr.data-open]': "open() ? '' : null"},
  styles: `
    .pop { animation: pop .5s cubic-bezier(.2,1.6,.4,1) both; }
    @keyframes pop { from { opacity: 0; transform: scale(.3) rotate(-20deg); } }
    @media (prefers-reduced-motion: reduce) { .pop { animation: none; } }
  `,
  template: `
    @for (insight of insights(); track insight.label; let i = $index) {
      @let unfolded = open() === insight.label;
      <button type="button" guessBadge [attr.aria-expanded]="unfolded" (click)="unfold(unfolded ? null : insight.label)" [style.animation-delay]="600 + i * 120 + 'ms'"
              class="relative cursor-pointer text-left transition-[rotate] duration-240 before:absolute before:-inset-x-3 before:-inset-y-1 motion-reduce:transition-none" [class]="(pops() ? 'pop ' : '') + (unfolded ? '' : tilts()[i])">
        <span class="block">{{ insight.label }}</span>
        <span [class]="'w-max max-w-42 pb-1 font-inter text-xs leading-snug font-medium whitespace-normal transition-[display] transition-discrete duration-240 motion-reduce:transition-none ' + (unfolded ? 'block' : 'absolute hidden')">{{ insight.hint }}</span>
      </button>
    }
  `
})
export class InsightsComponent {
  insights = input.required<InsightText[]>();
  tilts = input.required<string[]>();
  pops = input(false, {transform: booleanAttribute});
  within = input<HTMLElement | null>(null);
  on = input<unknown>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly open = linkedSignal<InsightText[], string | null>({source: this.insights, computation: () => null});
  private moving: Animation[] = [];
  private before: Look | null = null;
  private folded = {width: 0, height: 0};

  constructor() {
    afterRenderEffect(() => {
      this.on();
      this.insights();
      const open = this.open();
      this.host.style.margin = '0';
      const {right, width, height} = this.host.getBoundingClientRect();
      if (!open) this.folded = {width, height};
      const within = this.within();
      const over = within ? right - within.getBoundingClientRect().right - BESIDE : width - this.folded.width;
      this.host.style.marginLeft = `${-Math.max(0, over)}px`;
      if (!within) this.host.style.marginBottom = `${this.folded.height - height}px`;
      this.move();
    });

    effect(onCleanup => {
      if (!this.open()) return;
      const listening = new AbortController();
      const {signal} = listening;
      const elsewhere = ({target}: Event) => {
        if (!this.host.contains(target as Node)) this.unfold(null);
      };
      document.addEventListener('pointerup', elsewhere, {signal});
      document.addEventListener('focusin', event => {
        if ((event.target as Element).matches(':focus-visible')) elsewhere(event);
      }, {signal});
      document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        this.unfold(null);
      }, {signal, capture: true});
      onCleanup(() => listening.abort());
    });
  }

  protected unfold(label: string | null) {
    if (label === this.open()) return;
    this.before = this.look();
    this.moving.forEach(animation => animation.cancel());
    this.moving = [];
    this.open.set(label);
  }

  private move() {
    const before = this.before;
    this.before = null;
    if (!before || prefersReducedMotion()) return;
    const now = this.look();
    this.moving = this.buttons().flatMap((button, i) => {
      const from = before.sizes[i];
      const to = now.sizes[i]!;
      if (!from || (from.width === to.width && from.height === to.height)) return [];
      return button.animate([{...from, overflow: 'hidden'}, {...to, overflow: 'hidden'}], UNFOLD);
    });
    this.moving.push(this.host.animate([before.margins, now.margins], UNFOLD));
  }

  private look(): Look {
    const {marginLeft, marginBottom} = getComputedStyle(this.host);
    return {
      margins: {marginLeft, marginBottom},
      sizes: this.buttons().map(button => {
        const {width, height} = getComputedStyle(button);
        return {width, height};
      })
    };
  }

  private buttons() {
    return [...this.host.querySelectorAll('button')];
  }
}
