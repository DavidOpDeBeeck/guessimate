package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record ReactionsDisabledEvent(@SubjectId("lobby") String sessionId) implements WebSocketEvent, LobbyEvent {

    public ReactionsDisabledEvent {
        requireNonNull(sessionId);
    }
}
