package app.dodb.guessimate.lobby.api.command;

import app.dodb.guessimate.lobby.api.event.Trick;

import static java.util.Objects.requireNonNull;

public record SetEstimateCommand(String estimate, Trick trick) implements WebSocketCommand {

    public SetEstimateCommand {
        requireNonNull(estimate);
        requireNonNull(trick);
    }
}
