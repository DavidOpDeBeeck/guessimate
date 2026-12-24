package app.dodb.guessimate.lobby.api.tabletop;

import static java.util.Objects.requireNonNull;

public sealed interface AnimationTO {

    record None() implements AnimationTO {
    }

    record Playing(String name) implements AnimationTO {

        public Playing {
            requireNonNull(name);
        }
    }
}
