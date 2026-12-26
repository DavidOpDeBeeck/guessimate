package app.dodb.guessimate.lobby.port;

import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;

import java.util.List;
import java.util.Optional;

public interface TabletopRepository {

    List<TabletopTO> findAll();

    List<String> findAllIdsShuffled();

    Optional<TabletopTO> findById(String id);

    TabletopTO getDefault();

    Optional<String> findDrawing(String id, String drawing);
}
