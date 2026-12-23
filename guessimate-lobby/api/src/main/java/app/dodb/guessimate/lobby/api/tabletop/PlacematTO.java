package app.dodb.guessimate.lobby.api.tabletop;

import static java.util.Objects.requireNonNull;

public sealed interface PlacematTO {

    record None() implements PlacematTO {
    }

    record Laid(DrawingTO drawing, String outline, PlacematText text) implements PlacematTO {

        public Laid {
            requireNonNull(drawing);
            requireNonNull(outline);
            requireNonNull(text);
        }
    }
}
