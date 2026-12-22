/** The outline of a lily pad, on a card of 100 by 140. */
export const LILY_PAD = 'M84.1 13.5L90.8 3.9L93.2 2.1L94.8 2.2L99.6 7.4L102.5 12.2L107.3 25.1L109.1 33.6L109.9 42.3L110.7 65.3L110.7 81.3L110.1 96.3L108.9 106.5L107 116.2L104.6 123.4L101.1 130.4L95.6 137.7L91.7 141.2L87.4 144.3L84.1 145.9L78.6 147.6L67.5 149.7L45.7 150.4L28.2 149.8L22.9 148.7L18.2 147L13.3 144.3L8.3 140.6L2.1 134.4L-2.6 126.3L-4.9 120.7L-7.6 112.2L-8.9 107.4L-9.6 102L-10.5 65.2L-9.9 43.5L-8.5 33.5L-6.5 24L-3.9 15.7L-1 9.4L2.7 4.3L8.7 -.8L15.4 -5.2L21.5 -7.8L26.6 -9.1L32.7 -9.8L50.5 -10.7L60.9 -10.7L68.2 -10L74 -8.9L75 -8.4L76.4 -5.8L77.2 -1.2L77.3 5.5L76 27z';

/** `line`: runs around the place, on a card of 100 by 140. `deep`: the place is dark, so what's on it is light. */
export type PlaceLook = { line: string; deep?: boolean };

/** A line this far outside the card, with corners this round. */
const box = (out: number, r: number) =>
  `M${r - out} ${-out}H${100 + out - r}a${r} ${r} 0 0 1 ${r} ${r}V${140 + out - r}a${r} ${r} 0 0 1 ${-r} ${r}H${r - out}a${r} ${r} 0 0 1 ${-r} ${-r}V${r - out}a${r} ${r} 0 0 1 ${r} ${-r}z`;

const LOOKS: Record<string, PlaceLook> = {
  'linen': {line: box(5, 19)},
  'oak': {line: box(4, 8), deep: true},
  'pond': {line: LILY_PAD, deep: true},
  'felt': {line: box(6.5, 20.5)},
};

/** None on a table without places. */
export const placeLookOf = (tabletop: string | undefined): PlaceLook | undefined => LOOKS[tabletop ?? ''];
