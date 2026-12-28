package app.dodb.guessimate.lobby.drivenadapter.tabletop;

import app.dodb.guessimate.lobby.port.TabletopRepository;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class FixedTabletopRepository implements TabletopRepository {

    private static final List<String> IDS = List.of(
        "plain",
        "linen",
        "oak",
        "pond",
        "felt"
    );

    @Override
    public boolean exists(String id) {
        return IDS.contains(id);
    }

    @Override
    public String getDefault() {
        return IDS.getFirst();
    }
}
