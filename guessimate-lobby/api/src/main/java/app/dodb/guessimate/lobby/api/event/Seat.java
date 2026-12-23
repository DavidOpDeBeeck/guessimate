package app.dodb.guessimate.lobby.api.event;

import static java.util.Objects.requireNonNull;

public sealed interface Seat {

    record Undecided() implements Seat {
    }

    record Watching() implements Seat {
    }

    record Playing(Vote vote) implements Seat {

        public Playing {
            requireNonNull(vote);
        }
    }

    static Seat of(UserRole role) {
        return switch (role) {
            case ESTIMATOR -> new Playing(new Vote.NotVoted());
            case OBSERVER -> new Watching();
        };
    }

    default Seat withoutVote() {
        return switch (this) {
            case Playing _ -> new Playing(new Vote.NotVoted());
            case Undecided _, Watching _ -> this;
        };
    }

    default Seat withVote(Vote vote) {
        return switch (this) {
            case Playing _ -> new Playing(vote);
            case Undecided _, Watching _ -> throw new IllegalStateException("Only who plays can vote");
        };
    }
}
