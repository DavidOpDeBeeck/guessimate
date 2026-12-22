package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import java.time.Instant;

import static java.util.Objects.requireNonNull;

public record EstimationStartedEvent(@SubjectId("lobby") String sessionId, Instant timerExpiresAt) implements WebSocketEvent, LobbyEvent {

    public EstimationStartedEvent {
        requireNonNull(sessionId);
    }
}
