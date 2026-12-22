package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record AutoRevealDisabledEvent(@SubjectId("lobby") String sessionId) implements WebSocketEvent, LobbyEvent {

    public AutoRevealDisabledEvent {
        requireNonNull(sessionId);
    }
}
