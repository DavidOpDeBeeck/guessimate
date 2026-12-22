import {computed, effect, inject, Injectable, linkedSignal, signal} from '@angular/core';
import {rank} from '../../shared/estimation/outcome';
import {LobbyInfo, Round, TimerDuration, Trick, UserInfo, Vote} from '../session/models/session.model';
import {isSameVote, isVoteFor, NOT_VOTED, voteOf} from '../session/models/votes';
import {SessionStore} from '../session/services/session.store';

/** Someone with a seat, and the card in front of them, if they've voted. */
export type Player = { userId: string; username: string; self: boolean; cardBack: string; vote: Vote };
/** Without a player it's only known that someone voted this. */
export type PileCard = { id: string; player: Player | null };
export type Pile = { card: string; cards: PileCard[] };

/** The round as this screen saw it: once it's revealed, the cards as they were then. `seen`: you were there when it happened. */
type SeenRound = { type: 'VOTING' } | { type: 'REVEALED'; estimationId: string; seen: boolean; deck: string[]; players: Player[] };
const VOTING: SeenRound = {type: 'VOTING'};

/** What you last asked the server for: your vote, or taking it back. `late`: it should have answered by now. */
type Question = { type: 'NONE' } | { type: 'ASKED'; vote: Vote; late: boolean };
/** What came of it. */
type Answer = 'NONE' | 'WAITING' | 'ACCEPTED' | 'REFUSED';

/** Your cards in the air: how many, and what's on your seat until they land. */
type Throwing = { type: 'NONE' } | { type: 'FLYING'; seat: Vote; cards: number };

