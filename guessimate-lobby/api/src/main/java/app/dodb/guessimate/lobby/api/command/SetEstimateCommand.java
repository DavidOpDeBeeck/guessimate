package app.dodb.guessimate.lobby.api.command;

import app.dodb.guessimate.lobby.api.event.Trick;

import static java.util.Objects.requireNonNull;

/**
 * @param trick how the card was thrown, or null
 */
public record SetEstimateCommand(String estimate, Trick trick) implements WebSocketCommand {

    public SetEstimateCommand {
        requireNonNull(estimate);
    }
}
