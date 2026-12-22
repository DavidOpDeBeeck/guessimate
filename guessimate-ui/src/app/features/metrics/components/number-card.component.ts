import {Component, effect, ElementRef, input, signal, untracked, viewChild} from '@angular/core';
import {CardBackDirective} from '../../../shared/ui/card-back.directive';
import {prefersReducedMotion} from '../../../shared/ui/looks';

/** Half a turn, in milliseconds. Coming face up takes a little longer. */
const AWAY = 330;
const BACK = 460;
const DEALT = 560;

/** A card with a number on it. For another number it turns over and back. How big the number is comes from outside. */
@Component({
  selector: 'app-number-card',
  imports: [CardBackDirective],
  host: {class: 'relative block'},
  styles: `
    :host { perspective: 700px; }
    .back { transform: rotateY(180deg); opacity: 0; }
  `,
  template: `
    <span #card class="relative block size-full transform-3d">
      <span [class]="'absolute inset-0 grid place-items-center rounded-[14%/10%] bg-white font-bricolage leading-none font-semibold text-stone-900 tabular-nums shadow-[0_4px_10px_-6px_rgba(0,0,0,.45)] dark:bg-paper-dark ' + (marked() ? 'border-2 border-coral' : 'border border-stone-200 dark:border-stone-300')">{{ shown() }}</span>
      <span #back class="back absolute inset-0" appCardBack aria-hidden="true"></span>
    </span>
  `
})
export class NumberCardComponent {
  value = input.required<string>();
  /** Edged in coral. */
  marked = input(false);
  /** It starts face down, and turns up after this many milliseconds. */
  dealt = input<number>();

  protected readonly shown = signal('');
  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card');
  private readonly back = viewChild.required<ElementRef<HTMLElement>>('back');
  private turningAway = false;

  constructor() {
    let first = true;
    effect(() => {
      const value = this.value();
      untracked(() => {
        const dealt = this.dealt();
        if (first || prefersReducedMotion()) {
          this.shown.set(value);
          if (first && dealt !== undefined && !prefersReducedMotion()) {
            this.turnUp({duration: DEALT, delay: dealt, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'backwards'});
          }
        } else if (value !== this.shown() && !this.turningAway) {
          this.change();
        }
        first = false;
      });
    });
  }

  private change() {
    this.turningAway = true;
    this.turn([0, 180], [0, 1], {duration: AWAY, easing: 'cubic-bezier(.5,0,.8,.6)'}).onfinish = () => {
      this.turningAway = false;
      // By now it may be yet another one
      this.shown.set(this.value());
      this.turnUp({duration: BACK, easing: 'cubic-bezier(.2,.6,.4,1.1)'});
    };
  }

  private turnUp(timing: KeyframeAnimationOptions) {
    this.turn([180, 360], [1, 0], timing);
  }

  /** The back comes and goes halfway by itself, as not every browser hides the side that's turned away. */
  private turn([from, to]: [number, number], [before, after]: [number, number], timing: KeyframeAnimationOptions) {
    this.back().nativeElement.animate([{opacity: before}, {opacity: before, offset: .5}, {opacity: after, offset: .5}, {opacity: after}], timing);
    return this.card().nativeElement.animate([{transform: `rotateY(${from}deg)`}, {transform: `rotateY(${to}deg)`}], timing);
  }
}
