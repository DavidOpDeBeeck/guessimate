package app.dodb.guessimate.lobby.api.command;

import static java.util.Objects.requireNonNull;

public record UserActionCommand<C extends WebSocketCommand>(String sessionId,
                                                            String userId,
                                                            C command) implements LobbyCommand<Void> {

    public UserActionCommand {
        requireNonNull(sessionId);
        requireNonNull(userId);
        requireNonNull(command);
    }
}
