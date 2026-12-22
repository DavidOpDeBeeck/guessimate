package app.dodb.guessimate.lobby.api.command;

import app.dodb.guessimate.lobby.api.event.TimerDuration;

import static java.util.Objects.requireNonNull;

public record SetTimerDurationCommand(TimerDuration timerDuration) implements WebSocketCommand {

    public SetTimerDurationCommand {
        requireNonNull(timerDuration);
    }
}
