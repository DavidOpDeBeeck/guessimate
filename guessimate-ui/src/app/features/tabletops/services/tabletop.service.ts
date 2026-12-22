import {inject, Injectable, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {catchError, Observable, of, tap} from 'rxjs';
import {ThemeService} from '../../../core/services/theme.service';
import {Drawing, Tabletop, TabletopAnimationNames} from '../../session/models/session.model';

/** How a table looks for you, by day or by night. */
export type TabletopLook = {
  id: string;
  /** The addresses of its drawings. */
  surface: string;
  placemat: { drawing: string; outline: string; lightText: boolean } | null;
  overlay: string | null;
  animations: TabletopAnimationNames;
  /** It's a dark table, whatever your page is. */
  dark: boolean;
  /** What lies straight on it, such as names, has colours of its own there (see `styles.css`). None on the plain one. */
  ink: 'day' | 'deep' | null;
};

/** The tables there are to choose from, in the order the server offers them. The first is what every session starts with. */
@Injectable({
  providedIn: 'root'
})
export class TabletopService {
  private readonly http = inject(HttpClient);
  private readonly theme = inject(ThemeService);

  readonly tabletops = signal<Tabletop[]>([]);

  /** They don't change, so once is enough. Without them the table is plain and you can't choose. */
  load(): Observable<Tabletop[]> {
    if (this.tabletops().length) return of(this.tabletops());
    return this.http.get<Tabletop[]>('/api/tabletops').pipe(
      tap(tabletops => this.tabletops.set(tabletops)),
      catchError(() => of([]))
    );
  }

  /** The one with this id, or the first when nobody chose one or it isn't offered any more. */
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
