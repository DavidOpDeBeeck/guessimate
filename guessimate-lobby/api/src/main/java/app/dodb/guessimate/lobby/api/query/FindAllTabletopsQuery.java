package app.dodb.guessimate.lobby.api.query;

import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import app.dodb.smd.api.query.Query;

import java.util.List;

public record FindAllTabletopsQuery() implements Query<List<TabletopTO>> {
}
