package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record UserRoleSetEvent(@SubjectId("lobby") String sessionId, String userId, UserRole role) implements WebSocketEvent, LobbyEvent {

    public UserRoleSetEvent {
        requireNonNull(sessionId);
        requireNonNull(userId);
        requireNonNull(role);
    }
}
