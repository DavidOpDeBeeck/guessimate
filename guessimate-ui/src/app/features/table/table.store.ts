import {computed, effect, inject, Injectable, linkedSignal, signal} from '@angular/core';
import {LobbyInfo, Round, RoundPlayer, TimerDuration, Trick, Vote} from '../session/models/session.model';
import {isSameVote, isVoteFor, NOT_VOTED} from '../session/models/votes';
import {SessionStore} from '../session/services/session.store';

export type Player = RoundPlayer & { self: boolean };
export type VotePile = { type: 'VOTES'; card: string; cards: Player[] };
export type Pile = VotePile | { type: 'NO_VOTE'; cards: Player[] };

type Watched = { type: 'VOTING' } | { type: 'REVEALED'; estimationId: string; seen: boolean; open: boolean; me: string | undefined };
const VOTING: Watched = {type: 'VOTING'};

type Question = { type: 'NONE' } | { type: 'ASKED'; vote: Vote; late: boolean };
type Answer = 'NONE' | 'WAITING' | 'ACCEPTED' | 'REFUSED';

type Throwing = { type: 'NONE' } | { type: 'FLYING'; seat: Vote; cards: number };

export type Clock = { type: 'STOPPED' } | { type: 'RUNNING'; until: number };
const STOPPED: Clock = {type: 'STOPPED'};

const SECONDS: Record<TimerDuration, number> = {DISABLED: 0, FIVE_SECONDS: 5, TEN_SECONDS: 10, THIRTY_SECONDS: 30};
const BEAT = 120;
const PAUSE = 1000;
const PATIENCE = 5000;

@Injectable()
export class TableStore {
  private readonly session = inject(SessionStore);

  readonly lobby = computed(() => this.session.lobby()!);
  readonly deck = computed(() => this.lobby().configuration.deck.cards);
  readonly me = computed(() => this.lobby().users.find(user => user.self));
  readonly iWatch = computed(() => this.me()?.seat.type !== 'PLAYING');
  readonly otherWatchers = computed(() => this.lobby().users.filter(user => !user.self && user.seat.type !== 'PLAYING'));

  readonly trickThrows = computed(() => this.lobby().configuration.trickThrows);

  readonly completed = computed(() => this.lobby().round.type === 'REVEALED');
  readonly moving = signal(0);
  readonly revealed = computed(() => this.completed() && !this.moving());

  private readonly watched = linkedSignal<LobbyInfo, Watched>({
    source: this.lobby,
    computation: (lobby, previous) => {
      const {round} = lobby;
      if (round.type === 'VOTING') return VOTING;
      if (previous?.value.type === 'REVEALED' && previous.value.estimationId === round.estimationId) return previous.value;
      const me = idOfSelf(lobby);
      const seen = previous?.source.round.type === 'VOTING' && idOfSelf(previous.source) === me;
      return {type: 'REVEALED', estimationId: round.estimationId, seen, open: !seen, me};
    }
  });
  readonly sawReveal = computed(() => {
    const watched = this.watched();
    return watched.type === 'REVEALED' && watched.seen;
  });

  readonly cardsOpen = computed(() => {
    const watched = this.watched();
    return this.revealed() && watched.type === 'REVEALED' && watched.open;
  });

  readonly inRound = computed<Player[]>(() => {
    const lobby = this.lobby();
    const watched = this.watched();
    const me = watched.type === 'REVEALED' ? watched.me : idOfSelf(lobby);
    const players = lobby.round.type === 'REVEALED' ? lobby.round.players : playersIn(lobby);
    const nameOf = ({userId, username}: RoundPlayer) => lobby.users.find(user => user.userId === userId)?.username ?? username;
    return players.map(player => ({...player, username: nameOf(player), self: player.userId === me}));
  });
  private readonly savedVote = computed<Vote>(() => this.inRound().find(player => player.self)?.vote ?? NOT_VOTED);

  private readonly question = signal<Question>({type: 'NONE'});
  private patience = 0;
  private readonly throwing = signal<Throwing>({type: 'NONE'});
  readonly myVote = computed<Vote>(() => {
    const throwing = this.throwing();
    return throwing.type === 'FLYING' ? throwing.seat : this.wantedVote();
  });

  readonly players = computed<Player[]>(() => {
    const players = this.revealed() ? this.inRound() : this.inRound().map(player => player.self ? {...player, vote: this.myVote()} : player);
    return [...players].sort((a, b) => Number(b.self) - Number(a.self));
  });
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

  readonly cutShort = computed(() => this.completed() && !this.inRound().every(hasVoted));

  readonly canPlay = computed(() => !this.iWatch() && !this.revealed() && !this.session.disconnected());
  readonly canReveal = computed(() => this.votes() > 0 && !this.revealed() && !this.session.disconnected());

  readonly estimation = computed(() => {
    const {round} = this.lobby();
    if (round.type === 'VOTING' || !this.revealed()) return undefined;
    return this.session.estimations().find(estimation => estimation.estimationId === round.estimationId);
  });

  readonly history = computed(() => {
    const {round} = this.lobby();
    if (round.type === 'VOTING' || this.cardsOpen()) return this.session.estimations();
    return this.session.estimations().filter(estimation => estimation.estimationId !== round.estimationId);
  });

