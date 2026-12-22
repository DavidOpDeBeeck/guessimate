package app.dodb.guessimate.lobby.api.event;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

import java.time.Instant;

import static java.util.Objects.requireNonNull;

/**
 * Runs while everyone has voted. When it ends, the cards are revealed.
 */
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
    @JsonSubTypes.Type(value = Countdown.NotStarted.class, name = "NOT_STARTED"),
    @JsonSubTypes.Type(value = Countdown.Running.class, name = "RUNNING")
})
public sealed interface Countdown {

    record NotStarted() implements Countdown {
    }

    record Running(Instant revealAt) implements Countdown {

        public Running {
            requireNonNull(revealAt);
        }
    }
}
