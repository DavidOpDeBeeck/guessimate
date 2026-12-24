package app.dodb.guessimate.lobby.api.command;

public record SetTrickThrowsCommand(boolean enabled) implements WebSocketCommand {
}
