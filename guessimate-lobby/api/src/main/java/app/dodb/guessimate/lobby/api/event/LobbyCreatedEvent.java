package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record LobbyCreatedEvent(@SubjectId("lobby") String sessionId, LobbyConfiguration configuration) implements LobbyEvent {

    public LobbyCreatedEvent {
        requireNonNull(sessionId);
        requireNonNull(configuration);
    }
}
