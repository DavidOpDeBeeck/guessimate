import {inject, Injectable, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {catchError, Observable, of, tap, timeout} from 'rxjs';
import {ThemeService} from '../../../core/services/theme.service';
import {Tabletop} from '../../session/models/session.model';

export type TabletopLook = {
  drawing: string;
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

  lookOf({id, alwaysDark}: Tabletop): TabletopLook {
    const dark = alwaysDark || this.theme.dark();
    return {
      drawing: `/api/tabletops/${encodeURIComponent(id)}/${dark ? 'dark' : 'light'}.svg`,
      dark,
      ink: id === this.tabletops()[0]?.id ? null : alwaysDark ? 'deep' : dark ? null : 'day',
    };
  }
}
