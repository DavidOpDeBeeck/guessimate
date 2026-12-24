package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record CardBackSetEvent(@SubjectId("lobby") String sessionId, String userId, String cardBack) implements WebSocketEvent, LobbyEvent {

    public CardBackSetEvent {
        requireNonNull(sessionId);
        requireNonNull(userId);
        requireNonNull(cardBack);
    }
}
