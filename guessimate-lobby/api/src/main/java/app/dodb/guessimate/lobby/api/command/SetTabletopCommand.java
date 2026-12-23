package app.dodb.guessimate.lobby.api.command;

import static java.util.Objects.requireNonNull;

public record SetTabletopCommand(String tabletop) implements WebSocketCommand {

    public SetTabletopCommand {
        requireNonNull(tabletop);
    }
}
