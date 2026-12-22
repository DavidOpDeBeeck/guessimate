package app.dodb.guessimate.lobby.api.event;

import java.time.Instant;

public record EstimateSetEvent(String sessionId, String userId, String estimate, Trick trick, Instant votedAt) implements WebSocketEvent, LobbyEvent {
}
