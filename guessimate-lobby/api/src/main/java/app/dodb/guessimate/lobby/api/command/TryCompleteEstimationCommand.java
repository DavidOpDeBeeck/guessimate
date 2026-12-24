package app.dodb.guessimate.lobby.api.command;

import static java.util.Objects.requireNonNull;

public record TryCompleteEstimationCommand(String sessionId) implements LobbyCommand<Void> {

    public TryCompleteEstimationCommand {
        requireNonNull(sessionId);
    }
}
