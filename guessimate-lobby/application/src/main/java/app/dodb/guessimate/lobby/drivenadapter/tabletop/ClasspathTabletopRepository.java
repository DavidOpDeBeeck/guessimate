package app.dodb.guessimate.lobby.drivenadapter.tabletop;

import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import app.dodb.guessimate.lobby.port.TabletopRepository;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static java.nio.charset.StandardCharsets.UTF_8;
import static java.util.Optional.ofNullable;

/**
 * Each table has its drawings in {@code tabletops/<id>-light.svg} and {@code tabletops/<id>-dark.svg}, or only a dark one.
 * They fill whatever size they're given, without stretching. What belongs to such a drawing has its name behind it:
 * {@code <id>-light-place.svg} is the place for a card, and the others are for what moves on the table.
 */
@Component
public class ClasspathTabletopRepository implements TabletopRepository {

    /**
     * In the order they're offered: from quiet to outspoken.
     */
    private static final List<TabletopTO> TABLETOPS = List.of(
        new TabletopTO("plain", "Plain", false, false),
        new TabletopTO("linen", "Linen", false, true),
        new TabletopTO("marble", "Marble", false, true),
        new TabletopTO("zen-garden", "Zen garden", false, true),
        new TabletopTO("oak", "Oak", false, true),
        new TabletopTO("koi-pond", "Pond", false, false),
        new TabletopTO("night-sky", "Night sky", true, true),
        new TabletopTO("felt", "Felt", true, true)
    );
    private static final Map<String, String> MOVING_PARTS = Map.of(
        "marble", "gold",
        "koi-pond", "pads"
    );

    private final Map<String, Map<String, String>> drawings = new HashMap<>();

    public ClasspathTabletopRepository() throws IOException {
        for (var tabletop : TABLETOPS) {
            var drawingsOfTabletop = new HashMap<String, String>();
            for (var name : namesOf(tabletop)) {
                drawingsOfTabletop.put(name, read(tabletop.id() + "-" + name));
            }
            drawings.put(tabletop.id(), drawingsOfTabletop);
        }
    }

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
        return ofNullable(drawings.get(id))
            .map(drawingsOfTabletop -> drawingsOfTabletop.get(drawing));
    }

    private static List<String> namesOf(TabletopTO tabletop) {
        var names = new ArrayList<String>();
        for (var look : tabletop.alwaysDark() ? List.of("dark") : List.of("light", "dark")) {
            names.add(look);
            if (tabletop.places()) {
                names.add(look + "-place");
            }
            if (MOVING_PARTS.containsKey(tabletop.id())) {
                names.add(look + "-" + MOVING_PARTS.get(tabletop.id()));
            }
        }
        return names;
    }

    private static String read(String name) throws IOException {
        return new ClassPathResource("tabletops/" + name + ".svg").getContentAsString(UTF_8);
    }
}
