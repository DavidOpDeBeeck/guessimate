package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import java.util.List;

import static java.util.Objects.requireNonNull;

public record EstimationCompletedEvent(@SubjectId("lobby") String sessionId, String estimationId, List<String> estimates) implements WebSocketEvent, LobbyEvent {

    public EstimationCompletedEvent {
        requireNonNull(sessionId);
        requireNonNull(estimationId);
        estimates = List.copyOf(estimates);
    }
}
