package app.dodb.guessimate.lobby.api.event;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

import static java.util.Objects.requireNonNull;

/**
 * Where the round stands.
 */
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
    @JsonSubTypes.Type(value = Round.Voting.class, name = "VOTING"),
    @JsonSubTypes.Type(value = Round.Revealed.class, name = "REVEALED")
})
public sealed interface Round {

    record Voting(RoundTimer timer, Countdown countdown) implements Round {

        public Voting {
            requireNonNull(timer);
            requireNonNull(countdown);
        }
    }

    record Revealed(String estimationId) implements Round {

        public Revealed {
            requireNonNull(estimationId);
        }
    }

    static Round fresh() {
        return new Voting(new RoundTimer.Off(), new Countdown.NotStarted());
    }

    /**
     * A new round, or the same one with another timer. That doesn't stop a countdown.
     */
    default Round start(RoundTimer timer) {
        return switch (this) {
            case Voting(_, var countdown) -> new Voting(timer, countdown);
            case Revealed _ -> new Voting(timer, new Countdown.NotStarted());
        };
    }

    default Round withCountdown(Countdown countdown) {
        return switch (this) {
            case Voting(var timer, _) -> new Voting(timer, countdown);
            case Revealed _ -> throw new IllegalStateException("The cards are already revealed");
        };
    }
}
