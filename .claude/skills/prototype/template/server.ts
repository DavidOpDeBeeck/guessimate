// The server, invented and in the browser: it answers the app as the real one does, and a scene can make the others do things.
import {HttpInterceptorFn, HttpResponse} from '@angular/common/http';
import {delay, of} from 'rxjs';
import {Actor, CardBack, Deck, Estimation, LobbyInfo, SentEvent, SessionWebSocketCommands, SessionWebSocketEvents, RoundTimer, Tabletop, Trick, UserInfo} from '../app/features/session/models/session.model';
import {NO_REACTION, NOT_VOTED, voteOf} from '../app/features/session/models/votes';
import {applyEvent} from '../app/features/session/services/lobby-events';
import {Person, Scene} from './types';

const YOU = 'you';
const SERVER: Actor = {type: 'SERVER'};
/** From everyone being in until the cards turn over. */
const PAUSE = 1000;
const SECONDS = {DISABLED: 0, FIVE_SECONDS: 5, TEN_SECONDS: 10, THIRTY_SECONDS: 30};
const DECKS: Deck[] = [
  {name: 'Modified Fibonacci', cards: ['0', '0.5', '1', '2', '3', '5', '8', '13']},
  {name: 'Fibonacci', cards: ['0', '1', '2', '3', '5', '8', '13', '21']},
  {name: 'Powers of 2', cards: ['0', '1', '2', '4', '8', '16', '32', '64']},
  {name: 'T-shirt', cards: ['XS', 'S', 'M', 'L', 'XL', 'XXL']},
  {name: 'Sequential', cards: ['1', '2', '3', '4', '5', '6', '7', '8']},
  {name: 'Risk Level', cards: ['L', 'M', 'H']},
];

/** The backs and tables this branch has, from the drawings that proxy.conf.mjs serves. */
let offered: { cardBacks: CardBack[]; tabletops: Tabletop[] };
export async function loadOffered() {
  const get = (path: string) => fetch(path).then(response => response.json());
  const [cardBacks, tabletops] = await Promise.all([get('/api/card-backs'), get('/api/tabletops')]);
  offered = {cardBacks, tabletops};
}

let current: InventedServer;
export const setServer = (server: InventedServer) => current = server;

/** Instead of asking the server over HTTP. */
export const invented: HttpInterceptorFn = request => {
  const {pathname} = new URL(request.url, location.origin);
  const answers: Record<string, unknown> = {
    '/api/decks': DECKS,
    '/api/card-backs': offered.cardBacks,
    '/api/tabletops': offered.tabletops,
    '/api/metrics': {activeLobbies: 3, connectedUsers: 14, completedEstimations: 256, choosingLobbies: 2, newLobbiesPerWeek: [4, 6, 3, 7, 9, 8, 11, 12]},
  };
  const body = answers[pathname] ?? (pathname.endsWith('/estimations') ? current.history : {sessionId: 'table'});
  const answer = of(new HttpResponse({body}));
  return current.scene.slowness ? answer.pipe(delay(current.scene.slowness)) : answer;
};

