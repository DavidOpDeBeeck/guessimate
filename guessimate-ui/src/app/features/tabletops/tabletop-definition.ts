import type {TableAnimation} from './animations/stage';

export type AnimationLoader = () => Promise<TableAnimation>;

export type TabletopDefinition = {
  id: string;
  name: string;
  theme: 'DAY_AND_NIGHT' | 'ALWAYS_DARK';
  placemat: {type: 'NONE'} | {type: 'LAID'; text: 'LIGHT' | 'LIKE_THE_TABLE'};
  overlay: 'NONE' | 'SHOWN';
  animations: {type: 'NONE'} | {
    type: 'PLAYING';
    ambient: readonly [AnimationLoader, ...AnimationLoader[]];
    cardLanded: AnimationLoader | 'NONE';
    consensus: AnimationLoader;
  };
};