  readonly votePiles = computed<VotePile[]>(() => {
    const {round} = this.lobby();
    if (round.type === 'VOTING' || !this.revealed()) return [];
    const players = [...this.inRound()].sort(selfLast);
    return round.deck.cards
      .map(card => ({type: 'VOTES' as const, card, cards: players.filter(({vote}) => isVoteFor(vote, card))}))
      .filter(({cards}) => cards.length)
      .sort((a, b) => b.cards.length - a.cards.length);
  });
  readonly piles = computed<Pile[]>(() => {
    const votes = this.votePiles();
    const without = this.inRound().filter(player => !hasVoted(player)).sort(selfLast);
    return votes.length && without.length ? [...votes, {type: 'NO_VOTE', cards: without}] : votes;
  });

  readonly timerSeconds = computed(() => SECONDS[this.lobby().configuration.timerDuration]);
  private readonly roundClock = linkedSignal<{ round: Round; seconds: number; away: boolean }, Clock>({
    source: () => ({round: this.lobby().round, seconds: this.timerSeconds(), away: this.session.disconnected()}),
    computation: ({round, seconds}, previous) => {
      if (round.type === 'REVEALED') return previous?.value ?? STOPPED;
      if (round.timer.type === 'OFF' || !seconds) return STOPPED;
      const at = round.timer.expiresAt;
      if (previous?.source.seconds === seconds && endOf(previous.source.round) === at) return previous.value;
      const total = seconds * 1000;
      const there = previous && !previous.source.away;
      return {type: 'RUNNING', until: Date.now() + (there ? total : Math.min(total, Math.max(0, Date.parse(at) - Date.now())))};
    }
  });
  readonly timeUp = computed(() => this.revealed() ? STOPPED : this.roundClock());
  private readonly countdown = linkedSignal<Round, Clock>({
    source: () => this.lobby().round,
    computation: (round, previous) => {
      if (round.type === 'REVEALED' || round.countdown.type === 'NOT_STARTED') return STOPPED;
      const at = round.countdown.revealAt;
      if (previous && revealOf(previous.source) === at) return previous.value;
      const left = previous ? PAUSE : Math.min(PAUSE, Math.max(0, Date.parse(at) - Date.now()));
      return {type: 'RUNNING', until: Date.now() + left};
    }
  });
  readonly reveal = computed(() => {
    const throwing = this.throwing();
    return throwing.type === 'FLYING' && throwing.seat.type === 'NOT_VOTED' ? STOPPED : this.countdown();
  });
  readonly revealing = computed(() => !this.revealed() && (this.reveal().type === 'RUNNING' || (this.completed() && !this.votesRemaining())));
  private readonly now = signal(Date.now());
  readonly secondsLeft = computed(() => {
    const timeUp = this.timeUp();
    if (this.revealing() || timeUp.type === 'STOPPED') return null;
    return Math.min(this.timerSeconds(), Math.max(1, Math.ceil((timeUp.until - this.now()) / 1000)));
  });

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
    effect(() => void this.watched());
    effect(() => void this.countdown());
    effect(() => {
      if (this.answer() === 'ACCEPTED') this.settle();
    });
    effect(onCleanup => {
      if (this.timeUp().type === 'STOPPED') return;
      const tick = () => this.now.set(Date.now());
      tick();
      const interval = setInterval(tick, 100);
      onCleanup(() => clearInterval(interval));
    });
  }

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

  settle() {
    clearTimeout(this.patience);
    this.question.set({type: 'NONE'});
  }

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

  arriving(): (duration: number) => void {
    this.moving.update(count => count + 1);
    let landing = 0;
    let landed = false;
    return duration => {
      if (landed) return;
      clearTimeout(landing);
      landing = window.setTimeout(() => {
        landed = true;
        this.moving.update(count => count - 1);
      }, duration + BEAT);
    };
  }

  openCards() {
    this.watched.update(watched => watched.type === 'REVEALED' ? {...watched, open: true} : watched);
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

  private wantedVote(): Vote {
    const question = this.question();
    return question.type === 'ASKED' ? question.vote : this.savedVote();
  }
}

const idOfSelf = (lobby: LobbyInfo) => lobby.users.find(user => user.self)?.userId;

const playersIn = (lobby: LobbyInfo): RoundPlayer[] => lobby.users.flatMap(({userId, username, cardBack, seat}) =>
  seat.type === 'PLAYING' ? [{userId, username, cardBack, vote: seat.vote}] : []);

export const hasVoted = (player: Player) => player.vote.type === 'VOTED';

const selfLast = (a: Player, b: Player) => Number(a.self) - Number(b.self);

const cardsIn = (throwing: Throwing) => throwing.type === 'FLYING' ? throwing.cards : 0;

const endOf = (round: Round) => round.type === 'VOTING' && round.timer.type === 'RUNNING' ? round.timer.expiresAt : undefined;

const revealOf = (round: Round) => round.type === 'VOTING' && round.countdown.type === 'RUNNING' ? round.countdown.revealAt : undefined;
