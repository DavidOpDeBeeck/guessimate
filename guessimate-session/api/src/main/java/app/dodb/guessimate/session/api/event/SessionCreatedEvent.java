package app.dodb.guessimate.session.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record SessionCreatedEvent(@SubjectId("session") String sessionId) implements SessionEvent {

    public SessionCreatedEvent {
        requireNonNull(sessionId);
    }
}
