package app.dodb.guessimate.lobby.api.event;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

import static java.util.Objects.requireNonNull;

@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
    @JsonSubTypes.Type(value = Reaction.None.class, name = "NONE"),
    @JsonSubTypes.Type(value = Reaction.Given.class, name = "GIVEN")
})
public sealed interface Reaction {

    record None() implements Reaction {
    }

    record Given(Emoji emoji) implements Reaction {

        public Given {
            requireNonNull(emoji);
        }
    }
}
