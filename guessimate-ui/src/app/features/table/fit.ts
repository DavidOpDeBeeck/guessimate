// How large the cards can be: the largest size at which every seat, or every pile, fits the field.

export type Size = { width: number; height: number };

/** A card is this much taller than it is wide. */
export const CARD_RATIO = 1.4;

export const SEAT = {gapY: 8, pad: 10, name: 25, min: 40};
/** Room between seats. What's around a card sticks out, and further as it's turned: `above` and `beside` are shares of the card's width, the last for both neighbours. */
export type Spacing = { gapX: number; above: number; beside: number };
export const BARE: Spacing = {gapX: 10, above: 0.08, beside: 0.08};
export const WITH_PLACEMATS: Spacing = {gapX: 4, above: 0.13, beside: 0.26};
export const PILE = {small: 0.7, step: 0.14, min: 40};

/** Room around a pile: under it for its votes and names, above it for the insight sticker. Tighter on a phone. */
const ROOMY = {gapX: 36, gapY: 20, label: 70, top: 18, narrowest: 84};
const COMPACT = {gapX: 18, gapY: 8, label: 50, top: 14, narrowest: 74};
export const isCompact = (field: Size) => field.width < 560;
export const pileRoom = (field: Size) => (isCompact(field) ? COMPACT : ROOMY);

/** Cards stop growing at a share of the field's height, so a few of them don't fill a big screen on their own. */
const largest = (field: Size, share: number, low: number, high: number) => Math.round(Math.min(high, Math.max(low, field.height * share)));

/** Seats in rows: tries every number of columns and keeps the one with the largest cards, never leaving one seat alone under a full row. */
export function fitSeats(count: number, field: Size, {gapX, above, beside}: Spacing): { card: number; columns: number } {
  let best = {card: 0, columns: Math.max(1, count), open: 0};
  for (let columns = Math.max(1, count); columns >= 1; columns--) {
    const rows = Math.ceil(count / columns);
    if (rows > 1 && columns > 2 && count % columns === 1) continue;
    const wide = (field.width - columns * SEAT.pad - (columns - 1) * gapX) / (columns + (columns - 1) * beside);
    const high = ((field.height - (rows - 1) * SEAT.gapY) / rows - SEAT.name) / (CARD_RATIO + 2 * above);
    const card = Math.floor(Math.min(largest(field, 0.35, 120, 210), wide, high));
    // For the same size, the fullest last row
    const open = rows * columns - count;
    if (card > best.card || (card === best.card && open < best.open)) best = {card, columns, open};
  }
  return {card: Math.max(SEAT.min, best.card), columns: best.columns};
}

export type PileShape = { cards: number; big: boolean };

/** How wide a pile's cards are, and how wide the pile is with its cards fanned out. */
export function pileSize(pile: PileShape, card: number, field: Size) {
  const width = pile.big ? card : card * PILE.small;
  const fanned = width * (1 + (pile.cards - 1) * PILE.step);
  return {width, fanned, column: Math.max(fanned, pileRoom(field).narrowest)};
}

/** How far a card in a pile is turned, in degrees. */
export const fanTurn = (index: number, count: number) => (index - (count - 1) / 2) * 3;

/** Piles side by side, wrapping when that allows larger cards. */
export function fitPiles(piles: PileShape[], field: Size): number {
  for (let card = largest(field, 0.46, 130, 240); card > PILE.min; card -= 2) {
    if (pilesHeight(piles, card, field) <= field.height) return card;
  }
  return PILE.min;
}

/** How wide the piles are together, by how many cards each has. The whole field when they wrap. */
export function pilesWidth(counts: number[], field: Size): number {
  const shapes = counts.map(cards => ({cards, big: cards === counts[0]}));
  const card = fitPiles(shapes, field);
  const row = shapes.reduce((width, pile) => width + pileSize(pile, card, field).column, 0) + (counts.length - 1) * pileRoom(field).gapX;
  return Math.min(row, field.width);
}

function pilesHeight(piles: PileShape[], card: number, field: Size) {
  const room = pileRoom(field);
  const available = field.width;
  let height = 0;
  let row = {width: 0, height: 0};
  for (const pile of piles) {
    const {width, column} = pileSize(pile, card, field);
    if (column > available - 1) return Infinity;
    const tall = width * CARD_RATIO + room.label + room.top;
    const next = row.width ? row.width + room.gapX + column : column;
    if (next > available - 1) {
      height += row.height + room.gapY;
      row = {width: column, height: tall};
    } else {
      row = {width: next, height: Math.max(row.height, tall)};
    }
  }
  return height + row.height;
}
