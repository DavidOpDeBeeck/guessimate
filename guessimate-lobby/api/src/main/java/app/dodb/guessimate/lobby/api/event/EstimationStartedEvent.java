package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record EstimationStartedEvent(@SubjectId("lobby") String sessionId, RoundTimer timer) implements WebSocketEvent, LobbyEvent {

    public EstimationStartedEvent {
        requireNonNull(sessionId);
        requireNonNull(timer);
    }
}
