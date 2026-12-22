import {COLOURS, draw, facesOf, WHITE} from './ball';
import {brightLamp} from './lamp';
import {FRAMES, NUMBERED, Room, rolling} from './rolling';
import {Stage, TableAnimation, times} from './stage';

/** How long they lie still, in moments, and how fast they leave after that. */
const REST = 100;
const LEAVING = 450;

/** Balls come in from both sides, knock each other and the cards about, and all of them stop with the card everyone picked on top. When the cards leave no room for them, the lamp above the table gets brighter. */
export const billiards: TableAnimation = stage => {
  const pile = stage.find('[data-pile-card]');
  const room = pile && roomOn(stage, pile.parentElement!);
  if (!room) return brightLamp(stage);
  const value = pile.querySelector('span:not(.you)')?.textContent?.trim() ?? '';
  const paths = rolling(room);
  const middle = (room.block.left + room.block.right) / 2;
  const leaves = Math.ceil(Math.sqrt((stage.width / 2 + 4 * room.radius) / LEAVING) * FRAMES);

  paths.forEach((path, i) => {
    const still = path.length - 1;
    const end = path[still]!;
    const way = end.x < middle ? -1 : 1;
    const points = [...path, ...times(REST + leaves, moment => ({x: end.x + way * LEAVING * (Math.max(0, moment - REST) / FRAMES) ** 2, y: end.y}))];
    const white = room.triangles && i >= NUMBERED;
    const striped = !white && (room.triangles ? (i + (i >> 1)) % 2 === 1 : i % 2 === 1);
    const colours = white ? WHITE : COLOURS[(Math.floor(i / 2) + i % 2 * 3) % COLOURS.length]!;
    draw(stage, points, facesOf(points, still, room.radius), {radius: room.radius, colours, striped, value: white ? null : value});
  });
};

/** None when there's too little of it. */
function roomOn(stage: Stage, pile: Element): Room | null {
  const {width, height} = stage;
  const cards = stage.boxOf(pile);
  const phone = width < 576;
  // Under this width your earlier rounds and the deck lie above the hand
  const narrow = width <= 896;
  const beside = Math.min(cards.x, width - cards.x - cards.width);
  const radius = Math.min(phone ? 19 : narrow ? 27 : 37, beside / 2 - 4);
  const triangles = beside > 8 * radius;
  const top = phone ? 112 : 92;
  const bottom = height - (phone ? 214 : narrow ? 258 : 196);
  if (radius < 10 || bottom - top < 5 * radius) return null;
  return {
    width, top, bottom, radius, triangles,
    block: {left: cards.x - 6, right: cards.x + cards.width + 6, top: cards.y - 12, bottom: cards.y + cards.height + (phone ? 42 : 52)},
    title: phone ? {right: 0, bottom: 0} : {right: 190, bottom: 132},
    speed: triangles ? narrow ? 3000 : 4200 : phone ? 620 : 1150,
  };
}
