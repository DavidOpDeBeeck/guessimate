package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.Event;

public sealed interface WebSocketEvent extends Event
    permits EstimateSetEvent,
    EstimateClearedEvent,
    EstimationCompletedEvent,
    EstimationStartedEvent,
    RoundTimerSetEvent,
    KeepAliveEvent,
    LobbyInfoSetEvent,
    UserConnectedEvent,
    UserDisconnectedEvent,
    UsernameSetEvent,
    CardBackSetEvent,
    UserRoleSetEvent,
    DeckSetEvent,
    TabletopSetEvent,
    RandomTabletopSetEvent,
    AutoRevealEnabledEvent,
    AutoRevealDisabledEvent,
    TimerDurationSetEvent,
    ReactionsDisabledEvent,
    ReactionsEnabledEvent,
    ReactionSetEvent,
    ReactionClearedEvent,
    TrickThrowsEnabledEvent,
    TrickThrowsDisabledEvent,
    RevealScheduledEvent,
    RevealCancelledEvent,
    AutoJoinUpdatedEvent {

    String sessionId();
}
