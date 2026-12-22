package app.dodb.guessimate.lobby.api.command;

import app.dodb.guessimate.lobby.api.event.UserRole;

import static java.util.Objects.requireNonNull;

public record SetUserRoleCommand(UserRole role) implements WebSocketCommand {

    public SetUserRoleCommand {
        requireNonNull(role);
    }
}
