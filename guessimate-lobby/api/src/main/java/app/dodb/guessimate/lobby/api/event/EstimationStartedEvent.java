package app.dodb.guessimate.lobby.api.event;

import static java.util.Objects.requireNonNull;

public record EstimationStartedEvent(String sessionId, RoundTimer timer) implements WebSocketEvent, LobbyEvent {

    public EstimationStartedEvent {
        requireNonNull(timer);
    }
}
