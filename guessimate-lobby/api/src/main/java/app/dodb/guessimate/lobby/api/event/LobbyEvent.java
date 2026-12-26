package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.Event;

public sealed interface LobbyEvent extends Event
    permits AutoJoinUpdatedEvent,
    AutoRevealDisabledEvent,
    AutoRevealEnabledEvent,
    CardBackSetEvent,
    DeckSetEvent,
    EstimateClearedEvent,
    EstimateSetEvent,
    EstimationCompletedEvent,
    EstimationStartedEvent,
    RandomTabletopSetEvent,
    ReactionClearedEvent,
    ReactionsDisabledEvent,
    ReactionsEnabledEvent,
    ReactionSetEvent,
    RevealCancelledEvent,
    RevealScheduledEvent,
    RoundTimerSetEvent,
    TabletopSetEvent,
    TimerDurationSetEvent,
    TrickThrowsDisabledEvent,
    TrickThrowsEnabledEvent,
    UserConnectedEvent,
    UserDisconnectedEvent,
    UserRoleSetEvent,
    UsernameSetEvent,
    KeepAliveEvent,
    LobbyCreatedEvent {

    String sessionId();
}
