package app.dodb.guessimate.lobby.api.event;

import java.time.Instant;

import static java.util.Objects.requireNonNull;

public sealed interface Vote {

    record NotVoted() implements Vote {
    }

    record Voted(String estimate, Instant votedAt) implements Vote {

        public Voted {
            requireNonNull(estimate);
            requireNonNull(votedAt);
        }
    }
}
