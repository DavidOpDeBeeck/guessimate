package app.dodb.guessimate.lobby.api.command;

public record SetTabletopCommand(String tabletop) implements WebSocketCommand {
}
