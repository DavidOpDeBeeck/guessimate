package app.dodb.guessimate.lobby.api.command;

import static java.util.Objects.requireNonNull;

public record SetDeckCommand(String name) implements WebSocketCommand {

    public SetDeckCommand {
        requireNonNull(name);
    }
}

