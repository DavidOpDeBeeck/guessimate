package app.dodb.guessimate.lobby.api.query;

import app.dodb.smd.api.query.Query;

import java.util.Optional;

/**
 * The drawing on a card back, as SVG.
 */
public record FindCardBackDrawingQuery(String cardBack) implements Query<Optional<String>> {
}
