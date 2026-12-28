import type {TableAnimation} from './stage';

export type AnimationLoader = () => Promise<TableAnimation | undefined>;

export const noAnimation: AnimationLoader = async () => undefined;

export const load = (loader: AnimationLoader) => loader().catch(() => undefined);

export function shuffle(...loaders: AnimationLoader[]): AnimationLoader {
  return async () => {
    const all = (await Promise.all(loaders.map(load))).filter(animation => !!animation);
    if (all.length < 2) return all[0];

    let last: TableAnimation | undefined;
    return stage => {
      const choices = all.filter(animation => animation !== last);
      last = choices[Math.floor(Math.random() * choices.length)]!;
      last(stage);
    };
  };
}
