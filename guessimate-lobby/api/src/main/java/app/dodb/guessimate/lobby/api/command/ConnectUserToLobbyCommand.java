package app.dodb.guessimate.lobby.api.command;

import java.util.Optional;

public record ConnectUserToLobbyCommand(String sessionId,
                                        String userId,
                                        Optional<String> username,
                                        Optional<String> cardBack) implements LobbyCommand<Void> {
}
