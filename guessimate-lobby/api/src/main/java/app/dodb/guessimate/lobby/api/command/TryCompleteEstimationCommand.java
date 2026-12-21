package app.dodb.guessimate.lobby.api.command;

public record TryCompleteEstimationCommand(String sessionId) implements LobbyCommand<Void> {
}
