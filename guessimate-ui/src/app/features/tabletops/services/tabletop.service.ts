import {inject, Injectable, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {catchError, Observable, of, tap, timeout} from 'rxjs';
import {ThemeService} from '../../../core/services/theme.service';
import {Drawing, Tabletop, TabletopAnimationNames} from '../../session/models/session.model';

export type TabletopLook = {
  id: string;
  surface: string;
  placemat: { drawing: string; outline: string; lightText: boolean } | null;
  overlay: string | null;
  animations: TabletopAnimationNames;
  dark: boolean;
  ink: 'day' | 'deep' | null;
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

  find(id: string | null): Tabletop | undefined {
    return this.tabletops().find(tabletop => tabletop.id === id) ?? this.tabletops()[0];
  }

  lookOf({id, surface, placemat, overlay, animations}: Tabletop): TabletopLook {
    const dark = !surface.light || this.theme.dark();
    const address = (drawing: Drawing) => `/api${(!dark && drawing.light) || drawing.dark}`;
    return {
      id,
      surface: address(surface),
      placemat: placemat && {drawing: address(placemat), outline: placemat.outline, lightText: placemat.text === 'light'},
      overlay: overlay && address(overlay),
      animations,
      dark,
      ink: id === this.tabletops()[0]?.id ? null : !surface.light ? 'deep' : dark ? null : 'day',
    };
  }
}
