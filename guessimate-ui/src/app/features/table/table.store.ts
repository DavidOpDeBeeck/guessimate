import {computed, effect, inject, Injectable, linkedSignal, signal} from '@angular/core';
import {rank} from '../../shared/estimation/outcome';
import {LobbyInfo, TimerDuration, Trick, UserInfo} from '../session/models/session.model';
import {SessionStore} from '../session/services/session.store';

/** Someone with a seat, and the card in front of them. */
export type Player = { userId: string; username: string; self: boolean; cardBack: string | null; card: string | null };
/** Without a player it's only known that someone voted this. */
export type PileCard = { id: string; player: Player | null };
export type Pile = { card: string; cards: PileCard[] };

/** The cards as they were at the reveal. `seen`: you were there when it happened. */
type RevealedRound = { estimationId: string; seen: boolean; deck: string[]; players: Player[] };

const SECONDS: Record<TimerDuration, number> = {DISABLED: 0, FIVE_SECONDS: 5, TEN_SECONDS: 10, THIRTY_SECONDS: 30};
/** How long a card lies on the table before the others turn over. */
const BEAT = 250;
/** From everyone being in until the server turns the cards over. */
const PAUSE = 3000;
/** Without an answer after this long, your vote didn't count. */
const PATIENCE = 5000;

/** The lobby as the table shows it: your card is where you threw it before the server says so, and the reveal waits for what's still in the air. */
@Injectable()
export class TableStore {
  private readonly session = inject(SessionStore);

  readonly lobby = computed(() => this.session.lobby()!);
  readonly deck = computed(() => this.lobby().configuration.deck.cards);
  readonly me = computed(() => this.lobby().users.find(user => user.self));
  /** Also when you have no role. */
  readonly iWatch = computed(() => this.me()?.role !== 'ESTIMATOR');
  readonly otherWatchers = computed(() => this.lobby().users.filter(user => !user.self && user.role !== 'ESTIMATOR'));

  readonly trickThrows = computed(() => this.lobby().configuration.trickThrows);

  /** The round has ended, but its last cards may still be in the air. */
  readonly completed = computed(() => this.lobby().status === 'ESTIMATION_COMPLETED');
  /** How many cards are flying or have only just landed. */
  private readonly moving = signal(0);
  readonly revealed = computed(() => this.completed() && !this.moving());

  /** The server clears the votes when the deck changes, and people leave or start watching. What was revealed stays as it was. */
  private readonly round = linkedSignal<LobbyInfo, RevealedRound | null>({
    source: this.lobby,
    computation: (lobby, previous) => {
      if (lobby.status !== 'ESTIMATION_COMPLETED') return null;
      if (previous?.value?.estimationId === lobby.previousEstimationId) return previous.value;
      const seen = previous?.source.status === 'ESTIMATING' && idOfSelf(previous.source) === idOfSelf(lobby);
      const players = lobby.users.filter(user => user.role === 'ESTIMATOR').map(toPlayer);
      return {
        estimationId: lobby.previousEstimationId,
        seen,
        deck: lobby.configuration.deck.cards,
        // Afterwards there's no telling who didn't vote and who sat down later
        players: seen ? players : players.filter(player => player.card)
      };
    }
  });
  readonly sawReveal = computed(() => !!this.round()?.seen);

  /** What you last asked the server for, until it answers: a card, or none. */
  private readonly asked = signal<{ card: string | null; late: boolean } | null>(null);
  private patience = 0;
  /** While your card flies, your seat stays as it was. */
  private readonly throwing = signal<{ seat: string | null; cards: number } | null>(null);
  readonly myCard = computed(() => {
    const throwing = this.throwing();
    if (throwing) return throwing.seat;
    const asked = this.asked();
    return asked ? asked.card : this.me()?.estimate ?? null;
  });

