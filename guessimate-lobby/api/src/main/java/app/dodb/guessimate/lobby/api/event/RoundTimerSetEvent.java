package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record RoundTimerSetEvent(@SubjectId("lobby") String sessionId, RoundTimer timer) implements WebSocketEvent, LobbyEvent {

    public RoundTimerSetEvent {
        requireNonNull(sessionId);
        requireNonNull(timer);
    }
}
