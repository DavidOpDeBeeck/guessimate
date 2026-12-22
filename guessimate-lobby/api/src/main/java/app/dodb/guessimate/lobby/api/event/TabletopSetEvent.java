package app.dodb.guessimate.lobby.api.event;

public record TabletopSetEvent(String sessionId, String tabletop) implements WebSocketEvent, LobbyEvent {
}
