package app.dodb.guessimate.lobby.api.command;

import static java.util.Objects.requireNonNull;

public record DisconnectUserFromLobbyCommand(String sessionId, String userId) implements LobbyCommand<Void> {

    public DisconnectUserFromLobbyCommand {
        requireNonNull(sessionId);
        requireNonNull(userId);
    }
}
