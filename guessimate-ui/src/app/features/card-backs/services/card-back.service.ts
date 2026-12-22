import {inject, Injectable, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {catchError, Observable, of, tap} from 'rxjs';
import {cardBackDrawing} from '../../../shared/ui/card-back.directive';
import {CardBack} from '../../session/models/session.model';

/** The backs there are to choose from, in the order the server offers them. The first is what everyone starts with. */
@Injectable({
  providedIn: 'root'
})
export class CardBackService {
  private readonly http = inject(HttpClient);
  /** Kept, so the browser keeps the drawings too. */
  private readonly drawings = new Map<string, HTMLImageElement>();

  readonly cardBacks = signal<CardBack[]>([]);

  /** They don't change, so once is enough. Without them you just can't choose. */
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

  /** What you chose before may not be offered any more. */
  find(id: string | null): CardBack | undefined {
    return this.cardBacks().find(cardBack => cardBack.id === id);
  }

  /** The one everyone starts with, whether or not it's been chosen. */
  isDefault(id: string | null): boolean {
    return !id || id === this.cardBacks()[0]?.id;
  }

  /** Ahead of time, so a card never flies in with the wrong back. */
  private fetchDrawing(id: string): void {
    if (this.drawings.has(id)) return;
    const image = new Image();
    image.src = cardBackDrawing(id);
    this.drawings.set(id, image);
  }
}
