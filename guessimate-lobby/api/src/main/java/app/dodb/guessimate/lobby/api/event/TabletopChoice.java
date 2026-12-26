package app.dodb.guessimate.lobby.api.event;

import static java.util.Objects.requireNonNull;

public sealed interface TabletopChoice {

    String id();

    record One(String id) implements TabletopChoice {

        public One {
            requireNonNull(id);
        }
    }

    record Random(String id) implements TabletopChoice {

        public Random {
            requireNonNull(id);
        }
    }
}