  /** You first, then everyone else in the order they joined. */
  readonly players = computed<Player[]>(() => {
    const round = this.revealed() ? this.round() : null;
    const players = round
      ? round.players.map(player => ({...player, username: this.nameOf(player)}))
      : this.lobby().users.filter(user => user.role === 'ESTIMATOR')
        .map(user => user.self ? {...toPlayer(user), card: this.myCard()} : toPlayer(user));
    return [...players.filter(player => player.self), ...players.filter(player => !player.self)];
  });
  /** Whoever has a card on the table, in the order they threw it. */
  readonly thrown = linkedSignal<Player[], Player[]>({
    source: () => this.players().filter(player => player.card),
    computation: (now, previous) => {
      const before = (previous?.value ?? []).map(player => player.userId);
      const place = ({userId}: Player) => before.includes(userId) ? before.indexOf(userId) : before.length;
      return [...now].sort((a, b) => place(a) - place(b));
    }
  });
  readonly votes = computed(() => this.players().filter(player => player.card).length);
  readonly votesRemaining = computed(() => this.players().length - this.votes());

  readonly canPlay = computed(() => !this.iWatch() && !this.revealed() && !this.session.disconnected());
  readonly canReveal = computed(() => this.votes() > 0 && !this.revealed() && !this.session.disconnected());

  /** The round as the server saved it. Comes in a moment after the reveal, and is all there is for who wasn't there. */
  readonly estimation = computed(() => {
    const id = this.revealed() ? this.lobby().previousEstimationId : null;
    return this.session.estimations().find(estimation => estimation.estimationId === id) ?? null;
  });

  /** The rounds played, the newest first. The one just played only once its cards are on the table. */
  readonly history = computed(() => {
    const secret = this.completed() && !this.revealed() ? this.lobby().previousEstimationId : null;
    return this.session.estimations().filter(estimation => estimation.estimationId !== secret);
  });

  /** The revealed cards by value, the most votes first. */
  readonly piles = computed<Pile[]>(() => {
    const round = this.revealed() ? this.round() : null;
    if (!round) return [];
    const estimation = this.estimation();
    const piles = new Map<string, PileCard[]>();
    const pileOf = (card: string) => piles.get(card) ?? piles.set(card, []).get(card)!;
    // Yours last, so it's on top
    const players = this.players();
    for (const player of [...players.filter(each => !each.self), ...players.filter(each => each.self)]) {
      if (player.card) pileOf(player.card).push({id: player.userId, player});
    }
    for (const {card, votes} of estimation ? rank(estimation) : []) {
      const cards = pileOf(card);
      const unknown = Array.from({length: Math.max(0, votes - cards.length)}, (_, i) => ({id: `${card}-${i}`, player: null}));
      cards.unshift(...unknown);
    }
    const order = estimation?.estimates ?? round.deck;
    return [...piles]
      .map(([card, cards]) => ({card, cards}))
      .sort((a, b) => b.cards.length - a.cards.length || order.indexOf(a.card) - order.indexOf(b.card));
  });

  readonly timerSeconds = computed(() => SECONDS[this.lobby().configuration.timerDuration]);
  /** When the round's time is up, by this browser's clock. That can be off from the server's, so you count from when you hear the round started. If you weren't there for that, there's only the server's time to go by. */
  private readonly timeUpAt = linkedSignal<{ at: string | null; seconds: number; away: boolean }, number | null>({
    source: () => ({at: this.lobby().timerExpiresAt, seconds: this.timerSeconds(), away: this.session.disconnected()}),
    computation: ({at, seconds}, previous) => {
      if (!at || !seconds) return null;
      if (previous?.source.at === at && previous.source.seconds === seconds) return previous.value;
      const total = seconds * 1000;
      const there = previous && !previous.source.away;
      return Date.now() + (there ? total : Math.min(total, Math.max(0, Date.parse(at) - Date.now())));
    }
  });
  /** When the round clock runs out, or null when none is running. */
  readonly expiresAt = computed(() => this.revealed() ? null : this.timeUpAt());
  /** Everyone's in: when the cards turn over by themselves, by this browser's clock. That can be off from the server's, so you count from when you hear of it. */
  private readonly countdown = linkedSignal<string | null, number | null>({
    source: () => this.completed() ? null : this.lobby().revealAt,
    computation: (at, previous) => {
      if (!at) return null;
      const left = previous ? PAUSE : Math.min(PAUSE, Math.max(0, Date.parse(at) - Date.now()));
      return Date.now() + left;
    }
  });
  /** You only see the countdown once your card lies on the pile, or it would run out on a pile that isn't there yet. */
  readonly revealsAt = computed(() => {
    const at = this.countdown();
    const throwing = this.throwing();
    return throwing && !throwing.seat ? null : at;
  });
  private readonly now = signal(Date.now());
  /** Until the cards turn over by themselves: because everyone's in, or else because the round clock runs out. */
  readonly secondsLeft = computed(() => {
    const revealsAt = this.revealsAt();
    if (revealsAt !== null) return Math.min(PAUSE / 1000, Math.max(1, Math.ceil((revealsAt - this.now()) / 1000)));
    const at = this.expiresAt();
    return at === null ? null : Math.min(this.timerSeconds(), Math.max(0, Math.ceil((at - this.now()) / 1000)));
  });

