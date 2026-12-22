import {LobbyConfiguration, LobbyInfo, SessionWebSocketEvents, UserInfo} from '../models/session.model';

/** The lobby after an event. */
export function applyEvent(lobby: LobbyInfo, event: SessionWebSocketEvents): LobbyInfo {
  switch (event.type) {
    case 'LobbyInfoSetEvent':
      return event;
    case 'UserConnectedEvent':
      return {
        ...lobby,
        users: [...lobby.users, {userId: event.userId, username: event.username, role: null, cardBack: event.cardBack, self: false, estimate: null, reaction: null}]
      };
    case 'UserDisconnectedEvent':
      return {...lobby, users: lobby.users.filter(user => user.userId !== event.userId)};
    case 'UserRoleSetEvent':
      return withUser(lobby, event.userId, {role: event.role});
    case 'UsernameSetEvent':
      return withUser(lobby, event.userId, {username: event.username});
    case 'CardBackSetEvent':
      return withUser(lobby, event.userId, {cardBack: event.cardBack});
    case 'EstimateSetEvent':
      return withUser(lobby, event.userId, {estimate: event.estimate, trick: event.trick});
    case 'EstimateClearedEvent':
      return withUser(lobby, event.userId, {estimate: null});
    case 'ReactionSetEvent':
      return withUser(lobby, event.userId, {reaction: event.emoji});
    case 'ReactionClearedEvent':
      return withUser(lobby, event.userId, {reaction: null});
    case 'EstimationStartedEvent':
      return {...lobby, status: 'ESTIMATING', timerExpiresAt: event.timerExpiresAt};
    case 'EstimationCompletedEvent':
      return {...lobby, status: 'ESTIMATION_COMPLETED', revealAt: null, previousEstimationId: event.estimationId};
    case 'RevealScheduledEvent':
      return {...lobby, revealAt: event.revealAt};
    case 'RevealCancelledEvent':
      return {...lobby, revealAt: null};
    case 'DeckSetEvent':
      return withConfiguration(lobby, {deck: event.deck});
    case 'TabletopSetEvent':
      return withConfiguration(lobby, {tabletop: event.tabletop});
    case 'AutoRevealEnabledEvent':
      return withConfiguration(lobby, {autoReveal: true});
    case 'AutoRevealDisabledEvent':
      return withConfiguration(lobby, {autoReveal: false});
    case 'AutoJoinUpdatedEvent':
      return withConfiguration(lobby, {autoJoinRole: event.role});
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
    default:
      return lobby;
  }
}

export const withUser = (lobby: LobbyInfo, userId: string, change: Partial<UserInfo>): LobbyInfo => ({
  ...lobby,
  users: lobby.users.map(user => user.userId === userId ? {...user, ...change} : user)
});

const withConfiguration = (lobby: LobbyInfo, change: Partial<LobbyConfiguration>): LobbyInfo => ({
  ...lobby,
  configuration: {...lobby.configuration, ...change}
});
