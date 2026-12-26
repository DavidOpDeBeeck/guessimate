import {Component, effect, ElementRef, inject, input, signal, untracked} from '@angular/core';
import {CardBackDirective} from '../../../shared/ui/card-back.directive';
import {prefersReducedMotion} from '../../../shared/ui/motion';

type Side = { type: 'NUMBER'; number: number } | { type: 'BACK' };
type Sides = [front: Side, reverse: Side];
type Turn = { from: number; to: number };

const BACK: Side = {type: 'BACK'};
const FULL_TURN = 1000;
const SPEED_UP = {duration: 700, easing: 'cubic-bezier(.5,0,.7,.58)'};
const SLOW_DOWN = {share: 1.3, easing: 'cubic-bezier(.4,.52,.5,1)'};

@Component({
  selector: 'guess-countdown-card',
  imports: [CardBackDirective],
  host: {class: 'block transform-3d'},
  template: `
    @for (side of sides(); track $index) {
      <span class="absolute inset-0 backface-hidden" [class.rotate-y-180]="$index === 1">
        @if (side.type === 'NUMBER') {
          <span class="absolute inset-0 grid place-items-center rounded-[22px] border border-stone-200 bg-white font-bricolage text-stone-900 tabular-nums shadow-[0_10px_24px_-18px_rgba(0,0,0,.6)] dark:border-stone-300 dark:bg-paper-dark">
            <span class="text-8xl leading-none font-semibold">{{ side.number }}</span>
            <span class="absolute top-2.5 left-4 text-xl font-semibold text-stone-400">{{ side.number }}</span>
            <span class="absolute right-4 bottom-2.5 rotate-180 text-xl font-semibold text-stone-400">{{ side.number }}</span>
          </span>
        } @else {
          <span class="absolute inset-0" [guessCardBack]="cardBack()"></span>
        }
      </span>
    }
  `
})
export class CountdownCardComponent {
  number = input.required<number>();
  turning = input.required<boolean>();
  cardBack = input.required<string | null>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private animation: Animation | undefined;
  private turn: Turn = {from: 0, to: 0};

  protected readonly sides = signal<Sides>([BACK, BACK]);

  constructor() {
    let first = true;
    effect(() => {
      const next: Side = this.turning() ? BACK : {type: 'NUMBER', number: this.number()};
      untracked(() => {
        if (prefersReducedMotion() || (first && !this.turning())) this.sides.set([next, BACK]);
        else if (this.turning()) this.speedUp();
        else this.slowDown(next);
      });
      first = false;
    });
  }

  private speedUp() {
    const turn = this.toOtherSide(BACK);
    this.rotate(turn, SPEED_UP).onfinish = () => {
      this.sides.set([BACK, BACK]);
      this.rotate({from: turn.to, to: turn.to + 360}, {duration: FULL_TURN, iterations: Infinity});
    };
  }

  private slowDown(side: Side) {
    const {from, to} = this.toOtherSide(side);
    this.rotate({from, to}, {duration: SLOW_DOWN.share * FULL_TURN * (to - from) / 360, easing: SLOW_DOWN.easing});
  }

  private toOtherSide(side: Side): Turn {
    const from = this.angle();
    const halves = Math.floor((from + 90) / 180) + 1;
    this.sides.update(([front, reverse]) => halves % 2 ? [front, side] : [side, reverse]);
    return {from, to: halves * 180};
  }

  private rotate(turn: Turn, timing: KeyframeAnimationOptions) {
    this.animation?.cancel();
    this.turn = turn;
    return this.animation = this.host.animate(
      [{transform: `rotateY(${turn.from}deg)`}, {transform: `rotateY(${turn.to}deg)`}],
      {...timing, fill: 'forwards'}
    );
  }

  private angle() {
    const {from, to} = this.turn;
    return (from + (to - from) * (this.animation?.effect?.getComputedTiming().progress ?? 0)) % 360;
  }
}
