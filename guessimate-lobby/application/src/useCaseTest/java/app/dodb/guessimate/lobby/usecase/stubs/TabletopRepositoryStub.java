package app.dodb.guessimate.lobby.usecase.stubs;

import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import app.dodb.guessimate.lobby.port.TabletopRepository;
import app.dodb.smd.spring.test.scope.annotation.SMDTestScope;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_TABLETOP_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.TABLETOP_VALUE;

@Component
@SMDTestScope
public class TabletopRepositoryStub implements TabletopRepository {

    private static final List<TabletopTO> TABLETOPS = List.of(
        new TabletopTO(TABLETOP_VALUE, "Plain", false, false),
        new TabletopTO(ANOTHER_TABLETOP_VALUE, "Oak", false, false)
    );

    @Override
    public List<TabletopTO> findAll() {
        return TABLETOPS;
    }

    @Override
    public Optional<TabletopTO> findById(String id) {
        return TABLETOPS.stream()
            .filter(tabletop -> tabletop.id().equals(id))
            .findFirst();
    }

    @Override
    public Optional<String> findDrawing(String id, String drawing) {
        return findById(id).map(TabletopTO::name);
    }
}
