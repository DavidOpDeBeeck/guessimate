package app.dodb.guessimate.lobby.drivenadapter.tabletop;

import app.dodb.guessimate.lobby.api.tabletop.AnimationsTO;
import app.dodb.guessimate.lobby.api.tabletop.DrawingTO;
import app.dodb.guessimate.lobby.api.tabletop.PlacematTO;
import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import app.dodb.guessimate.lobby.port.TabletopRepository;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

import static java.nio.charset.StandardCharsets.UTF_8;
import static java.util.Optional.ofNullable;

/**
 * Each table has a folder in {@code tabletops}, with a {@code tabletop.json} and its drawings: {@code surface}, and if it has them
 * {@code placemat} and {@code overlay}. Each of those is there as {@code -light.svg} and {@code -dark.svg}, or only as a dark one.
 * They fill whatever size they're given, without stretching. The edge of a placemat is the path in its drawing with the id {@code outline}.
 */
@Component
public class ClasspathTabletopRepository implements TabletopRepository {

    /**
     * In the order they're offered: from quiet to outspoken.
     */
    private static final List<String> IDS = List.of("plain", "linen", "oak", "pond", "felt");
    private static final Pattern OUTLINE = Pattern.compile("<path id=\"outline\" d=\"([^\"]+)\"");

    private final List<TabletopTO> tabletops;
    private final Map<String, Map<String, String>> drawings = new HashMap<>();

    public ClasspathTabletopRepository() {
        this.tabletops = IDS.stream().map(this::load).toList();
    }

    @Override
    public List<TabletopTO> findAll() {
        return tabletops;
    }

    @Override
    public Optional<TabletopTO> findById(String id) {
        return tabletops.stream()
            .filter(tabletop -> tabletop.id().equals(id))
            .findFirst();
    }

    @Override
    public TabletopTO getDefault() {
        return tabletops.getFirst();
    }

    @Override
    public Optional<String> findDrawing(String id, String drawing) {
        return ofNullable(drawings.get(id))
            .map(drawingsOfTabletop -> drawingsOfTabletop.get(drawing));
    }

    private TabletopTO load(String id) {
        var description = JsonMapper.shared().readValue(read(id, "tabletop.json").orElseThrow(), Description.class);
        var surface = loadDrawing(id, "surface").orElseThrow(() -> new IllegalStateException("No surface for " + id));
        var placemat = loadDrawing(id, "placemat")
            .map(drawing -> new PlacematTO(drawing.light(), drawing.dark(), outlineOf(id), description.placematText()));
        var overlay = loadDrawing(id, "overlay");
        return new TabletopTO(id, description.name(), surface, placemat.orElse(null), overlay.orElse(null), description.animations());
    }

    private Optional<DrawingTO> loadDrawing(String id, String name) {
        var light = loadAddress(id, name + "-light");
        return loadAddress(id, name + "-dark")
            .map(dark -> new DrawingTO(light.orElse(null), dark));
    }

    private Optional<String> loadAddress(String id, String drawing) {
        return read(id, drawing + ".svg").map(svg -> {
            drawings.computeIfAbsent(id, _ -> new HashMap<>()).put(drawing, svg);
            return "/tabletops/%s/%s.svg?v=%08x".formatted(id, drawing, svg.hashCode());
        });
    }

    private String outlineOf(String id) {
        var outline = OUTLINE.matcher(drawings.get(id).get("placemat-dark"));
        if (!outline.find()) {
            throw new IllegalStateException("No outline in the placemat of " + id);
        }
        return outline.group(1);
    }

    private static Optional<String> read(String id, String file) {
        var resource = new ClassPathResource("tabletops/" + id + "/" + file);
        if (!resource.exists()) {
            return Optional.empty();
        }
        try {
            return Optional.of(resource.getContentAsString(UTF_8));
        } catch (IOException e) {
            throw new IllegalStateException("Can't read " + resource.getPath(), e);
        }
    }

    private record Description(String name, String placematText, AnimationsTO animations) {
    }
}
