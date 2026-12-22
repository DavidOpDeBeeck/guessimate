package app.dodb.guessimate.lobby.api.event;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

import java.time.Instant;

import static java.util.Objects.requireNonNull;

@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
    @JsonSubTypes.Type(value = Vote.NotVoted.class, name = "NOT_VOTED"),
    @JsonSubTypes.Type(value = Vote.Voted.class, name = "VOTED")
})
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
