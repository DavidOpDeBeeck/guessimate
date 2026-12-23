package app.dodb.guessimate.lobby.api.command;

import static java.util.Objects.requireNonNull;

public record SetUsernameCommand(String username) implements WebSocketCommand {

    public SetUsernameCommand {
        requireNonNull(username);
    }
}
