import {between, either, Life, move, oneOf, Stage, times} from './stage';

/** As in the drawing: where each hangs, and its stars. A phone only has the first. */
const CONSTELLATIONS = [
  {left: '2%', top: '63%', stars: [[0, 0], [34, -14], [62, 4], [92, 14], [88, 58], [128, 66]]},
  {left: '87%', top: '19%', stars: [[0, 40], [24, 0], [50, 34], [78, -8], [104, 30]]},
  {left: '46%', top: '14%', stars: [[0, 0], [22, 30], [56, 26], [70, -6]]},
] as const;

function shoot(stage: Stage, {right, low, delay = 0, slope = between(16, 38)}: { right: boolean; low: number; delay?: number; slope?: number }) {
  const {width, height, scale} = stage;
  const long = 230 * Math.max(scale, 0.7);
  const far = between(420, 620) * scale;
  const turn = right ? slope : 180 - slope;
  const from = {x: (right ? between(0.02, 0.6) : between(0.4, 0.98)) * width, y: between(0.03, low) * height};
  const at = (part: number, stretch: number) => {
    const angle = turn * Math.PI / 180;
    return `${move(from.x + Math.cos(angle) * far * part, from.y + Math.sin(angle) * far * part, turn)} scaleX(${stretch})`;
  };
  // Its head is where it is, and its tail behind it
  const star = stage.add(`width:${long}px;height:3px;left:${-long}px;top:-1.5px;transform-origin:100% 50%;border-radius:3px;background:linear-gradient(90deg,transparent,rgba(214,224,255,.55) 70%,#fffbe6)`);
  stage.play(star, [
    {transform: at(0, 0.05), opacity: 0},
    {transform: at(0.3, 1), opacity: 1, offset: 0.3},
    {transform: at(0.7, 0.9), opacity: 0.9, offset: 0.7},
    {transform: at(1, 0.15), opacity: 0},
  ], {duration: between(850, 1050), delay});
}

/** One star after the other, and the lines between them. */
function light(stage: Stage) {
  const {left, top, stars} = stage.phone ? CONSTELLATIONS[0] : oneOf(CONSTELLATIONS);
  const sky = stage.joint(`left:${left};top:${top};transform:scale(${stage.scale})`);
  const fade = (element: HTMLElement, opacity: number) => stage.play(element, [{opacity}, {opacity: 0}], {duration: 1600, delay: 5200, fill: 'forwards'});
  stars.forEach(([x, y], i) => {
    const before = stars[i - 1];
    if (before) {
      const turn = Math.atan2(y - before[1], x - before[0]);
      const line = stage.add(`width:${Math.hypot(x - before[0], y - before[1])}px;height:2px;left:${before[0]}px;top:${before[1] - 1}px;transform-origin:0 50%;background:#cfd8ff`, undefined, sky);
      stage.play(line, [0, 1].map(drawn => ({transform: `rotate(${turn}rad) scaleX(${drawn})`, opacity: 0.8})), {duration: 420, delay: 250 + i * 360, easing: 'ease-out'});
      fade(line, 0.8);
    }
    const star = stage.add(`width:22px;height:22px;left:${x - 11}px;top:${y - 11}px`, 'radial-gradient(#fff6d0 0 18%,rgba(255,240,190,.5) 30%,transparent 70%)', sky);
    stage.play(star, [{transform: 'scale(.2)', opacity: 0}, {transform: 'scale(1.3)', opacity: 1, offset: 0.6}, {transform: 'scale(1)', opacity: 1}], {duration: 500, delay: 200 + i * 360});
    fade(star, 1);
  });
}

export const life: Life = {
  /** A shooting star, or a constellation that lights up. */
  now: stage => either() ? shoot(stage, {right: either(), low: 0.5}) : light(stage),
  /** A shower of them, all the same way. */
  same: stage => {
    const right = either();
    times(stage.phone ? 9 : 14, i => shoot(stage, {right, low: 0.75, slope: between(24, 32), delay: i * 230 + between(0, 160)}));
  },
};
