package app.dodb.guessimate.lobby.api;

import java.util.List;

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
