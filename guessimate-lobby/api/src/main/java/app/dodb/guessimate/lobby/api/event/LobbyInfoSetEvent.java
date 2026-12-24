package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import java.util.List;

import static java.util.Objects.requireNonNull;

public record LobbyInfoSetEvent(@SubjectId("lobby") String sessionId,
                                LobbyConfiguration configuration,
                                Round round,
                                List<UserInfo> users) implements WebSocketEvent {

    public LobbyInfoSetEvent {
        requireNonNull(sessionId);
        requireNonNull(configuration);
        requireNonNull(round);
        users = List.copyOf(users);
    }
}
