package app.dodb.guessimate.lobby.usecase.stubs;

import app.dodb.guessimate.lobby.api.tabletop.AnimationTO;
import app.dodb.guessimate.lobby.api.tabletop.AnimationsTO;
import app.dodb.guessimate.lobby.api.tabletop.DrawingTO;
import app.dodb.guessimate.lobby.api.tabletop.OverlayTO;
import app.dodb.guessimate.lobby.api.tabletop.PlacematTO;
import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import app.dodb.guessimate.lobby.port.TabletopRepository;
import app.dodb.smd.spring.test.scope.annotation.SMDTestScope;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.PLAIN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.POND;

@Component
@SMDTestScope
public class TabletopRepositoryStub implements TabletopRepository {

    private static final DrawingTO SURFACE = new DrawingTO.DayAndNight("light", "dark");
    private static final AnimationsTO NOTHING_MOVES = new AnimationsTO(List.of(), new AnimationTO.None(), new AnimationTO.None());
    private static final List<TabletopTO> TABLETOPS = List.of(
        new TabletopTO(PLAIN, "Plain", SURFACE, new PlacematTO.None(), new OverlayTO.None(), NOTHING_MOVES),
        new TabletopTO(OAK, "Oak", SURFACE, new PlacematTO.None(), new OverlayTO.None(), NOTHING_MOVES),
        new TabletopTO(POND, "Pond", SURFACE, new PlacematTO.None(), new OverlayTO.None(), NOTHING_MOVES)
    );

    private List<String> shuffledIds = List.of(PLAIN, OAK, POND);

    public void stubShuffledIds(String... ids) {
        this.shuffledIds = List.of(ids);
    }

    @Override
    public List<TabletopTO> findAll() {
        return TABLETOPS;
    }

    @Override
    public List<String> findAllIdsShuffled() {
        return shuffledIds;
    }

    @Override
    public Optional<TabletopTO> findById(String id) {
        return TABLETOPS.stream()
            .filter(tabletop -> tabletop.id().equals(id))
            .findFirst();
    }

    @Override
    public TabletopTO getDefault() {
        return TABLETOPS.getFirst();
    }

    @Override
    public Optional<String> findDrawing(String id, String drawing) {
        return findById(id).map(TabletopTO::name);
    }
}
