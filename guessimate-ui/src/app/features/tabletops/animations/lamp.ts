import {TableAnimation, times} from './stage';

const STEPS = 48;

/** The light of the lamp above the table gets brighter for a while. */
export const brightLamp: TableAnimation = stage => {
  const width = stage.width * (stage.phone ? 1.7 : 1.05);
  const height = stage.height * 1.15;
  const pool = stage.add(`width:${width}px;height:${height}px;left:${(stage.width - width) / 2}px;top:${stage.height * 0.46 - height / 2}px;background:radial-gradient(closest-side,rgba(255,226,160,.9),rgba(255,226,160,.45) 45%,transparent)`);
  stage.play(pool, times(STEPS + 1, i => {
    const t = i / STEPS;
    const shown = Math.min(1, t / 0.09, (1 - t) / 0.25);
    return {transform: `scale(${(1 + 0.12 * Math.sin(t * Math.PI)).toFixed(3)})`, opacity: (0.18 * shown).toFixed(3)};
  }), {duration: 6000});
};
