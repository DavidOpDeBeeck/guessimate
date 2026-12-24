package app.dodb.guessimate.lobby.api.command;

import app.dodb.guessimate.lobby.api.event.AutoJoin;

import static java.util.Objects.requireNonNull;

public record SetAutoJoinCommand(AutoJoin autoJoin) implements WebSocketCommand {

    public SetAutoJoinCommand {
        requireNonNull(autoJoin);
    }
}
