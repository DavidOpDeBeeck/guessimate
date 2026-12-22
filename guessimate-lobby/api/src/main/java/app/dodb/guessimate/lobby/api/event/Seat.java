package app.dodb.guessimate.lobby.api.event;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

import static java.util.Objects.requireNonNull;

/**
 * What someone does at the table.
 */
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
    @JsonSubTypes.Type(value = Seat.Undecided.class, name = "UNDECIDED"),
    @JsonSubTypes.Type(value = Seat.Watching.class, name = "WATCHING"),
    @JsonSubTypes.Type(value = Seat.Playing.class, name = "PLAYING")
})
public sealed interface Seat {

    /**
     * Just connected, and hasn't said yet.
     */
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

    default Seat withVote(Vote vote) {
        return switch (this) {
            case Playing _ -> new Playing(vote);
            case Undecided _, Watching _ -> throw new IllegalStateException("Only who plays can vote");
        };
    }
}
