package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record TabletopSetEvent(@SubjectId("lobby") String sessionId, String tabletop) implements WebSocketEvent, LobbyEvent {

    public TabletopSetEvent {
        requireNonNull(sessionId);
        requireNonNull(tabletop);
    }
}
