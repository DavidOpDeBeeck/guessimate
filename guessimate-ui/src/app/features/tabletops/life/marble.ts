import {either, Life, Stage} from './stage';

/** A band of light that slides over the stone. The gold in it stays where the veins are, as it moves back just as fast. */
function gleam(stage: Stage) {
  const {width, height, phone, dark} = stage;
  const wide = phone ? 300 : 560;
  const reach = (Math.hypot(width, height) + wide) / 2;
  const turn = either() ? 22 : -22;
  const mask = 'linear-gradient(90deg,transparent,#000 38%,#000 62%,transparent)';
  const band = stage.add(`width:${wide}px;height:${2 * height}px;left:${(width - wide) / 2}px;top:${-height / 2}px;overflow:hidden;-webkit-mask:${mask};mask:${mask}`);
  const stone = stage.add(`width:${width}px;height:${height}px;left:${(wide - width) / 2}px;top:${height / 2}px`, undefined, band);
  stage.add(`width:100%;height:100%;background:#fff;opacity:${dark ? 0.035 : 0.5}`, undefined, stone);
  stage.part('gold', '', stone);
  const duration = phone ? 5200 : 6800;
  stage.play(band, [-reach, reach].map(x => ({transform: `rotate(${turn}deg) translateX(${x}px)`})), {duration});
  stage.play(stone, [reach, -reach].map(x => ({transform: `translateX(${x}px) rotate(${-turn}deg)`})), {duration});
}

export const life: Life = {
  parts: ['gold'],
  /** Light slides over the polished stone, and the veins in it turn gold. */
  now: gleam,
  /** All the veins at once. */
  same: stage => stage.play(stage.part('gold'), [{opacity: 0, easing: 'ease-out'}, {opacity: 1, offset: 0.22}, {opacity: 1, offset: 0.6, easing: 'ease-in-out'}, {opacity: 0}], {duration: 6000}),
};
