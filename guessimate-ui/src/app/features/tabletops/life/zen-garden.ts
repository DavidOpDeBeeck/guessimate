import {between, either, Life, move, oneOf, Stage, svg, times} from './stage';

const petal = (colour: string, line: string) => svg('0 0 24 18',
  `<path fill="${colour}" d="M1 9C3 2 13 -1 22 3C20 6 20 11 23 14C14 19 4 17 1 9z"/><path d="M3 9C8 8 13 8 18 8.5" stroke="${line}" fill="none"/>`);

/** The wind carries petals in, they lie on the sand for a while, and it takes them along again. */
function blow(stage: Stage, count: number, rests: [number, number], spread: number) {
  const {width, height, dark, phone} = stage;
  const colours = dark ? ['#8d6468', '#9c7476', '#7f5a62'] : ['#f3bfc0', '#f7d0cc', '#eeb0b6'];
  const fromLeft = either();
  const side = (x: number) => fromLeft ? x : width - x;
  times(count, () => {
    const rest = stage.clearest(() => ({x: side(between(0.06, 0.94) * width), y: between(0.12, 0.92) * height}), at => [at], 16);
    const from = {x: side(-40), y: rest.y - between(60, 230)};
    const size = between(17, 25) * (phone ? 0.72 : 1);
    const turn = between(-180, 180);
    const arrives = between(2300, 3600);
    const delay = between(0, spread);
    const leaves = delay + arrives + between(...rests);
    const flown = stage.joint();
    const tumbling = stage.add(`width:${size}px;height:${size * 0.75}px;left:${-size / 2}px;top:${-size * 0.375}px`, petal(oneOf(colours), dark ? '#6e4a50' : '#e59aa4'), flown);
    const tumble = (steps: [number, number][]) => steps.map(([by, flat]) => ({transform: `rotate(${turn + by}deg) scaleY(${flat})`}));
    stage.play(flown, [
      {transform: move(from.x, from.y), easing: 'cubic-bezier(.3,.4,.5,1)'},
      {transform: move((from.x + rest.x) / 2, from.y + (rest.y - from.y) * 0.25 + between(-30, 30)), offset: 0.45, easing: 'cubic-bezier(.3,.3,.3,1)'},
      {transform: move(rest.x, rest.y)},
    ], {duration: arrives, delay});
    stage.play(tumbling, tumble([[-420, 1], [-250, 0.25], [-120, 1], [-40, 0.35], [0, 1]]), {duration: arrives, delay, easing: 'ease-out'});
    stage.play(flown, [{transform: move(rest.x, rest.y), easing: 'cubic-bezier(.6,0,.9,.6)'}, {transform: move(side(width + 60), rest.y - between(30, 160))}], {duration: between(1500, 2300), delay: leaves, fill: 'forwards'});
    stage.play(tumbling, tumble([[0, 1], [150, 0.3], [330, 1]]), {duration: 1900, delay: leaves, easing: 'ease-in', fill: 'forwards'});
  });
}

export const life: Life = {
  /** A bit of wind with some blossom. */
  now: stage => blow(stage, stage.phone ? 5 : 8, [4200, 5600], 900),
  /** A gust full of it. */
  same: stage => blow(stage, stage.phone ? 18 : 34, [900, 1900], 1500),
};
