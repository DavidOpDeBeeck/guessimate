package app.dodb.guessimate.lobby.api.query;

import app.dodb.smd.api.query.Query;

import java.util.Optional;

/**
 * A drawing of a table, as SVG: {@code light} or {@code dark}, or what belongs to one of those, such as {@code light-place}.
 */
public record FindTabletopDrawingQuery(String tabletop, String drawing) implements Query<Optional<String>> {
}
