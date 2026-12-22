import {Countdown, LobbyConfiguration, LobbyInfo, SessionWebSocketEvents, UserInfo, Vote} from '../models/session.model';
import {NO_REACTION, NOT_VOTED, seatOf} from '../models/votes';

/** The lobby after an event. */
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
      return withVote(lobby, event.userId, {type: 'VOTED', estimate: event.estimate, trick: event.trick});
    case 'EstimateClearedEvent':
      return withVote(lobby, event.userId, NOT_VOTED);
    case 'ReactionSetEvent':
      return withUser(lobby, event.userId, {reaction: {type: 'GIVEN', emoji: event.emoji}});
    case 'ReactionClearedEvent':
      return withUser(lobby, event.userId, {reaction: NO_REACTION});
    case 'EstimationStartedEvent':
      // The same round can also get another timer. That doesn't stop a countdown.
      return {...lobby, round: {type: 'VOTING', timer: event.timer, countdown: lobby.round.type === 'VOTING' ? lobby.round.countdown : {type: 'NOT_STARTED'}}};
    case 'EstimationCompletedEvent':
      return {...lobby, round: {type: 'REVEALED', estimationId: event.estimationId}};
    case 'RevealScheduledEvent':
      return withCountdown(lobby, {type: 'RUNNING', revealAt: event.revealAt});
    case 'RevealCancelledEvent':
      return withCountdown(lobby, {type: 'NOT_STARTED'});
    case 'DeckSetEvent':
      return withConfiguration(lobby, {deck: event.deck});
    case 'TabletopSetEvent':
      return withConfiguration(lobby, {tabletop: event.tabletop});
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
      // After an update the server can say something this page doesn't know yet
      event satisfies never;
      return lobby;
  }
}

export const withUser = (lobby: LobbyInfo, userId: string, change: Partial<UserInfo>): LobbyInfo => ({
  ...lobby,
  users: lobby.users.map(user => user.userId === userId ? {...user, ...change} : user)
});

/** Only who plays has a vote. */
const withVote = (lobby: LobbyInfo, userId: string, vote: Vote): LobbyInfo => ({
  ...lobby,
  users: lobby.users.map(user => user.userId === userId && user.seat.type === 'PLAYING' ? {...user, seat: {...user.seat, vote}} : user)
});

/** Only while there's voting. */
const withCountdown = (lobby: LobbyInfo, countdown: Countdown): LobbyInfo =>
  lobby.round.type === 'VOTING' ? {...lobby, round: {...lobby.round, countdown}} : lobby;

const withConfiguration = (lobby: LobbyInfo, change: Partial<LobbyConfiguration>): LobbyInfo => ({
  ...lobby,
  configuration: {...lobby.configuration, ...change}
});
