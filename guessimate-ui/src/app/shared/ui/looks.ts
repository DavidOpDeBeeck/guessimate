export const PRIMARY =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-coral font-semibold text-white shadow-[0_8px_20px_-8px_rgba(255,90,60,.8)] transition hover:-translate-y-0.5 hover:bg-coral-hover active:translate-y-0 active:scale-[.97] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none disabled:hover:translate-y-0 dark:disabled:bg-stone-700 dark:disabled:text-stone-400';

export const STICKER =
  'inline-block whitespace-nowrap rounded-md bg-sunny px-2 py-0.5 font-bricolage text-[11px] font-semibold text-stone-900 shadow-[0_2px_6px_-2px_rgba(0,0,0,.3)]';

export const firstName = (name: string) => name.split(' ')[0]!;

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
