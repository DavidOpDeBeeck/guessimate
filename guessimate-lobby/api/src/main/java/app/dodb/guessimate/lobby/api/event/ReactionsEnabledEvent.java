package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record ReactionsEnabledEvent(@SubjectId("lobby") String sessionId) implements WebSocketEvent, LobbyEvent {

    public ReactionsEnabledEvent {
        requireNonNull(sessionId);
    }
}
