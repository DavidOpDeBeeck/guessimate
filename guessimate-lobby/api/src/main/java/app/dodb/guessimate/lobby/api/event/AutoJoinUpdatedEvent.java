package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record AutoJoinUpdatedEvent(@SubjectId("lobby") String sessionId, AutoJoin autoJoin) implements WebSocketEvent, LobbyEvent {

    public AutoJoinUpdatedEvent {
        requireNonNull(sessionId);
        requireNonNull(autoJoin);
    }
}
