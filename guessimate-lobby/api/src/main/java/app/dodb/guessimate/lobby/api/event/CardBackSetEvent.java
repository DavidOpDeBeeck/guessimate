package app.dodb.guessimate.lobby.api.event;

public record CardBackSetEvent(String sessionId, String userId, String cardBack) implements WebSocketEvent, LobbyEvent {
}
