import {computed, DestroyRef, inject, Injectable, signal} from '@angular/core';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {Router} from '@angular/router';
import {catchError, EMPTY, filter, forkJoin, Observable, retry, Subject, Subscription, switchMap, throwIfEmpty, timeout, timer} from 'rxjs';
import {environment} from '../../../../environments/environment';
import {Retry} from '../../../websocket/services/retry';
import {WebSocketConnection} from '../../../websocket/services/websocket-connection';
import {CardBackService} from '../../card-backs/services/card-back.service';
import {DebugService} from '../../debug/services/debug.service';
import {TabletopService} from '../../tabletops/services/tabletop.service';
import {
  AutoJoin,
  Emoji,
  Estimation,
  LobbyInfo,
  SentEvent,
  Session,
  SessionWebSocketCommands,
  TimerDuration,
  Trick,
  UserRole
} from '../models/session.model';
import {seatOf} from '../models/votes';
import {applyEvent, withUser} from './lobby-events';

type Phase = 'loading' | 'unreachable' | 'choosing' | 'joining' | 'join-failed' | 'in' | 'out';

@Injectable()
export class SessionStore {

  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly debugService = inject(DebugService);
  private readonly cardBackService = inject(CardBackService);
  private readonly tabletopService = inject(TabletopService);

  readonly lobby = signal<LobbyInfo | null>(null);
  readonly estimations = signal<Estimation[]>([]);

  private readonly chosenCardBack = signal(localStorage.getItem('cardBack'));
  readonly cardBack = computed(() => this.lobby()?.users.find(user => user.self)?.cardBack ?? this.cardBackService.find(this.chosenCardBack())?.id ?? null);

  private readonly phase = signal<Phase>('loading');
  readonly unreachable = computed(() => this.phase() === 'unreachable');
  readonly ready = computed(() => this.phase() !== 'loading' && !this.unreachable());
  readonly joined = computed(() => this.phase() === 'in' || this.phase() === 'out');
  readonly disconnected = computed(() => this.phase() === 'out');
  readonly joining = computed(() => this.phase() === 'joining');
  readonly joinFailed = computed(() => this.phase() === 'join-failed');

  readonly retry = new Retry(() => this.ready() ? this.connect() : this.load());

  private readonly connection = new WebSocketConnection<SessionWebSocketCommands, SentEvent>({
    event: event => this.receive(event),
    lost: silent => this.lost(silent)
  });
  private readonly historyChanged = new Subject<Observable<Estimation[]>>();
  private loading: Subscription | undefined;
  private sessionId = '';
  private chosen: { username: string; role: UserRole } = {username: '', role: 'OBSERVER'};

