package app.dodb.guessimate.lobby.api.command;

import static java.util.Objects.requireNonNull;

public record CheckLobbyActivityCommand(String sessionId) implements LobbyCommand<Void> {

    public CheckLobbyActivityCommand {
        requireNonNull(sessionId);
    }
}
