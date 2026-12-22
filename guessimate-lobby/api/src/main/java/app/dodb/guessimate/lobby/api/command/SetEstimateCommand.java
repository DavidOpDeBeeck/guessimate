package app.dodb.guessimate.lobby.api.command;

import app.dodb.guessimate.lobby.api.event.Trick;

import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static java.util.Objects.requireNonNull;

/**
 * @param trick how the card was thrown. Without one it glides.
 */
public record SetEstimateCommand(String estimate, Trick trick) implements WebSocketCommand {

    public SetEstimateCommand {
        requireNonNull(estimate);
        trick = trick == null ? GLIDE : trick;
    }
}
