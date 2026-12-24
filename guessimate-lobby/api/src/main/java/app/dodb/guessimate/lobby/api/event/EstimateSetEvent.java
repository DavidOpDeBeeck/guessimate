package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import java.time.Instant;

import static java.util.Objects.requireNonNull;

public record EstimateSetEvent(@SubjectId("lobby") String sessionId, String userId, String estimate, Trick trick, Instant votedAt) implements WebSocketEvent, LobbyEvent {

    public EstimateSetEvent {
        requireNonNull(sessionId);
        requireNonNull(userId);
        requireNonNull(estimate);
        requireNonNull(trick);
        requireNonNull(votedAt);
    }
}
