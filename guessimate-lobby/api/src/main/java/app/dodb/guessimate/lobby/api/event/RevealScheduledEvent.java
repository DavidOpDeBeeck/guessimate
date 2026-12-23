package app.dodb.guessimate.lobby.api.event;

import java.time.Instant;

public record RevealScheduledEvent(String sessionId, Instant revealAt) implements WebSocketEvent, LobbyEvent {
}
