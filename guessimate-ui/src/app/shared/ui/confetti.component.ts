import {Component, computed, input} from '@angular/core';

const COLOURS = ['bg-coral', 'bg-sunny', 'bg-stone-900 dark:bg-stone-100', 'bg-coral', 'bg-sunny', 'bg-stone-400'];

const SIZES = {
  SMALL: {pieces: 18, near: 70, step: 30, wide: 1, after: 650, lasts: '1.1s', piece: 'h-[11px] w-[7px]'},
  LARGE: {pieces: 24, near: 130, step: 50, wide: 1.5, after: 700, lasts: '1.3s', piece: 'h-3 w-2'},
};

@Component({
  selector: 'guess-confetti',
  host: {class: 'absolute left-1/2 motion-reduce:hidden', 'aria-hidden': 'true'},
  styles: `
    span { animation: burst var(--lasts) var(--after) cubic-bezier(.15,.7,.3,1) forwards; }
    @keyframes burst {
      0% { opacity: 1; transform: translate(-50%, -50%); }
      100% { opacity: 0; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) rotate(var(--turn)); }
    }
  `,
  template: `
    @for (piece of pieces(); track $index) {
      <span [class]="'absolute rounded-xs opacity-0 ' + piece.look" [style]="piece.flight"></span>
    }
  `
})
export class ConfettiComponent {
  readonly size = input.required<keyof typeof SIZES>();

  protected readonly pieces = computed(() => {
    const {pieces, near, step, wide, after, lasts, piece} = SIZES[this.size()];
    return Array.from({length: pieces}, (_, i) => {
      const angle = (i / pieces) * Math.PI * 2;
      const reach = near + (i % 3) * step;
      return {
        look: `${piece} ${COLOURS[i % COLOURS.length]}`,
        flight: {
          '--x': `${Math.round(Math.cos(angle) * reach * wide)}px`,
          '--y': `${Math.round(Math.sin(angle) * reach - 30)}px`,
          '--turn': `${(i % 2 ? 1 : -1) * (180 + i * 20)}deg`,
          '--after': `${after + (i % 4) * 40}ms`,
          '--lasts': lasts,
        },
      };
    });
  });
}
