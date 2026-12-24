package app.dodb.guessimate.lobby.api.event;

public record RevealCancelledEvent(String sessionId) implements WebSocketEvent, LobbyEvent {
}
