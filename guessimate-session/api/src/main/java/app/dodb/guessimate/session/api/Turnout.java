package app.dodb.guessimate.session.api;

import java.time.Duration;

import static java.util.Objects.requireNonNull;

public sealed interface Turnout {

    record Everyone(Duration votingTime) implements Turnout {

        public Everyone {
            requireNonNull(votingTime);
        }
    }

    record NotEveryone() implements Turnout {
    }
}
