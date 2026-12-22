package app.dodb.guessimate.lobby.api.command;

import app.dodb.guessimate.lobby.api.event.Trick;

/**
 * @param trick how the card was thrown, or null
 */
public record SetEstimateCommand(String estimate, Trick trick) implements WebSocketCommand {
}
