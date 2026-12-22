import {Stage, TableAnimation, times} from './stage';

const STEPS = 48;

/** The light of the lamp above the table. `sway`: how far it goes to each side at first. */
function shine(stage: Stage, {sway, light, grow, duration}: { sway: number; light: number; grow: number; duration: number }) {
  const width = stage.width * (stage.phone ? 1.7 : 1.05);
  const height = stage.height * 1.15;
  const pool = stage.add(`width:${width}px;height:${height}px;left:${(stage.width - width) / 2}px;top:${stage.height * 0.46 - height / 2}px;background:radial-gradient(closest-side,rgba(255,226,160,.9),rgba(255,226,160,.45) 45%,transparent)`);
  stage.play(pool, times(STEPS + 1, i => {
    const t = i / STEPS;
    const shown = Math.min(1, t / 0.09, (1 - t) / 0.25);
    return {
      transform: `translateX(${(sway * Math.sin(t * Math.PI * 6) * (1 - t) ** 1.6).toFixed(1)}px) scale(${(1 + grow * Math.sin(t * Math.PI)).toFixed(3)})`,
      opacity: (light * shown).toFixed(3),
    };
  }), {duration});
}

/** It sways, and its light comes to rest. */
export const lamp: TableAnimation = stage => shine(stage, {sway: stage.phone ? 76 : 190, light: 0.12, grow: 0, duration: 8200});

/** It gets brighter for a while. */
export const brightLamp: TableAnimation = stage => shine(stage, {sway: 0, light: 0.18, grow: 0.12, duration: 6000});
