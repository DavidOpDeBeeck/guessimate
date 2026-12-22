import {computed, inject, Injectable, signal} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {HttpClient} from '@angular/common/http';
import {catchError, EMPTY, exhaustMap, filter, map, timeout, timer} from 'rxjs';
import {LobbyMetrics} from '../models/lobby-metrics.model';
import {count, plural} from '../models/numbers';

const EVERY = 4000;
const TOO_LONG = 10_000;
/** Only a wait this long is worth mentioning. */
const SLOW = 400;

/** The numbers of the whole app, asked again every few seconds, and what there is to say about them. */
@Injectable()
export class MetricsStore {
  private readonly http = inject(HttpClient);

  readonly metrics = signal<LobbyMetrics | null>(null);
  private readonly failures = signal(0);
  private readonly slow = toSignal(timer(SLOW).pipe(map(() => true)), {initialValue: false});

  readonly headline = computed(() => {
    const metrics = this.metrics();
    if (!metrics) {
      return this.failures() ? 'The numbers aren’t coming in' : this.slow() ? 'Counting the cards' : '';
    }
    switch (metrics.activeLobbies) {
      case 0:
        return 'Nobody’s playing right now';
      case 1:
        return 'One table is playing';
      default:
        return `${count(metrics.activeLobbies)} tables are playing`;
    }
  });

  readonly line = computed(() => {
    const metrics = this.metrics();
    if (!metrics) return this.failures() ? 'Trying again soon' : '';
    // One that's missed is soon made up for
    if (this.failures() > 1) return 'These numbers are a little old, trying again soon';
    const {activeLobbies, choosingLobbies, connectedUsers} = metrics;
    if (!activeLobbies) return '';
    const people = `${count(connectedUsers)} ${plural(connectedUsers, 'person', 'people')}`;
    if (!choosingLobbies) return people;
    const where = activeLobbies === 1 ? '' : ` at ${choosingLobbies === activeLobbies ? 'all' : count(choosingLobbies)} of them`;
    return `${people}, picking cards${where}`;
  });

  constructor() {
    timer(0, EVERY).pipe(
      // Nobody's looking
      filter(() => !document.hidden || !this.metrics()),
      exhaustMap(() => this.http.get<LobbyMetrics>('/api/metrics').pipe(
        timeout(TOO_LONG),
        catchError(() => {
          this.failures.update(failures => failures + 1);
          return EMPTY;
        })
      )),
      takeUntilDestroyed()
    ).subscribe(metrics => {
      this.failures.set(0);
      this.metrics.set(metrics);
    });
  }
}
