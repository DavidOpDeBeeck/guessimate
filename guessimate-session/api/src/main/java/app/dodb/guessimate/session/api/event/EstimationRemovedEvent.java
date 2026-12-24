package app.dodb.guessimate.session.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record EstimationRemovedEvent(@SubjectId("session") String sessionId, String estimationId) implements SessionEvent {

    public EstimationRemovedEvent {
        requireNonNull(sessionId);
        requireNonNull(estimationId);
    }
}
