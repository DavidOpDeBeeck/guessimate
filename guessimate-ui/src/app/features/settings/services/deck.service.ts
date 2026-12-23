import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {toSignal} from '@angular/core/rxjs-interop';
import {catchError, of} from 'rxjs';
import {Deck} from '../../session/models/session.model';

@Injectable({
  providedIn: 'root'
})
export class DeckService {
  readonly decks = toSignal(
    inject(HttpClient).get<Deck[]>('/api/decks').pipe(catchError(() => of([]))),
    {initialValue: []}
  );
}
