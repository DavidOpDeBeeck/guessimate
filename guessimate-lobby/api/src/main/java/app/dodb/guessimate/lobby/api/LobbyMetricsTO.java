package app.dodb.guessimate.lobby.api;

import java.util.List;

/**
 * @param choosingLobbies   the active lobbies whose cards aren't revealed yet
 * @param newLobbiesPerWeek the lobbies that completed a first estimation, by when they were created: the last seven days
 *                          at the end, and the seven days before each time before it
 */
public record LobbyMetricsTO(
    long activeLobbies,
    long connectedUsers,
    long completedEstimations,
    long choosingLobbies,
    List<Long> newLobbiesPerWeek
) {

    public LobbyMetricsTO {
        newLobbiesPerWeek = List.copyOf(newLobbiesPerWeek);
    }
}
