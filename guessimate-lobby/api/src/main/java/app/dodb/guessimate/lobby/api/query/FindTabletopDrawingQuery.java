package app.dodb.guessimate.lobby.api.query;

import app.dodb.smd.api.query.Query;

import java.util.Optional;

/**
 * A drawing of a table, as SVG, such as {@code surface-light} or {@code placemat-dark}.
 */
public record FindTabletopDrawingQuery(String tabletop, String drawing) implements Query<Optional<String>> {
}
