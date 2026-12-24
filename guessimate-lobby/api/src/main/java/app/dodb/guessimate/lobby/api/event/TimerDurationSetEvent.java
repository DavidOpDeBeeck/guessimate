package app.dodb.guessimate.lobby.api.event;

import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record TimerDurationSetEvent(@SubjectId("lobby") String sessionId, TimerDuration timerDuration) implements WebSocketEvent, LobbyEvent {

    public TimerDurationSetEvent {
        requireNonNull(sessionId);
        requireNonNull(timerDuration);
    }
}
