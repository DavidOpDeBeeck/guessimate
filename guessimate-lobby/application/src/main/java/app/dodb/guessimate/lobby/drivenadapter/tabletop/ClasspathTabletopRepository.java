package app.dodb.guessimate.lobby.drivenadapter.tabletop;

import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import app.dodb.guessimate.lobby.port.TabletopRepository;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static java.nio.charset.StandardCharsets.UTF_8;
import static java.util.Optional.ofNullable;

/**
 * Each table has its drawings in {@code tabletops/<id>-light.svg} and {@code tabletops/<id>-dark.svg}, or only a dark one.
 * They fill whatever size they're given, without stretching.
 */
@Component
public class ClasspathTabletopRepository implements TabletopRepository {

    /**
     * In the order they're offered: from quiet to outspoken.
     */
    private static final List<TabletopTO> TABLETOPS = List.of(
        new TabletopTO("plain", "Plain", false),
        new TabletopTO("linen", "Linen", false),
        new TabletopTO("marble", "Marble", false),
        new TabletopTO("zen-garden", "Zen garden", false),
        new TabletopTO("oak", "Oak", false),
        new TabletopTO("pond", "Pond", false),
        new TabletopTO("night-sky", "Night sky", true),
        new TabletopTO("felt", "Felt", true)
    );

    private final Map<String, String> lightDrawings = new HashMap<>();
    private final Map<String, String> darkDrawings = new HashMap<>();

    public ClasspathTabletopRepository() throws IOException {
        for (var tabletop : TABLETOPS) {
            darkDrawings.put(tabletop.id(), read(tabletop.id() + "-dark"));
            if (!tabletop.alwaysDark()) {
                lightDrawings.put(tabletop.id(), read(tabletop.id() + "-light"));
            }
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
    public Optional<String> findDrawing(String id, boolean dark) {
        return ofNullable((dark ? darkDrawings : lightDrawings).get(id));
    }

    private static String read(String name) throws IOException {
        return new ClassPathResource("tabletops/" + name + ".svg").getContentAsString(UTF_8);
    }
}
