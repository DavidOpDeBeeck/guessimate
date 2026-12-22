package app.dodb.guessimate.lobby.api.query;

import app.dodb.smd.api.query.Query;

import java.util.Optional;

/**
 * The drawing of a table, as SVG.
 */
public record FindTabletopDrawingQuery(String tabletop, boolean dark) implements Query<Optional<String>> {
}
