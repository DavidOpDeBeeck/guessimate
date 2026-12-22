package app.dodb.guessimate.lobby.api.event;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

import java.time.Instant;

import static java.util.Objects.requireNonNull;

/**
 * How long there is to vote. When it runs out, the cards are revealed.
 */
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
    @JsonSubTypes.Type(value = RoundTimer.Off.class, name = "OFF"),
    @JsonSubTypes.Type(value = RoundTimer.Running.class, name = "RUNNING")
})
public sealed interface RoundTimer {

    record Off() implements RoundTimer {
    }

    record Running(Instant expiresAt) implements RoundTimer {

        public Running {
            requireNonNull(expiresAt);
        }
    }
}