/** What counts down, by this browser's clock. */
export type Clock = { type: 'STOPPED' } | { type: 'RUNNING'; until: number };
const STOPPED: Clock = {type: 'STOPPED'};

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
  /** Also when you haven't said yet. */
  readonly iWatch = computed(() => this.me()?.seat.type !== 'PLAYING');
  readonly otherWatchers = computed(() => this.lobby().users.filter(user => !user.self && user.seat.type !== 'PLAYING'));

  readonly trickThrows = computed(() => this.lobby().configuration.trickThrows);

  /** The round has ended, but its last cards may still be in the air. */
  readonly completed = computed(() => this.lobby().round.type === 'REVEALED');
  /** How many cards are flying or have only just landed. */
  readonly moving = signal(0);
  readonly revealed = computed(() => this.completed() && !this.moving());

  /** The server clears the votes when the deck changes, and people leave or start watching. What was revealed stays as it was. */
  private readonly round = linkedSignal<LobbyInfo, SeenRound>({
    source: this.lobby,
    computation: (lobby, previous) => {
      const {round} = lobby;
      if (round.type === 'VOTING') return VOTING;
      if (previous?.value.type === 'REVEALED' && previous.value.estimationId === round.estimationId) return previous.value;
      const seen = previous?.source.round.type === 'VOTING' && idOfSelf(previous.source) === idOfSelf(lobby);
      const players = playersIn(lobby);
      return {
        type: 'REVEALED',
        estimationId: round.estimationId,
        seen,
        deck: lobby.configuration.deck.cards,
        // Afterwards there's no telling who didn't vote and who sat down later
        players: seen ? players : players.filter(hasVoted)
      };
    }
  });
  /** What's revealed on this screen, so not while its last cards are in the air. */
  private readonly shownRound = computed<SeenRound>(() => this.revealed() ? this.round() : VOTING);
  readonly sawReveal = computed(() => {
    const round = this.round();
    return round.type === 'REVEALED' && round.seen;
  });

  private readonly question = signal<Question>({type: 'NONE'});
  private patience = 0;
  /** While your card flies, your seat stays as it was. */
  private readonly throwing = signal<Throwing>({type: 'NONE'});
  readonly myVote = computed<Vote>(() => {
    const throwing = this.throwing();
    return throwing.type === 'FLYING' ? throwing.seat : this.wantedVote();
  });

  /** You first, then everyone else in the order they joined. */
  readonly players = computed<Player[]>(() => {
    const round = this.shownRound();
    const players = round.type === 'REVEALED'
      ? round.players.map(player => ({...player, username: this.nameOf(player)}))
      : playersIn(this.lobby()).map(player => player.self ? {...player, vote: this.myVote()} : player);
    return [...players.filter(player => player.self), ...players.filter(player => !player.self)];
  });
  /** Whoever has a card on the table, in the order they threw it. */
  readonly thrown = linkedSignal<Player[], Player[]>({
    source: () => this.players().filter(hasVoted),
    computation: (now, previous) => {
      const before = (previous?.value ?? []).map(player => player.userId);
      const place = ({userId}: Player) => before.includes(userId) ? before.indexOf(userId) : before.length;
      return [...now].sort((a, b) => place(a) - place(b));
    }
  });
  readonly votes = computed(() => this.players().filter(hasVoted).length);
  readonly votesRemaining = computed(() => this.players().length - this.votes());

  readonly canPlay = computed(() => !this.iWatch() && !this.revealed() && !this.session.disconnected());
  readonly canReveal = computed(() => this.votes() > 0 && !this.revealed() && !this.session.disconnected());

  /** The round as the server saved it. Comes in a moment after the reveal, and is all there is for who wasn't there. */
  readonly estimation = computed(() => {
    const round = this.shownRound();
    if (round.type === 'VOTING') return undefined;
    return this.session.estimations().find(estimation => estimation.estimationId === round.estimationId);
  });

  /** The rounds played, the newest first. The one just played only once its cards are on the table. */
  readonly history = computed(() => {
    const {round} = this.lobby();
    if (round.type === 'VOTING' || this.revealed()) return this.session.estimations();
    return this.session.estimations().filter(estimation => estimation.estimationId !== round.estimationId);
  });

  /** The revealed cards by value, the most votes first. */
  readonly piles = computed<Pile[]>(() => {
    const round = this.shownRound();
    if (round.type === 'VOTING') return [];
    const estimation = this.estimation();
    const piles = new Map<string, PileCard[]>();
    const pileOf = (card: string) => piles.get(card) ?? piles.set(card, []).get(card)!;
    // Yours last, so it's on top
    const players = this.players();
    for (const player of [...players.filter(each => !each.self), ...players.filter(each => each.self)]) {
      if (player.vote.type === 'VOTED') pileOf(player.vote.estimate).push({id: player.userId, player});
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
  private readonly roundClock = linkedSignal<{ round: Round; seconds: number; away: boolean }, Clock>({
    source: () => ({round: this.lobby().round, seconds: this.timerSeconds(), away: this.session.disconnected()}),
    computation: ({round, seconds}, previous) => {
      // It goes on while the last cards are in the air
      if (round.type === 'REVEALED') return previous?.value ?? STOPPED;
      if (round.timer.type === 'OFF' || !seconds) return STOPPED;
      const at = round.timer.expiresAt;
      if (previous?.source.seconds === seconds && endOf(previous.source.round) === at) return previous.value;
      const total = seconds * 1000;
      const there = previous && !previous.source.away;
      return {type: 'RUNNING', until: Date.now() + (there ? total : Math.min(total, Math.max(0, Date.parse(at) - Date.now())))};
    }
  });
  /** Until the round's time is up. */
  readonly timeUp = computed(() => this.revealed() ? STOPPED : this.roundClock());
  /** Everyone's in: when the cards turn over by themselves, by this browser's clock. That can be off from the server's, so you count from when you hear of it. */
  private readonly countdown = linkedSignal<Round, Clock>({
    source: () => this.lobby().round,
    computation: (round, previous) => {
      if (round.type === 'REVEALED' || round.countdown.type === 'NOT_STARTED') return STOPPED;
      const at = round.countdown.revealAt;
      // Something else in the lobby changed
      if (previous && revealOf(previous.source) === at) return previous.value;
      const left = previous ? PAUSE : Math.min(PAUSE, Math.max(0, Date.parse(at) - Date.now()));
      return {type: 'RUNNING', until: Date.now() + left};
    }
  });
  /** You only see the countdown once your card lies on the pile, or it would run out on a pile that isn't there yet. */
  readonly reveal = computed(() => {
    const throwing = this.throwing();
    return throwing.type === 'FLYING' && throwing.seat.type === 'NOT_VOTED' ? STOPPED : this.countdown();
  });
  private readonly now = signal(Date.now());
  /** Until the cards turn over by themselves: because everyone's in, or else because the round clock runs out. Null when they don't. */
  readonly secondsLeft = computed(() => {
    const secondsOf = (until: number, most: number) => Math.min(most, Math.max(1, Math.ceil((until - this.now()) / 1000)));
    const reveal = this.reveal();
    if (reveal.type === 'RUNNING') return secondsOf(reveal.until, PAUSE / 1000);
    const timeUp = this.timeUp();
    return timeUp.type === 'RUNNING' ? secondsOf(timeUp.until, this.timerSeconds()) : null;
  });

  /** The vote that didn't count, if there is one: the round ended first, or the card isn't in the deck any more. The same goes for taking it back. */
  readonly refused = computed(() => {
    const question = this.question();
    return question.type === 'ASKED' && this.answer() === 'REFUSED' ? question.vote : undefined;
  });
  private readonly answer = computed<Answer>(() => {
    const question = this.question();
    if (question.type === 'NONE') return 'NONE';
    const {vote, late} = question;
    if (this.completed()) return isSameVote(this.savedVote(), vote) ? 'ACCEPTED' : 'REFUSED';
    if (this.iWatch() || this.session.disconnected() || late) return 'REFUSED';
    if (vote.type === 'VOTED' && !this.deck().includes(vote.estimate)) return 'REFUSED';
    return isSameVote(this.savedVote(), vote) ? 'ACCEPTED' : 'WAITING';
  });

  constructor() {
    // Keeps up with every change, or it wouldn't know whether you saw the reveal
    effect(() => void this.round());
    effect(() => {
      if (this.answer() === 'ACCEPTED') this.settle();
    });
    effect(onCleanup => {
      if (this.timeUp().type === 'STOPPED' && this.countdown().type === 'STOPPED') return;
      const tick = () => this.now.set(Date.now());
      tick();
      const interval = setInterval(tick, 100);
      onCleanup(() => clearInterval(interval));
    });
  }

  /** Whether this card is your vote, as far as anyone can tell now. */
  isMyVote(card: string) {
    return isVoteFor(this.completed() ? this.savedVote() : this.wantedVote(), card);
  }

  vote(card: string, trick: Trick) {
    this.ask({type: 'VOTED', estimate: card});
    this.session.setEstimate(card, trick);
  }

  takeBack() {
    this.ask(NOT_VOTED);
    this.session.clearEstimate();
  }

  /** The answer has been dealt with. */
  settle() {
    clearTimeout(this.patience);
    this.question.set({type: 'NONE'});
  }

  /** Your card leaves your hand. Follow it up with `landed` or `turnedBack`. */
  takeOff() {
    const seat = this.myVote();
    this.throwing.update(now => ({type: 'FLYING', seat, cards: cardsIn(now) + 1}));
    this.moving.update(count => count + 1);
  }

  landed(card: string) {
    this.throwing.update(now => cardsIn(now) > 1 ? {type: 'FLYING', seat: {type: 'VOTED', estimate: card}, cards: cardsIn(now) - 1} : {type: 'NONE'});
    window.setTimeout(() => this.moving.update(count => count - 1), BEAT);
  }

  turnedBack() {
    this.throwing.update(now => now.type === 'FLYING' && now.cards > 1 ? {...now, cards: now.cards - 1} : {type: 'NONE'});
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

  revealCards() {
    this.session.revealEstimation();
  }

  startRound() {
    this.session.startEstimation();
  }

  private ask(vote: Vote) {
    clearTimeout(this.patience);
    this.question.set({type: 'ASKED', vote, late: false});
    this.patience = window.setTimeout(() => this.question.update(question => question.type === 'ASKED' ? {...question, late: true} : question), PATIENCE);
  }

  /** The vote the server has of you. After the reveal: the one that counted. */
  private savedVote(): Vote {
    const round = this.round();
    if (round.type === 'REVEALED') return round.players.find(player => player.self)?.vote ?? NOT_VOTED;
    const me = this.me();
    return me ? voteOf(me) : NOT_VOTED;
  }

  /** The one you asked for, whether or not the server has it yet. */
  private wantedVote(): Vote {
    const question = this.question();
    if (question.type === 'ASKED') return question.vote;
    const me = this.me();
    return me ? voteOf(me) : NOT_VOTED;
  }

  private nameOf(player: Player) {
    return this.lobby().users.find(user => user.userId === player.userId)?.username ?? player.username;
  }
}

const idOfSelf = (lobby: LobbyInfo) => lobby.users.find(user => user.self)?.userId;

const playersIn = (lobby: LobbyInfo): Player[] => lobby.users.flatMap(({userId, username, self, cardBack, seat}: UserInfo) =>
  seat.type === 'PLAYING' ? [{userId, username, self, cardBack, vote: seat.vote}] : []);

export const hasVoted = (player: Player) => player.vote.type === 'VOTED';

const cardsIn = (throwing: Throwing) => throwing.type === 'FLYING' ? throwing.cards : 0;

/** When the server ends this round, if it has a timer. */
const endOf = (round: Round) => round.type === 'VOTING' && round.timer.type === 'RUNNING' ? round.timer.expiresAt : undefined;

/** When the server turns the cards over, if everyone's in. */
const revealOf = (round: Round) => round.type === 'VOTING' && round.countdown.type === 'RUNNING' ? round.countdown.revealAt : undefined;
