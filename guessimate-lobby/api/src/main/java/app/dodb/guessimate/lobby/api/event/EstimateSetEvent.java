package app.dodb.guessimate.lobby.api.event;

public record EstimateSetEvent(String sessionId, String userId, String estimate, Trick trick) implements WebSocketEvent, LobbyEvent {
}