/** Instead of the connection to the lobby. */
export class InventedSocket {
  readyState = 0;
  onmessage: ((message: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;

  constructor(url: string) {
    current.connect(this, new URL(url).searchParams.get('username') || 'Quiet Otter');
  }

  send(data: string) {
    current.receive(JSON.parse(data));
  }

  close() {
    this.readyState = 3;
  }
}

export class InventedServer {
  lobby: LobbyInfo;
  history: Estimation[];
  private socket?: InventedSocket;
  private stopped = false;
  private away = false;
  private timer = 0;
  private actor: Actor = SERVER;

  constructor(readonly scene: Scene) {
    this.history = (scene.history ?? []).map(votes => this.estimation(votes));
    const users = [
      ...(scene.joined === false ? [] : [user({name: 'Robin', ...scene.you}, true)]),
      ...(scene.people ?? []).map(person => user(person)),
    ];
    this.lobby = {
      sessionId: 'table',
      configuration: {deck: DECKS[0]!, tabletop: {type: 'ONE', id: offered.tabletops[0]?.id ?? 'plain'}, autoReveal: true, autoJoin: 'DISABLED', timerDuration: 'DISABLED', reactionsEnabled: true, trickThrows: true, ...scene.configuration},
      round: {type: 'VOTING', timer: {type: 'OFF'}, countdown: {type: 'NOT_STARTED'}},
      users,
    };
    if (scene.revealed) this.complete();
  }

  // What a scene can do

  /** On the clock of the pane. A scene that's being replayed stops here. */
  wait(ms: number) {
    return new Promise<void>(resolve => setTimeout(() => this.stopped || resolve(), ms));
  }

  throws(name: string, card: string, trick: Trick = 'GLIDE') {
    this.as(idOf(name), () => {
      this.say({type: 'EstimateSetEvent', userId: idOf(name), estimate: card, trick});
      this.count(true);
    });
  }

  takesBack(name: string) {
    this.as(idOf(name), () => {
      this.clear(idOf(name));
      this.count();
    });
  }

  comes(person: Person) {
    const {userId, username, cardBack} = user(person);
    this.as(userId, () => {
      this.say({type: 'UserConnectedEvent', userId, username, cardBack});
      this.say({type: 'UserRoleSetEvent', userId, role: person.watches ? 'OBSERVER' : 'ESTIMATOR'});
      this.count();
    });
  }

  leaves(name: string) {
    this.as(idOf(name), () => {
      this.say({type: 'UserDisconnectedEvent', userId: idOf(name)});
      this.count();
    });
  }

  reveal() {
    this.complete();
  }

  newRound() {
    this.lobby.users.forEach(({userId}) => this.clear(userId));
    this.lobby.users.filter(user => user.reaction.type === 'GIVEN').forEach(({userId}) => this.say({type: 'ReactionClearedEvent', userId}));
    if (this.lobby.configuration.tabletop.type === 'RANDOM') this.layAnotherTable();
    this.startClock('EstimationStartedEvent');
  }

  private layAnotherTable() {
    const others = offered.tabletops.filter(({id}) => id !== this.lobby.configuration.tabletop.id);
    this.say({type: 'RandomTabletopSetEvent', tabletop: others[Math.floor(Math.random() * others.length)]!.id});
  }

  /** The connection drops, and for this long it can't be made again. */
  drop(ms = 60_000) {
    this.away = true;
    this.socket?.close();
    this.socket?.onclose?.();
    setTimeout(() => this.away = false, ms);
  }

  /** You press the button or link with this name, as a screen reader says it: `tap('Throw 5')`, `tap('Settings')`. */
  tap(name: string) {
    const named = [...document.querySelectorAll<HTMLElement>('button, a, [role=button], [role=radio], [role=switch]')].filter(element => !element.closest('[inert]'));
    const names = (element: HTMLElement) => [element.getAttribute('aria-label'), element.title, element.innerText].map(text => text?.trim() ?? '');
    const found = named.find(element => names(element).includes(name)) ?? named.find(element => names(element).some(text => text.startsWith(name)));
    if (!found) throw new Error(`Nothing to tap is called "${name}". There is: ${named.map(element => names(element).find(Boolean)).join(' · ')}`);
    found.click();
  }

  /** Any other event of the lobby. */
  say(event: SessionWebSocketEvents) {
    if (this.stopped) return;
    this.lobby = applyEvent(this.lobby, event);
    const message: SentEvent = {by: this.actor, event};
    this.socket?.onmessage?.({data: JSON.stringify(message)});
  }

  private as(userId: string, act: () => void) {
    this.actor = {type: 'PERSON', userId};
    act();
    this.actor = SERVER;
  }

  // What the app asks

  connect(socket: InventedSocket, username: string) {
    queueMicrotask(() => {
      if (this.away) {
        socket.close();
        socket.onclose?.();
        return;
      }
      this.socket = socket;
      socket.readyState = 1;
      if (!this.lobby.users.some(user => user.self)) this.lobby.users.push({...user({name: username}, true), seat: {type: 'UNDECIDED'}});
      this.as(YOU, () => this.say({type: 'LobbyInfoSetEvent', ...this.lobby}));
    });
  }

  receive(command: SessionWebSocketCommands) {
    this.as(YOU, () => this.handle(command));
  }

  private handle(command: SessionWebSocketCommands) {
    const {configuration, users} = this.lobby;
    switch (command.type) {
      case 'SetEstimateCommand':
        if (this.lobby.round.type === 'REVEALED') return;
        this.say({type: 'EstimateSetEvent', userId: YOU, estimate: command.estimate, trick: command.trick});
        return this.count(true);
      case 'ClearEstimateCommand':
        this.clear(YOU);
        return this.count();
      case 'StartEstimationCommand':
        return this.newRound();
      case 'CompleteEstimationCommand':
        return this.complete();
      case 'SetUserRoleCommand':
        if (command.role === 'OBSERVER') this.clear(YOU);
        this.say({type: 'UserRoleSetEvent', userId: YOU, role: command.role});
        return this.count();
      case 'SetUsernameCommand':
        return this.say({type: 'UsernameSetEvent', userId: YOU, username: command.username});
      case 'SetCardBackCommand':
        return this.say({type: 'CardBackSetEvent', userId: YOU, cardBack: command.cardBack});
      case 'SetReactionCommand':
        return this.say(users.some(({self, reaction}) => self && reaction.type === 'GIVEN' && reaction.emoji === command.emoji)
          ? {type: 'ReactionClearedEvent', userId: YOU}
          : {type: 'ReactionSetEvent', userId: YOU, emoji: command.emoji});
      case 'SetDeckCommand':
        users.forEach(({userId}) => this.clear(userId));
        this.say({type: 'DeckSetEvent', deck: DECKS.find(deck => deck.name === command.name) ?? configuration.deck});
        return this.count();
      case 'SetTabletopCommand':
        return this.say({type: 'TabletopSetEvent', tabletop: command.tabletop});
      case 'SetRandomTabletopCommand':
        return configuration.tabletop.type === 'RANDOM' ? undefined : this.layAnotherTable();
      case 'SetAutoRevealCommand':
        this.say({type: command.enabled ? 'AutoRevealEnabledEvent' : 'AutoRevealDisabledEvent', autoReveal: command.enabled});
        return this.count();
      case 'SetAutoJoinCommand':
        return this.say({type: 'AutoJoinUpdatedEvent', autoJoin: command.autoJoin});
      case 'SetTimerDurationCommand':
        this.say({type: 'TimerDurationSetEvent', timerDuration: command.timerDuration});
        return this.lobby.round.type === 'VOTING' ? this.startClock('RoundTimerSetEvent') : undefined;
      case 'SetReactionsEnabledCommand':
        return this.say({type: command.enabled ? 'ReactionsEnabledEvent' : 'ReactionsDisabledEvent'});
      case 'SetTrickThrowsCommand':
        return this.say({type: command.enabled ? 'TrickThrowsEnabledEvent' : 'TrickThrowsDisabledEvent'});
    }
  }

  /** The pane plays something else. */
  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  // A round

  private clear(userId: string) {
    if (this.lobby.users.some(user => user.userId === userId && voteOf(user).type === 'VOTED')) this.say({type: 'EstimateClearedEvent', userId});
  }

  /** Whether everyone's in. A card thrown again starts the countdown afresh. */
  private count(again = false) {
    const {round, configuration, users} = this.lobby;
    if (round.type === 'REVEALED') return;
    const players = users.filter(user => user.seat.type === 'PLAYING');
    const allIn = configuration.autoReveal && players.length > 0 && players.every(user => voteOf(user).type === 'VOTED');
    const counting = round.countdown.type === 'RUNNING';
    if (counting && !allIn) {
      this.say({type: 'RevealCancelledEvent'});
      this.follow(round.timer);
    } else if (allIn && (!counting || again)) {
      const at = new Date(Date.now() + PAUSE).toISOString();
      this.say({type: 'RevealScheduledEvent', revealAt: at});
      this.endAt(at);
    }
  }

  private startClock(type: 'EstimationStartedEvent' | 'RoundTimerSetEvent') {
    const seconds = SECONDS[this.lobby.configuration.timerDuration];
    const timer: RoundTimer = seconds ? {type: 'RUNNING', expiresAt: new Date(Date.now() + seconds * 1000).toISOString()} : {type: 'OFF'};
    this.say({type, timer});
    this.follow(timer);
  }

  private follow(timer: RoundTimer) {
    clearTimeout(this.timer);
    if (timer.type === 'RUNNING') this.endAt(timer.expiresAt);
  }

  private endAt(at: string) {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.complete();
      // Nobody voted in time: the round stays open without a clock
      if (this.lobby.round.type === 'VOTING') this.say({type: 'RoundTimerSetEvent', timer: {type: 'OFF'}});
    }, Math.max(0, Date.parse(at) - Date.now()));
  }