  /** Your vote or taking it back didn't count: the round ended first, or the card isn't in the deck any more. */
  readonly refused = computed(() => {
    const asked = this.asked();
    return asked && this.answer() === 'no' ? asked : null;
  });
  private readonly answer = computed(() => {
    const asked = this.asked();
    if (!asked) return null;
    if (this.completed()) return this.revealedCardOfMine() === asked.card ? 'yes' : 'no';
    if (this.iWatch() || this.session.disconnected() || asked.late) return 'no';
    if (asked.card && !this.deck().includes(asked.card)) return 'no';
    return (this.me()?.estimate ?? null) === asked.card ? 'yes' : null;
  });

  constructor() {
    // Keeps up with every change, or it wouldn't know whether you saw the reveal
    effect(() => void this.round());
    effect(() => {
      if (this.answer() === 'yes') this.settle();
    });
    effect(onCleanup => {
      if (this.expiresAt() === null && this.countdown() === null) return;
      const tick = () => this.now.set(Date.now());
      tick();
      const interval = setInterval(tick, 100);
      onCleanup(() => clearInterval(interval));
    });
  }

  /** Whether this card is your vote, as far as anyone can tell now. */
  isMyVote(card: string) {
    if (this.completed()) return this.revealedCardOfMine() === card;
    return (this.asked() ? this.asked()!.card : this.me()?.estimate) === card;
  }

  vote(card: string, trick: Trick) {
    this.ask(card);
    this.session.setEstimate(card, trick);
  }

  takeBack() {
    this.ask(null);
    this.session.clearEstimate();
  }

  /** The answer has been dealt with. */
  settle() {
    clearTimeout(this.patience);
    this.asked.set(null);
  }

  /** Your card leaves your hand. Follow it up with `landed` or `turnedBack`. */
  takeOff() {
    const seat = this.myCard();
    this.throwing.update(now => ({seat, cards: (now?.cards ?? 0) + 1}));
    this.moving.update(count => count + 1);
  }

  landed(card: string) {
    this.throwing.update(now => now && now.cards > 1 ? {seat: card, cards: now.cards - 1} : null);
    window.setTimeout(() => this.moving.update(count => count - 1), BEAT);
  }

  turnedBack() {
    this.throwing.update(now => now && now.cards > 1 ? {...now, cards: now.cards - 1} : null);
    this.moving.update(count => count - 1);
  }

  /** Someone else's card flies in. Call what it returns with how long that takes, and again if that changes. */
  arriving(): (duration: number) => void {
    this.moving.update(count => count + 1);
    let landing = 0;
    let landed = false;
    return duration => {
      // On a slow page a card can still be in the air when its time is up. It only counts once.
      if (landed) return;
      clearTimeout(landing);
      landing = window.setTimeout(() => {
        landed = true;
        this.moving.update(count => count - 1);
      }, duration + BEAT);
    };
  }

  switchRole() {
    this.session.setUserRole(this.iWatch() ? 'ESTIMATOR' : 'OBSERVER');
  }

  reveal() {
    this.session.revealEstimation();
  }

  startRound() {
    this.session.startEstimation();
  }

  private ask(card: string | null) {
    clearTimeout(this.patience);
    this.asked.set({card, late: false});
    this.patience = window.setTimeout(() => this.asked.update(asked => asked && {...asked, late: true}), PATIENCE);
  }

  private revealedCardOfMine() {
    return this.round()?.players.find(player => player.self)?.card ?? null;
  }

  private nameOf(player: Player) {
    return this.lobby().users.find(user => user.userId === player.userId)?.username ?? player.username;
  }
}

const idOfSelf = (lobby: LobbyInfo) => lobby.users.find(user => user.self)?.userId;

const toPlayer = (user: UserInfo): Player => ({userId: user.userId, username: user.username, self: user.self, cardBack: user.cardBack, card: user.estimate});
