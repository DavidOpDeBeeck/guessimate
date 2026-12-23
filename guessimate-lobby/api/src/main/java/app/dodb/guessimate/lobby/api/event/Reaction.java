package app.dodb.guessimate.lobby.api.event;

import static java.util.Objects.requireNonNull;

public sealed interface Reaction {

    record None() implements Reaction {
    }

    record Given(Emoji emoji) implements Reaction {

        public Given {
            requireNonNull(emoji);
        }
    }
}
