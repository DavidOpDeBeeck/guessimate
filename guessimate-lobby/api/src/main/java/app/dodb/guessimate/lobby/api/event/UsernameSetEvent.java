package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record UsernameSetEvent(@SubjectId("lobby") String sessionId, String userId, String username) implements WebSocketEvent, LobbyEvent {

    public UsernameSetEvent {
        requireNonNull(sessionId);
        requireNonNull(userId);
        requireNonNull(username);
    }
}
