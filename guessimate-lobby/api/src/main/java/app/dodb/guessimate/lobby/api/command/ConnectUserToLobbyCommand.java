package app.dodb.guessimate.lobby.api.command;

import java.util.Optional;

import static java.util.Objects.requireNonNull;

public record ConnectUserToLobbyCommand(String sessionId,
                                        Optional<String> username,
                                        Optional<String> cardBack) implements LobbyCommand<Void> {

    public ConnectUserToLobbyCommand {
        requireNonNull(sessionId);
        requireNonNull(username);
        requireNonNull(cardBack);
    }
}
