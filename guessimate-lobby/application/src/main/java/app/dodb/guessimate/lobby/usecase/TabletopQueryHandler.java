package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.query.FindAllTabletopsQuery;
import app.dodb.guessimate.lobby.api.query.FindTabletopDrawingQuery;
import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import app.dodb.guessimate.lobby.port.TabletopRepository;
import app.dodb.smd.api.query.QueryHandler;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Component
public class TabletopQueryHandler {

    private final TabletopRepository tabletopRepository;

    public TabletopQueryHandler(TabletopRepository tabletopRepository) {
        this.tabletopRepository = tabletopRepository;
    }

    @QueryHandler
    public List<TabletopTO> handle(FindAllTabletopsQuery query) {
        return tabletopRepository.findAll();
    }

    @QueryHandler
    public Optional<String> handle(FindTabletopDrawingQuery query) {
        return tabletopRepository.findDrawing(query.tabletop(), query.drawing());
    }
}
