package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record EstimateClearedEvent(@SubjectId("lobby") String sessionId, String userId) implements WebSocketEvent, LobbyEvent {

    public EstimateClearedEvent {
        requireNonNull(sessionId);
        requireNonNull(userId);
    }
}
