package app.dodb.guessimate.lobby.api.event;

import java.time.Instant;

import static java.util.Objects.requireNonNull;

public sealed interface Countdown {

    record NotStarted() implements Countdown {
    }

    record Running(Instant revealAt) implements Countdown {

        public Running {
            requireNonNull(revealAt);
        }
    }
}
