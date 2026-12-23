package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import java.time.Instant;

import static java.util.Objects.requireNonNull;

public record RevealScheduledEvent(@SubjectId("lobby") String sessionId, Instant revealAt) implements WebSocketEvent, LobbyEvent {

    public RevealScheduledEvent {
        requireNonNull(sessionId);
        requireNonNull(revealAt);
    }
}
