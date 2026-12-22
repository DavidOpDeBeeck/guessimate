package app.dodb.guessimate.lobby.api.query;

import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import app.dodb.smd.api.query.Query;

import java.util.List;

/**
 * In the order they're offered. The first one is for a session where nobody has chosen.
 */
public record FindAllTabletopsQuery() implements Query<List<TabletopTO>> {
}
