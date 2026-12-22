import {inject, Injectable, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {catchError, Observable, of, tap} from 'rxjs';
import {ThemeService} from '../../../core/services/theme.service';
import {Tabletop} from '../../session/models/session.model';

/** How a table looks for you, by day or by night. */
export type TabletopLook = {
  id: string;
  drawing: string;
  /** The address of what belongs to that drawing. */
  part: (name: string) => string;
  /** The drawing of the place for a card, if it has one. */
  place: string | null;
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

  lookOf({id, alwaysDark, places}: Tabletop): TabletopLook {
    const dark = alwaysDark || this.theme.dark();
    const drawing = `/api/tabletops/${encodeURIComponent(id)}/${dark ? 'dark' : 'light'}`;
    const part = (name: string) => `${drawing}-${name}.svg`;
    return {
      id,
      drawing: `${drawing}.svg`,
      part,
      place: places ? part('place') : null,
      dark,
      ink: id === this.tabletops()[0]?.id ? null : alwaysDark ? 'deep' : dark ? null : 'day',
    };
  }
}
