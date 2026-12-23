package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import java.util.List;

import static java.util.Objects.requireNonNull;

public record EstimationCompletedEvent(@SubjectId("lobby") String sessionId, String estimationId, List<Player> players) implements WebSocketEvent, LobbyEvent {

    public EstimationCompletedEvent {
        requireNonNull(sessionId);
        requireNonNull(estimationId);
        players = List.copyOf(players);
    }
}
