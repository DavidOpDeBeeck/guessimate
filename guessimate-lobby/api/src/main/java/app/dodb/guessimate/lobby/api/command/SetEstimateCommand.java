package app.dodb.guessimate.lobby.api.command;

import app.dodb.guessimate.lobby.api.event.Trick;

public record SetEstimateCommand(String estimate, Trick trick) implements WebSocketCommand {
}
