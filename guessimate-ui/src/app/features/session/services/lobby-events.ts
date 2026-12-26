import {Countdown, LobbyConfiguration, LobbyInfo, RoundTimer, SessionWebSocketEvents, UserInfo, Vote} from '../models/session.model';
import {NO_REACTION, NOT_VOTED, seatOf} from '../models/votes';

export function applyEvent(lobby: LobbyInfo, event: SessionWebSocketEvents): LobbyInfo {
  switch (event.type) {
    case 'LobbyInfoSetEvent':
      return event;
    case 'UserConnectedEvent':
      return {
        ...lobby,
        users: [...lobby.users, {userId: event.userId, username: event.username, cardBack: event.cardBack, seat: {type: 'UNDECIDED'}, reaction: NO_REACTION, self: false}]
      };
    case 'UserDisconnectedEvent':
      return {...lobby, users: lobby.users.filter(user => user.userId !== event.userId)};
    case 'UserRoleSetEvent':
      return withUser(lobby, event.userId, {seat: seatOf(event.role)});
    case 'UsernameSetEvent':
      return withUser(lobby, event.userId, {username: event.username});
    case 'CardBackSetEvent':
      return withUser(lobby, event.userId, {cardBack: event.cardBack});
    case 'EstimateSetEvent':
      return withVoteOf(lobby, event.userId, {type: 'VOTED', estimate: event.estimate, trick: event.trick});
    case 'EstimateClearedEvent':
      return withVoteOf(lobby, event.userId, NOT_VOTED);
    case 'ReactionSetEvent':
      return withUser(lobby, event.userId, {reaction: {type: 'GIVEN', emoji: event.emoji}});
    case 'ReactionClearedEvent':
      return withUser(lobby, event.userId, {reaction: NO_REACTION});
    case 'EstimationStartedEvent':
      return {...lobby, round: {type: 'VOTING', timer: event.timer, countdown: {type: 'NOT_STARTED'}}};
    case 'RoundTimerSetEvent':
      return withVoting(lobby, {timer: event.timer});
    case 'EstimationCompletedEvent':
      return {
        ...lobby,
        round: {type: 'REVEALED', estimationId: event.estimationId, deck: lobby.configuration.deck, players: event.players},
        users: lobby.users.map(user => withVote(user, NOT_VOTED))
      };
    case 'RevealScheduledEvent':
      return withVoting(lobby, {countdown: {type: 'RUNNING', revealAt: event.revealAt}});
    case 'RevealCancelledEvent':
      return withVoting(lobby, {countdown: {type: 'NOT_STARTED'}});
    case 'DeckSetEvent':
      return withConfiguration(lobby, {deck: event.deck});
    case 'TabletopSetEvent':
      return withConfiguration(lobby, {tabletop: {type: 'ONE', id: event.tabletop}});
    case 'RandomTabletopSetEvent':
      return withConfiguration(lobby, {tabletop: {type: 'RANDOM', id: event.tabletop}});
    case 'AutoRevealEnabledEvent':
      return withConfiguration(lobby, {autoReveal: true});
    case 'AutoRevealDisabledEvent':
      return withConfiguration(lobby, {autoReveal: false});
    case 'AutoJoinUpdatedEvent':
      return withConfiguration(lobby, {autoJoin: event.autoJoin});
    case 'TimerDurationSetEvent':
      return withConfiguration(lobby, {timerDuration: event.timerDuration});
    case 'ReactionsEnabledEvent':
      return withConfiguration(lobby, {reactionsEnabled: true});
    case 'ReactionsDisabledEvent':
      return withConfiguration(lobby, {reactionsEnabled: false});
    case 'TrickThrowsEnabledEvent':
      return withConfiguration(lobby, {trickThrows: true});
    case 'TrickThrowsDisabledEvent':
      return withConfiguration(lobby, {trickThrows: false});
    case 'KeepAliveEvent':
      return lobby;
    default:
      event satisfies never;
      return lobby;
  }
}

export const withUser = (lobby: LobbyInfo, userId: string, change: Partial<UserInfo>): LobbyInfo => ({
  ...lobby,
  users: lobby.users.map(user => user.userId === userId ? {...user, ...change} : user)
});

const withVoteOf = (lobby: LobbyInfo, userId: string, vote: Vote): LobbyInfo => ({
  ...lobby,
  users: lobby.users.map(user => user.userId === userId ? withVote(user, vote) : user)
});

const withVote = (user: UserInfo, vote: Vote): UserInfo => user.seat.type === 'PLAYING' ? {...user, seat: {...user.seat, vote}} : user;

const withVoting = (lobby: LobbyInfo, change: { timer: RoundTimer } | { countdown: Countdown }): LobbyInfo =>
  lobby.round.type === 'VOTING' ? {...lobby, round: {...lobby.round, ...change}} : lobby;

const withConfiguration = (lobby: LobbyInfo, change: Partial<LobbyConfiguration>): LobbyInfo => ({
  ...lobby,
  configuration: {...lobby.configuration, ...change}
});
