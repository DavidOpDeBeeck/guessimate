import {computed, Directive, input} from '@angular/core';

const LOOKS = {
  primary: 'bg-coral text-white shadow-[0_3px_8px_-2px_rgba(40,20,10,.38)] before:pointer-events-none before:absolute before:inset-1 before:rounded-[.65rem] before:border-[1.5px] before:border-white/60 after:absolute after:inset-x-0 after:top-full after:h-1.5 hover:-translate-y-1 hover:-rotate-[var(--tilt,.5deg)] hover:shadow-[0_12px_18px_-8px_rgba(40,20,10,.45)] active:translate-y-0 active:rotate-0 active:shadow-[0_1px_3px_-1px_rgba(40,20,10,.4)]',
  secondary: 'border-2 border-dashed border-stone-400/60 hover:border-stone-500 dark:border-stone-600 dark:hover:border-stone-400',
};

@Directive({
  selector: 'button[guessButton]',
  host: {
    class: 'relative inline-flex h-13 cursor-pointer items-center justify-center gap-2 rounded-[.875rem] font-bricolage text-[1.1875rem] font-bold whitespace-nowrap transition duration-250 ease-[cubic-bezier(.3,1.6,.5,1)] active:scale-[.98] motion-reduce:transition-none aria-disabled:pointer-events-none aria-disabled:opacity-40 aria-disabled:delay-300',
    '[class]': 'look()',
  },
})
export class ButtonDirective {
  readonly guessButton = input.required<keyof typeof LOOKS>();

  protected readonly look = computed(() => LOOKS[this.guessButton()]);
}
