package app.dodb.guessimate.lobby.api.command;

import static java.util.Objects.requireNonNull;

public record SetCardBackCommand(String cardBack) implements WebSocketCommand {

    public SetCardBackCommand {
        requireNonNull(cardBack);
    }
}
