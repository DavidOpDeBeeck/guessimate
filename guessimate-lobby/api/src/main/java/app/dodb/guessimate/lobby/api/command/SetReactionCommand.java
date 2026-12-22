package app.dodb.guessimate.lobby.api.command;

import app.dodb.guessimate.lobby.api.event.Emoji;

import static java.util.Objects.requireNonNull;

public record SetReactionCommand(Emoji emoji) implements WebSocketCommand {

    public SetReactionCommand {
        requireNonNull(emoji);
    }
}
