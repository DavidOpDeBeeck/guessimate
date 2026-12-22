package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record ReactionSetEvent(@SubjectId("lobby") String sessionId, String userId, Emoji emoji) implements WebSocketEvent, LobbyEvent {

    public ReactionSetEvent {
        requireNonNull(sessionId);
        requireNonNull(userId);
        requireNonNull(emoji);
    }
}
