package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record UserConnectedEvent(@SubjectId("lobby") String sessionId, String userId, String username, String cardBack) implements WebSocketEvent, LobbyEvent {

    public UserConnectedEvent {
        requireNonNull(sessionId);
        requireNonNull(userId);
        requireNonNull(username);
        requireNonNull(cardBack);
    }
}
