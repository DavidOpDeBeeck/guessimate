package app.dodb.guessimate.lobby.api.command;

public record SetCardBackCommand(String cardBack) implements WebSocketCommand {
}