  constructor() {
    const history = this.historyChanged.pipe(
      switchMap(history => history.pipe(retry({count: 6, delay: (_, attempt) => timer(50 * 2 ** attempt)}), catchError(() => EMPTY)))
    ).subscribe(estimations => this.estimations.set(estimations));

    const back = () => this.back();
    const seen = () => {
      if (document.visibilityState === 'visible') this.back();
    };
    window.addEventListener('online', back);
    document.addEventListener('visibilitychange', seen);

    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('online', back);
      document.removeEventListener('visibilitychange', seen);
      history.unsubscribe();
      this.leave();
    });
  }

  initialize(sessionId: string): void {
    this.leave();
    this.sessionId = sessionId;
    this.phase.set('loading');
    this.lobby.set(null);
    this.estimations.set([]);
    this.load();
  }

  join(username: string, role: UserRole): void {
    if (this.phase() !== 'choosing' && !this.joinFailed()) return;
    this.chosen = {username: username.trim(), role};
    if (this.chosen.username) localStorage.setItem('username', this.chosen.username);
    this.phase.set('joining');
    this.connect();
  }

  reconnect(): void {
    this.retry.now(true);
  }

  // Commands
  startEstimation(): void {
    this.send({type: 'StartEstimationCommand'});
  }

  revealEstimation(): void {
    this.send({type: 'CompleteEstimationCommand'});
  }

  setEstimate(estimate: string, trick: Trick): void {
    this.send({type: 'SetEstimateCommand', estimate, trick});
  }

  clearEstimate(): void {
    this.send({type: 'ClearEstimateCommand'});
  }

  sendReaction(emoji: Emoji): void {
    this.send({type: 'SetReactionCommand', emoji});
  }

  setUserRole(role: UserRole): void {
    this.chosen = {...this.chosen, role};
    this.send({type: 'SetUserRoleCommand', role});
  }

  setUsername(username: string): void {
    this.send({type: 'SetUsernameCommand', username});
  }

  setCardBack(cardBack: string): void {
    localStorage.setItem('cardBack', cardBack);
    this.chosenCardBack.set(cardBack);
    if (this.joined()) this.send({type: 'SetCardBackCommand', cardBack});
  }

  setDeck(name: string): void {
    this.send({type: 'SetDeckCommand', name});
  }

  setTabletop(tabletop: string): void {
    this.send({type: 'SetTabletopCommand', tabletop});
  }

  setRandomTabletop(): void {
    this.send({type: 'SetRandomTabletopCommand'});
  }

  setAutoReveal(enabled: boolean): void {
    this.send({type: 'SetAutoRevealCommand', enabled});
  }

  setAutoJoin(autoJoin: AutoJoin): void {
    this.send({type: 'SetAutoJoinCommand', autoJoin});
  }

  setTimerDuration(timerDuration: TimerDuration): void {
    this.send({type: 'SetTimerDurationCommand', timerDuration});
  }

  setReactionsEnabled(enabled: boolean): void {
    this.send({type: 'SetReactionsEnabledCommand', enabled});
  }

  setTrickThrows(enabled: boolean): void {
    this.send({type: 'SetTrickThrowsCommand', enabled});
  }

  private send(command: SessionWebSocketCommands): void {
    if (this.connection.send(command)) this.debugService.logSent(this.sessionId, command);
  }

  private load(): void {
    this.loading?.unsubscribe();
    this.loading = forkJoin([
      this.http.get<Session>(`/api/sessions/${encodeURIComponent(this.sessionId)}`),
      this.fetchHistory(),
      this.cardBackService.load(),
      this.tabletopService.load()
    ]).pipe(timeout(10_000)).subscribe({
      next: ([, estimations]) => {
        this.retry.stop();
        this.estimations.set(estimations);
        this.phase.set('choosing');
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 404) {
          this.router.navigateByUrl('/', {replaceUrl: true});
          return;
        }
        this.phase.set('unreachable');
        this.retry.failed();
      }
    });
  }

  private fetchHistory() {
    return this.http.get<Estimation[]>(`/api/sessions/${encodeURIComponent(this.sessionId)}/estimations`);
  }

  private fetchHistoryWith(estimationId: string) {
    return this.fetchHistory().pipe(
      filter(estimations => estimations.some(estimation => estimation.estimationId === estimationId)),
      throwIfEmpty()
    );
  }

  private connect(): void {
    const username = this.lobby()?.users.find(user => user.self)?.username || this.chosen.username;
    const cardBack = this.chosenCardBack();
    const query = new URLSearchParams({...(username && {username}), ...(cardBack && {cardBack})});
    this.connection.open(`${environment.webSocketBaseUrl}/ws/lobby/${encodeURIComponent(this.sessionId)}?${query}`);
  }

  private receive({event}: SentEvent): void {
    this.debugService.logReceived(this.sessionId, event);
    if (event.type === 'LobbyInfoSetEvent') {
      this.enter(event);
    } else {
      this.lobby.update(lobby => lobby && applyEvent(lobby, event));
    }
    if (event.type === 'LobbyInfoSetEvent') this.historyChanged.next(this.fetchHistory());
    if (event.type === 'EstimationCompletedEvent') this.historyChanged.next(this.fetchHistoryWith(event.estimationId));
  }

  private enter(lobby: LobbyInfo): void {
    const self = lobby.users.find(user => user.self);
    if (self) {
      lobby = withUser(lobby, self.userId, {seat: seatOf(this.chosen.role)});
      this.setUserRole(this.chosen.role);
    }
    this.retry.stop();
    this.lobby.set(lobby);
    this.phase.set('in');
  }

  private lost(silent: boolean): void {
    const phase = this.phase();
    if (phase === 'joining') {
      this.phase.set('join-failed');
      return;
    }
    this.phase.set('out');
    if (phase === 'in' && silent) {
      this.retry.now();
    } else {
      this.retry.failed();
    }
  }

  private back(): void {
    if (this.disconnected() || this.unreachable()) {
      this.retry.soon();
    } else {
      this.connection.doubt();
    }
  }

  private leave(): void {
    this.loading?.unsubscribe();
    this.retry.stop();
    this.connection.close();
  }
}
