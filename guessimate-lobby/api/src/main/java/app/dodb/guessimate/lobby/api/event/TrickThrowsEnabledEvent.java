package app.dodb.guessimate.lobby.api.event;

public record TrickThrowsEnabledEvent(String sessionId) implements WebSocketEvent, LobbyEvent {
}
