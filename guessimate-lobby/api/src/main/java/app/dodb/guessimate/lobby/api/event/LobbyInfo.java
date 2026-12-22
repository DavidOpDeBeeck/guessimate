package app.dodb.guessimate.lobby.api.event;

import java.util.List;

import static java.util.Objects.requireNonNull;

public record LobbyInfo(String sessionId, LobbyConfiguration configuration, Round round, List<UserInfo> users) {

    public LobbyInfo {
        requireNonNull(sessionId);
        requireNonNull(configuration);
        requireNonNull(round);
        users = List.copyOf(users);
    }
}
