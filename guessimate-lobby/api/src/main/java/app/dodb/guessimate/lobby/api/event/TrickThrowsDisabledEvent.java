package app.dodb.guessimate.lobby.api.event;

public record TrickThrowsDisabledEvent(String sessionId) implements WebSocketEvent, LobbyEvent {
}
