import {inject, Injectable} from '@angular/core';
import {ThemeService} from '../../../core/services/theme.service';
import type {PlacematDefinition, TabletopDefinition, TabletopTheme} from '../tabletop-definition';

export type Preview = {
  tabletop: TabletopDefinition;
  theme: TabletopTheme;
  dark: boolean;
};

type Placemat = {type: 'FAILED'} | {
  type: 'READY';
  background: string;
  outline: string;
  textColor: PlacematDefinition['textColor'];
};

export type TabletopLook = Preview & {
  placemat?: Placemat;
  ink: 'theme' | 'day' | 'deep';
};

@Injectable({providedIn: 'root'})
export class TabletopService {
  private readonly theme = inject(ThemeService);

  preview(tabletop: TabletopDefinition): Preview {
    const {light, dark} = tabletop.themes;
    return light && !this.theme.dark()
      ? {tabletop, theme: light, dark: false}
      : {tabletop, theme: dark, dark: true};
  }

  async load(preview: Preview): Promise<TabletopLook> {
    const {tabletop, theme, dark} = preview;
    const [placemat] = await Promise.all([
      theme.placemat && loadPlacemat(theme.placemat),
      drawn(theme.surface),
      theme.overlay && drawn(theme.overlay)
    ]);
    return {
      ...preview,
      placemat,
      ink: !tabletop.themes.light ? 'deep' : dark || !theme.placemat ? 'theme' : 'day'
    };
  }
}

async function loadPlacemat({drawing, textColor}: PlacematDefinition): Promise<Placemat> {
  try {
    const response = await fetch(drawing);
    if (!response.ok) return {type: 'FAILED'};
    const source = await response.text();
    const svg = new DOMParser().parseFromString(source, 'image/svg+xml');
    const outline = svg.querySelector('path#outline')?.getAttribute('d');
    if (!outline) return {type: 'FAILED'};
    const image = `data:image/svg+xml,${encodeURIComponent(source)}`;
    await drawn(image);
    return {type: 'READY', background: `url("${image}")`, outline, textColor};
  } catch {
    return {type: 'FAILED'};
  }
}

async function drawn(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode().catch(() => undefined);
}
