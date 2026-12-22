package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record ReactionClearedEvent(@SubjectId("lobby") String sessionId, String userId) implements WebSocketEvent, LobbyEvent {

    public ReactionClearedEvent {
        requireNonNull(sessionId);
        requireNonNull(userId);
    }
}
