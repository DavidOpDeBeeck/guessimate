import {inject, Injectable, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {catchError, Observable, of, tap} from 'rxjs';
import {cardBackDrawing} from '../../../shared/ui/card-back.directive';
import {CardBack} from '../../session/models/session.model';

@Injectable({
  providedIn: 'root'
})
export class CardBackService {
  private readonly http = inject(HttpClient);
  private readonly drawings = new Map<string, HTMLImageElement>();

  readonly cardBacks = signal<CardBack[]>([]);

  load(): Observable<CardBack[]> {
    if (this.cardBacks().length) return of(this.cardBacks());
    return this.http.get<CardBack[]>('/api/card-backs').pipe(
      tap(cardBacks => {
        this.cardBacks.set(cardBacks);
        cardBacks.forEach(cardBack => this.fetchDrawing(cardBack.id));
      }),
      catchError(() => of([]))
    );
  }

  find(id: string | null): CardBack | undefined {
    return this.cardBacks().find(cardBack => cardBack.id === id);
  }

  isDefault(id: string | null): boolean {
    return !id || id === this.cardBacks()[0]?.id;
  }

  private fetchDrawing(id: string): void {
    if (this.drawings.has(id)) return;
    const image = new Image();
    image.src = cardBackDrawing(id);
    this.drawings.set(id, image);
  }
}
