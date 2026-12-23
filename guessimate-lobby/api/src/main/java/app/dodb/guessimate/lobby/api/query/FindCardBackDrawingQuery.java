package app.dodb.guessimate.lobby.api.query;

import app.dodb.smd.api.query.Query;

import java.util.Optional;

public record FindCardBackDrawingQuery(String cardBack) implements Query<Optional<String>> {
}