  private complete() {
    const players = this.lobby.users.flatMap(({userId, username, cardBack, seat}) => seat.type === 'PLAYING' ? [{userId, username, cardBack, vote: seat.vote}] : []);
    const votes = players.flatMap(({vote}) => vote.type === 'VOTED' ? vote.estimate : []);
    if (this.lobby.round.type === 'REVEALED' || !votes.length) return;
    clearTimeout(this.timer);
    const estimation = this.estimation(votes);
    this.history = [estimation, ...this.history];
    this.say({type: 'EstimationCompletedEvent', estimationId: estimation.estimationId, players});
  }

  private rounds = 0;

  private estimation(votes: string[]): Estimation {
    const votesByEstimate: Record<string, number> = {};
    votes.forEach(vote => votesByEstimate[vote] = (votesByEstimate[vote] ?? 0) + 1);
    const values = Object.keys(votesByEstimate).length;
    return {
      estimationId: `round-${this.rounds++}`,
      timestamp: new Date(Date.now()).toISOString(),
      estimates: this.lobby?.configuration.deck.cards ?? DECKS[0]!.cards,
      insights: votes.length === 1 ? ['SOLO_VOTE'] : values === 1 ? ['CONSENSUS'] : values === votes.length ? ['ALL_UNIQUE'] : [],
      amountOfParticipants: votes.length,
      votesByEstimate,
    };
  }
}

const idOf = (name: string) => name === 'You' ? YOU : name;

const user = ({name, watches, card, trick, cardBack}: Person, self = false): UserInfo => ({
  userId: self ? YOU : name,
  username: name,
  cardBack: cardBack ?? offered.cardBacks[0]?.id ?? 'classic',
  seat: watches ? {type: 'WATCHING'} : {type: 'PLAYING', vote: card ? {type: 'VOTED', estimate: card, trick} : NOT_VOTED},
  reaction: NO_REACTION,
  self,
});
