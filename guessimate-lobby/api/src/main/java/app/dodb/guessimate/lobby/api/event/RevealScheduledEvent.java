package app.dodb.guessimate.lobby.api.event;

import java.time.Instant;

/**
 * Everyone has voted, and unless that changes the estimation completes by itself at {@code revealAt}.
 */
public record RevealScheduledEvent(String sessionId, Instant revealAt) implements WebSocketEvent, LobbyEvent {
}
