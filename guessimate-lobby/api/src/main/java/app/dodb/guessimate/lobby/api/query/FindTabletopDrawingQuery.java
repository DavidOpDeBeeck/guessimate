package app.dodb.guessimate.lobby.api.query;

import app.dodb.smd.api.query.Query;

import java.util.Optional;

public record FindTabletopDrawingQuery(String tabletop, String drawing) implements Query<Optional<String>> {
}
