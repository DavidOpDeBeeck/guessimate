package app.dodb.guessimate.lobby.api.tabletop;

import static java.util.Objects.requireNonNull;

public record TabletopTO(String id, String name, DrawingTO surface, PlacematTO placemat, OverlayTO overlay, AnimationsTO animations) {

    public TabletopTO {
        requireNonNull(id);
        requireNonNull(name);
        requireNonNull(surface);
        requireNonNull(placemat);
        requireNonNull(overlay);
        requireNonNull(animations);
    }
}
