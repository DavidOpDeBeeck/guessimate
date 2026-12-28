import type {SvgUrl} from '../../shared/svg-url';
import type {AnimationLoader} from './animations/loaders';

export type TabletopDefinition = {
  id: string;
  name: string;
  themes: {
    light?: TabletopTheme;
    dark: TabletopTheme;
  };
  animations: {
    ambient: AnimationLoader;
    cardLanded: AnimationLoader;
    consensus: AnimationLoader;
  };
};

export type TabletopTheme = {
  surface: SvgUrl;
  placemat?: PlacematDefinition;
  overlay?: SvgUrl;
};

export type PlacematDefinition = {
  drawing: SvgUrl;
  textColor: 'LIGHT' | 'DARK';
};
