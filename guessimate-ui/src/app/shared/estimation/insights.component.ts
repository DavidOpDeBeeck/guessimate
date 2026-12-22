import {afterRenderEffect, booleanAttribute, Component, effect, ElementRef, inject, input, linkedSignal} from '@angular/core';
import {prefersReducedMotion, STICKER} from '../ui/looks';
import {InsightText} from './insights';

/** How far one may stick out on the right, in pixels. */
const BESIDE = 8;
const UNFOLD = {duration: 240, easing: 'cubic-bezier(.3,1.2,.5,1)'};

type Look = { margin: string; sizes: { width: string; height: string }[] };

/** What stands out about a round, as stickers. A tap unfolds one, with what it means under its name. */
@Component({
  selector: 'app-insights',
  host: {class: 'flex flex-col'},
  styles: `
    .pop { animation: pop .5s cubic-bezier(.2,1.6,.4,1) both; }
    @keyframes pop { from { opacity: 0; transform: scale(.3) rotate(-20deg); } }
    @media (prefers-reduced-motion: reduce) { .pop { animation: none; } }
  `,
  template: `
    @for (insight of insights(); track insight.label; let i = $index) {
      @let unfolded = open() === insight.label;
      <!-- Easier to hit than it looks. The hint stays in sight until it's folded up. -->
      <button type="button" [attr.aria-expanded]="unfolded" (click)="unfold(unfolded ? null : insight.label)" [style.animation-delay]="500 + i * 120 + 'ms'"
              [class]="STICKER + ' relative cursor-pointer text-left transition-[rotate] duration-240 before:absolute before:-inset-x-3 before:-inset-y-1 motion-reduce:transition-none ' + (pops() ? 'pop ' : '') + (unfolded ? '' : tilts()[i])">
        <span class="block">{{ insight.label }}</span>
        <span [class]="'block w-max max-w-42 pb-1 font-inter text-xs leading-snug font-medium whitespace-normal transition-[visibility] duration-240 motion-reduce:transition-none ' + (unfolded ? '' : 'invisible absolute')">{{ insight.hint }}</span>
      </button>
    }
  `
})
export class InsightsComponent {
  insights = input.required<InsightText[]>();
  /** A class for how each of them lies. */
  tilts = input.required<string[]>();
  /** They were just found, so they pop up. */
  pops = input(false, {transform: booleanAttribute});
  /** A long one moves to the left to stay in this. Without it, they lie against the right and unfold to the left, over what's there. */
  within = input<HTMLElement | null>(null);
  /** What they lie on. When it changes, they're measured again. */
  on = input<unknown>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly STICKER = STICKER;
  /** The label of the one that's unfolded. */
  protected readonly open = linkedSignal<InsightText[], string | null>({source: this.insights, computation: () => null});
  private moving: Animation[] = [];
  /** How they lay before the last tap, until they've moved. */
  private before: Look | null = null;
  /** How wide they are with all of them folded. */
  private folded = 0;

  constructor() {
    afterRenderEffect(() => {
      this.on();
      this.insights();
      const open = this.open();
      this.host.style.marginLeft = '0';
      const {right, width} = this.host.getBoundingClientRect();
      if (!open) this.folded = width;
      const within = this.within();
      const over = within ? right - within.getBoundingClientRect().right - BESIDE : width - this.folded;
      this.host.style.marginLeft = `${-Math.max(0, over)}px`;
      this.move();
    });

    // What folds it again: tapping or going somewhere else, or Escape, which then does nothing else
    effect(onCleanup => {
      if (!this.open()) return;
      const listening = new AbortController();
      const {signal} = listening;
      const elsewhere = ({target}: Event) => {
        if (!this.host.contains(target as Node)) this.unfold(null);
      };
      // Not on the way down: what's tapped would move away from under the finger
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
    // Or they would be measured on their way
    this.moving.forEach(animation => animation.cancel());
    this.moving = [];
    this.open.set(label);
  }

  /** From how they lay to how they lie now. */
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
    this.moving.push(this.host.animate([{marginLeft: before.margin}, {marginLeft: now.margin}], UNFOLD));
  }

  private look(): Look {
    return {
      margin: getComputedStyle(this.host).marginLeft,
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
