import {computed, DestroyRef, inject, Injectable, signal} from '@angular/core';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {Router} from '@angular/router';
import {catchError, EMPTY, forkJoin, Subject, Subscription, switchMap, timeout} from 'rxjs';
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
  Session,
  SessionWebSocketCommands,
  SessionWebSocketEvents,
  TimerDuration,
  Trick,
  UserRole
} from '../models/session.model';
import {seatOf} from '../models/votes';
import {applyEvent, withUser} from './lobby-events';

/**
 * `loading`: fetching the session. `unreachable`: the server doesn't answer, so whether the session exists isn't known.
 * `choosing`: how you join. `joining`: the server hasn't let you in yet. `join-failed`: there was no connection, so you can choose again.
 * `in`: in the lobby. `out`: out of it because the connection dropped.
 */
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

  /** What you last chose, here or in another session. */
  private readonly chosenCardBack = signal(localStorage.getItem('cardBack'));
  /** The back of your cards. Null until you choose one. */
  readonly cardBack = computed(() => this.lobby()?.users.find(user => user.self)?.cardBack ?? this.cardBackService.find(this.chosenCardBack())?.id ?? null);

  private readonly phase = signal<Phase>('loading');
  /** The server can't be reached, so whether the session exists isn't known. */
  readonly unreachable = computed(() => this.phase() === 'unreachable');
  /** The session exists and its history is in. */
  readonly ready = computed(() => this.phase() !== 'loading' && !this.unreachable());
  /** You've said who you are, and you're in the lobby. */
  readonly joined = computed(() => this.phase() === 'in' || this.phase() === 'out');
  /** You were in the lobby and the connection dropped. */
  readonly disconnected = computed(() => this.phase() === 'out');
  /** You've chosen, and the server hasn't let you in yet. */
  readonly joining = computed(() => this.phase() === 'joining');
  /** The last time you chose, there was no connection. */
  readonly joinFailed = computed(() => this.phase() === 'join-failed');

  /** The tries to get the session, or to get back into the lobby. */
  readonly retry = new Retry(() => this.ready() ? this.connect() : this.load());

  private readonly connection = new WebSocketConnection<SessionWebSocketCommands, SessionWebSocketEvents>({
    event: event => this.receive(event),
    lost: silent => this.lost(silent)
  });
  private readonly historyChanged = new Subject<void>();
  private loading: Subscription | undefined;
  private sessionId = '';
  private chosen: { username: string; role: UserRole } = {username: '', role: 'OBSERVER'};

  constructor() {
    const history = this.historyChanged.pipe(
      switchMap(() => this.fetchHistory().pipe(catchError(() => EMPTY)))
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

  /** Only now do the others see you. Without a name the server picks an animal. */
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
    this.send({type: 'SetUserRoleCommand', role});
  }

  setUsername(username: string): void {
    this.send({type: 'SetUsernameCommand', username});
  }

  /** Also before you join: then you come in with it. */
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

  /** With the name and card you have now, which may not be the ones you joined with. */
  private connect(): void {
    const username = this.lobby()?.users.find(user => user.self)?.username || this.chosen.username;
    const cardBack = this.chosenCardBack();
    const query = new URLSearchParams({...(username && {username}), ...(cardBack && {cardBack})});
    this.connection.open(`${environment.webSocketBaseUrl}/ws/lobby/${encodeURIComponent(this.sessionId)}?${query}`);
  }

  private receive(event: SessionWebSocketEvents): void {
    this.debugService.logReceived(this.sessionId, event);
    if (event.type === 'LobbyInfoSetEvent') {
      this.enter(event);
    } else {
      this.lobby.update(lobby => lobby && applyEvent(lobby, event));
    }
    // The lobby may also come with a round that ended before you were in it
    if (event.type === 'LobbyInfoSetEvent' || event.type === 'EstimationCompletedEvent') {
      this.historyChanged.next();
    }
  }

  private enter(lobby: LobbyInfo): void {
    const self = lobby.users.find(user => user.self);
    if (this.phase() === 'joining' && self) {
      // The table may have given you a role by itself, but what you chose wins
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
    // It has been gone for a while already, such as after the laptop slept: no countdown before the first try
    if (phase === 'in' && silent) {
      this.retry.now();
    } else {
      this.retry.failed();
    }
  }

  /** Back online, or back on this tab, maybe after the laptop slept. */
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
