import {inject, Injectable, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {catchError, Observable, of, tap, timeout} from 'rxjs';
import {ThemeService} from '../../../core/services/theme.service';
import {Drawing, Tabletop} from '../../session/models/session.model';

export type PlacematLook = { type: 'NONE' } | { type: 'LAID'; drawing: string; outline: string; lightText: boolean };

export type TabletopLook = {
  id: string;
  surface: string;
  placemat: PlacematLook;
  overlay: { type: 'NONE' } | { type: 'SHOWN'; drawing: string };
  animations: Tabletop['animations'];
  dark: boolean;
  ink: 'theme' | 'day' | 'deep';
};

@Injectable({
  providedIn: 'root'
})
export class TabletopService {
  private readonly http = inject(HttpClient);
  private readonly theme = inject(ThemeService);

  readonly tabletops = signal<Tabletop[]>([]);

  load(): Observable<Tabletop[]> {
    if (this.tabletops().length) return of(this.tabletops());
    return this.http.get<Tabletop[]>('/api/tabletops').pipe(
      timeout(5000),
      tap(tabletops => this.tabletops.set(tabletops)),
      catchError(() => of([]))
    );
  }

  find(id: string): Tabletop | undefined {
    return this.tabletops().find(tabletop => tabletop.id === id) ?? this.tabletops()[0];
  }

  lookOf({id, surface, placemat, overlay, animations}: Tabletop): TabletopLook {
    const alwaysDark = surface.type === 'ALWAYS_DARK';
    const dark = alwaysDark || this.theme.dark();
    const address = (drawing: Drawing) => `/api${drawing.type === 'DAY_AND_NIGHT' && !dark ? drawing.light : drawing.dark}`;
    return {
      id,
      surface: address(surface),
      placemat: placemat.type === 'NONE' ? placemat : {type: 'LAID', drawing: address(placemat.drawing), outline: placemat.outline, lightText: placemat.text === 'LIGHT'},
      overlay: overlay.type === 'NONE' ? overlay : {type: 'SHOWN', drawing: address(overlay.drawing)},
      animations,
      dark,
      ink: alwaysDark ? 'deep' : dark || id === this.tabletops()[0]?.id ? 'theme' : 'day',
    };
  }
}
