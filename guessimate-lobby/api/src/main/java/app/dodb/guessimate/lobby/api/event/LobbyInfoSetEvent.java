package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import java.util.List;

import static java.util.Objects.requireNonNull;

public record LobbyInfoSetEvent(@SubjectId("lobby") String sessionId,
                                LobbyConfiguration configuration,
                                String previousEstimationId,
                                LobbyStatus status,
                                List<UserInfo> users,
                                RoundTimer timer,
                                String revealAt) implements WebSocketEvent {

    public LobbyInfoSetEvent {
        requireNonNull(sessionId);
        requireNonNull(configuration);
        requireNonNull(status);
        requireNonNull(timer);
        users = List.copyOf(users);
    }

    public static LobbyInfoSetEvent from(LobbyInfo lobbyInfo) {
        return new LobbyInfoSetEvent(
            lobbyInfo.sessionId(),
            lobbyInfo.configuration(),
            lobbyInfo.previousEstimationId(),
            lobbyInfo.status(),
            lobbyInfo.users(),
            lobbyInfo.timer(),
            lobbyInfo.revealAt()
        );
    }
}
