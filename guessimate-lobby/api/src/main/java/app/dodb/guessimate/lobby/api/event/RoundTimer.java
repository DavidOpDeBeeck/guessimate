package app.dodb.guessimate.lobby.api.event;

import java.time.Instant;

import static java.util.Objects.requireNonNull;

public sealed interface RoundTimer {

    record Off() implements RoundTimer {
    }

    record Running(Instant expiresAt) implements RoundTimer {

        public Running {
            requireNonNull(expiresAt);
        }
    }
}
