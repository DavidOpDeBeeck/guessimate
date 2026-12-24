package app.dodb.guessimate.lobby.api.tabletop;

import static java.util.Objects.requireNonNull;

public sealed interface OverlayTO {

    record None() implements OverlayTO {
    }

    record Shown(DrawingTO drawing) implements OverlayTO {

        public Shown {
            requireNonNull(drawing);
        }
    }
}
