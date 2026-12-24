import {inject, Injectable, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {catchError, EMPTY} from 'rxjs';
import {Deck} from '../../session/models/session.model';

@Injectable({
  providedIn: 'root'
})
export class DeckService {
  private readonly http = inject(HttpClient);

  readonly decks = signal<Deck[]>([]);

  load(): void {
    if (this.decks().length) return;
    this.http.get<Deck[]>('/api/decks').pipe(catchError(() => EMPTY)).subscribe(decks => this.decks.set(decks));
  }
}
