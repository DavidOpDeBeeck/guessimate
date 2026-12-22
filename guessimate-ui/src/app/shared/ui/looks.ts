// Looks shared by the table and the screens over it.

/** What the two buttons share. One that has to wait gets `aria-disabled` and not `disabled`, so the keyboard keeps its place, and only fades when it takes a while. */
const BUTTON =
  'relative inline-flex h-13 cursor-pointer items-center justify-center gap-2 rounded-[.875rem] font-bricolage text-[1.1875rem] font-bold whitespace-nowrap transition duration-250 ease-[cubic-bezier(.3,1.6,.5,1)] active:scale-[.98] motion-reduce:transition-none aria-disabled:pointer-events-none aria-disabled:opacity-40 aria-disabled:delay-300';

/** The main action: the back of a card, which comes up when you point at it, and still feels the pointer where it lay. White on coral is only readable in letters this big and bold. A wide one stays level with `[--tilt:0deg]`. */
export const PRIMARY = BUTTON +
  ' bg-coral text-white shadow-[0_3px_8px_-2px_rgba(40,20,10,.38)] before:pointer-events-none before:absolute before:inset-1 before:rounded-[.65rem] before:border-[1.5px] before:border-white/60 after:absolute after:inset-x-0 after:top-full after:h-1.5 hover:-translate-y-1 hover:-rotate-[var(--tilt,.5deg)] hover:shadow-[0_12px_18px_-8px_rgba(40,20,10,.45)] active:translate-y-0 active:rotate-0 active:shadow-[0_1px_3px_-1px_rgba(40,20,10,.4)]';

/** The other choice beside it: the outline of an empty place. */
export const SECONDARY = BUTTON +
  ' border-2 border-dashed border-stone-400/60 hover:border-stone-500 dark:border-stone-600 dark:hover:border-stone-400';

/** An action in a line of text, or a small one on its own. Its coral goes with the table it lies on. Only its size moves, or its colour would trail behind when the table fades. */
export const TEXT_ACTION =
  'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md font-bricolage font-semibold whitespace-nowrap text-on-table-coral decoration-2 underline-offset-4 transition-transform hover:underline active:scale-95 motion-reduce:transition-none';

export const STICKER =
  'inline-block whitespace-nowrap rounded-md bg-sunny px-2 py-0.5 font-bricolage text-[11px] font-semibold text-stone-900 shadow-[0_2px_6px_-2px_rgba(0,0,0,.3)]';

/** Whose it is, small above a sticker. */
export const NAME_TAG =
  'pointer-events-none absolute bottom-[calc(100%+3px)] left-1/2 -translate-x-1/2 rounded-md bg-stone-900 px-1.5 py-0.5 text-[11px] leading-tight font-semibold whitespace-nowrap text-white';

export const firstName = (name: string) => name.split(' ')[0]!;

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
