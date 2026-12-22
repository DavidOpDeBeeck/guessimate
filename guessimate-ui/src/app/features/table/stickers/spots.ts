// Where on a card a sticker goes: beside the number, your tab, the insights and the other stickers, as long as there's room.
import {CARD_RATIO, fanTurn, PILE} from '../fit';
import {clamp} from '../motion/flight';

/** A place on someone's card, as shares of its width and height. */
export type Spot = { on: string; x: number; y: number };
/** A pile to stick on, with its cards from the back to the front. `insights`: how many lie over its corner. */
export type Fan = { card: string; cards: string[]; mine: boolean; width: number; insights: number };

/** In widths of a card, from the top left. */
type Point = { x: number; y: number };
type Box = { left: number; right: number; top: number; bottom: number };

/** On a card in full view, the best places first. */
const OPEN: Point[] = [
  {x: 0.84, y: 1.22}, {x: 0.88, y: 0.36}, {x: 0.5, y: 1.22}, {x: 0.58, y: 0.14}, {x: 0.14, y: 1.2}, {x: 0.88, y: 0.77}, {x: 0.12, y: 0.55},
  {x: 0.97, y: 0.6}, {x: 0.97, y: 0.94}, {x: 0.03, y: 0.85}, {x: 0.03, y: 0.5}, {x: 0.92, y: 0.12},
];
/** Down the edge of one that's behind. Neighbours start at different heights, so a whole pile fits. */
const EDGE: Point[] = [{x: 0.04, y: 1.22}, {x: 0.04, y: 0.86}, {x: 0.04, y: 0.5}, {x: 0.04, y: 1.04}, {x: 0.04, y: 0.68}];
/** Touching a little is fine. */
const TOUCH = 0.05;

export const stickerSize = (card: number) => Math.max(20, card * 0.38);

/** The roomiest place on one of these cards. `turn` varies where it looks first. */
export function findSpot(fan: Fan, on: string[], taken: Spot[], turn: number): Spot {
  const spots = on.flatMap(card => {
    const index = fan.cards.indexOf(card);
    const places = index === fan.cards.length - 1 ? startAt(OPEN, turn % 4, 4) : startAt(EDGE, index % 3, 3);
    return places.map(place => ({on: card, x: place.x, y: place.y / CARD_RATIO}));
  });
  const covers = coverage(fan, taken);
  let best = {spot: spots[0]!, covered: Infinity};
  for (const spot of spots) {
    const covered = covers(spot);
    if (covered <= TOUCH) return spot;
    if (covered < best.covered) best = {spot, covered};
  }
  return best.spot;
}

/** The nearest place to where you want it, on the same card. Thrown, it ends all on the card. Dropped, it can stick out a little, and it only makes way for the names around it and lies at most halfway over another sticker. */
export function nearSpot(fan: Fan, {on, x, y}: Spot, taken: Spot[], dropped: boolean): Spot {
  const inset = stickerSize(fan.width) / fan.width * (dropped ? 0.25 : 0.5);
  const inside = (point: Point): Spot => ({on, x: clamp(point.x, inset, 1 - inset), y: clamp(point.y, inset, CARD_RATIO - inset) / CARD_RATIO});
  const covers = coverage(fan, taken, dropped);
  const wish = {x: clamp(x, inset, 1 - inset), y: clamp(y * CARD_RATIO, inset, CARD_RATIO - inset)};
  let best = {spot: inside(wish), cost: covers(inside(wish))};
  // Further away only when that's really clearer
  for (let away = 0.04; best.cost > away * 0.1 && away < 1; away += 0.04) {
    for (let angle = 0; angle < 360; angle += 20) {
      const spot = inside({x: wish.x + Math.cos(angle * Math.PI / 180) * away, y: wish.y + Math.sin(angle * Math.PI / 180) * away});
      const cost = covers(spot) + away * 0.1;
      if (cost < best.cost) best = {spot, cost};
    }
  }
  return best.spot;
}

/** The first `count` of these, beginning with another one, and then the rest. */
const startAt = (places: Point[], first: number, count: number) => [...places.slice(first, count), ...places.slice(0, first), ...places.slice(count)];

/** How much of what should stay in sight a sticker would cover. The number counts for more, unless you dropped it there yourself. */
function coverage(fan: Fan, taken: Spot[], dropped = false) {
  const {cards, card, width} = fan;
  const last = cards.length - 1;
  // Its drawing stays just inside its edge
  const radius = stickerSize(width) / width * 0.46;
  const px = 1 / width;
  const small = Math.max(9 * px, 0.12);
  const corner: Box = {left: 0.08, right: 0.08 + small * 0.62 * card.length, top: 0.08, bottom: 0.08 + small};
  const number: Box = {left: 0.5 - card.length * 0.145, right: 0.5 + card.length * 0.145, top: 0.52, bottom: 0.88};
  const letter = Math.max(9 * px, 0.095);
  const tab: Box = {left: 0.08, right: 0.08 + letter * 3.2, top: -letter * 1.55, bottom: 0};
  const right = 1 + last * PILE.step;
  const insights: Box = {
    left: fan.mine ? Math.max(right - 72 * px, right - 0.9 + 42 * px) : right - 72 * px,
    right: Infinity, top: -12 * px, bottom: (24 * fan.insights - 16) * px,
  };
  const caption: Box = {left: -Infinity, right: Infinity, top: CARD_RATIO + 8 * px, bottom: Infinity};
  const others = taken.filter(spot => cards.includes(spot.on)).map(spot => onPile(spot, cards));

  return (spot: Spot) => {
    const here = onPile(spot, cards);
    const over = (box: Box, card?: number) => Math.max(0, radius - distance(card === undefined ? here : turned(here, card, cards.length, -1), box));
    return (dropped ? 0 : over(number, last) * 3 + cards.reduce((sum, _, i) => sum + over(corner, i), 0))
      + (fan.mine ? over(tab, last) : 0)
      + (fan.insights ? over(insights) : 0)
      + over(caption)
      + others.reduce((sum, other) => sum + Math.max(0, (dropped ? 1 : 2) * radius - Math.hypot(other.x - here.x, other.y - here.y)), 0);
  };
}

function onPile({on, x, y}: Spot, cards: string[]): Point {
  return turned({x, y: y * CARD_RATIO}, cards.indexOf(on), cards.length, 1);
}

/** From a place on a card to one on its pile, or back with -1. Cards turn around their middle. */
function turned(point: Point, card: number, count: number, way: 1 | -1): Point {
  const middle = {x: 0.5, y: CARD_RATIO / 2};
  const shift = card * PILE.step;
  const angle = way * fanTurn(card, count) * Math.PI / 180;
  const x = point.x - middle.x - (way < 0 ? shift : 0);
  const y = point.y - middle.y;
  return {
    x: middle.x + (way > 0 ? shift : 0) + x * Math.cos(angle) - y * Math.sin(angle),
    y: middle.y + x * Math.sin(angle) + y * Math.cos(angle),
  };
}

/** From a point to the edge of a box, negative inside it. */
function distance({x, y}: Point, {left, right, top, bottom}: Box) {
  const across = Math.max(left - x, x - right);
  const down = Math.max(top - y, y - bottom);
  return Math.max(across, down) < 0 ? Math.max(across, down) : Math.hypot(Math.max(0, across), Math.max(0, down));
}
