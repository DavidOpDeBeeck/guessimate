import {inject, Injectable} from '@angular/core';
import {ThemeService} from '../../../core/services/theme.service';
import type {TabletopDefinition} from '../tabletop-definition';

export type PlacematLook = {type: 'NONE'} | {type: 'LAID'; background: string; outline: string; lightText: boolean};

type Preview = {
  tabletop: TabletopDefinition;
  surface: string;
  dark: boolean;
};

export type TabletopLook = {
  surface: string;
  placemat: PlacematLook;
  overlay: {type: 'NONE'} | {type: 'SHOWN'; drawing: string};
  animations: TabletopDefinition['animations'];
  dark: boolean;
  ink: 'theme' | 'day' | 'deep';
};

const drawing = (id: string, part: 'surface' | 'placemat' | 'overlay', dark: boolean) =>
  `/tabletops/${id}/${part}-${dark ? 'dark' : 'light'}.svg`;

@Injectable({providedIn: 'root'})
export class TabletopService {
  private readonly theme = inject(ThemeService);

  preview(tabletop: TabletopDefinition): Preview {
    const dark = tabletop.theme === 'ALWAYS_DARK' || this.theme.dark();
    return {tabletop, dark, surface: drawing(tabletop.id, 'surface', dark)};
  }

  async load({tabletop, surface, dark}: Preview): Promise<TabletopLook> {
    const {id, theme, animations} = tabletop;
    const overlay: TabletopLook['overlay'] = tabletop.overlay === 'SHOWN'
      ? {type: 'SHOWN', drawing: drawing(id, 'overlay', dark)}
      : {type: 'NONE'};
    const [placemat] = await Promise.all([
      loadPlacemat(tabletop, dark),
      drawn(surface),
      overlay.type === 'SHOWN' && drawn(overlay.drawing)
    ]);
    return {
      surface, placemat, overlay, animations, dark,
      ink: theme === 'ALWAYS_DARK' ? 'deep' : dark || placemat.type === 'NONE' ? 'theme' : 'day'
    };
  }
}

async function loadPlacemat({id, placemat}: TabletopDefinition, dark: boolean): Promise<PlacematLook> {
  if (placemat.type === 'NONE') return placemat;
  const url = drawing(id, 'placemat', dark);
  try {
    const response = await fetch(url);
    if (!response.ok) return {type: 'NONE'};
    const source = await response.text();
    const svg = new DOMParser().parseFromString(source, 'image/svg+xml');
    const outline = svg.querySelector('path#outline')?.getAttribute('d');
    if (!outline) return {type: 'NONE'};
    const image = `data:image/svg+xml,${encodeURIComponent(source)}`;
    await drawn(image);
    return {type: 'LAID', background: `url("${image}")`, outline, lightText: placemat.text === 'LIGHT'};
  } catch {
    return {type: 'NONE'};
  }
}

async function drawn(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode().catch(() => undefined);
}
